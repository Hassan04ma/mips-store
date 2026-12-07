import {sameOrigin} from '@/lib/origin'
import {createHash,createHmac} from 'node:crypto'
import {z} from 'zod'
import {service,session} from '@/lib/db'
const sku=z.string().regex(/^[A-Za-z0-9-]{1,80}$/)
const input=z.object({
  action:z.literal('order'),id:z.uuid(),customer:z.string().trim().min(2).max(120),
  phone:z.string().max(25).transform(v=>v.replace(/[ ()-]/g,'').replace(/^(?:\+212|00212)/,'0')).pipe(z.string().regex(/^0[67]\d{8}$/)),
  city:z.string().regex(/^[a-z0-9-]{1,80}$/),address:z.string().trim().min(5).max(240),notes:z.string().trim().max(400),
  items:z.array(z.object({sku,qty:z.number().int().min(1).max(10)})).min(1).max(25),
  coupon:z.string().trim().toUpperCase().regex(/^(?:[A-Z0-9-]{3,32})?$/),expected:z.number().int().min(0).max(30000000)
}).refine(x=>new Set(x.items.map(i=>i.sku)).size===x.items.length)
const quote=z.object({action:z.literal('quote'),items:z.array(z.object({sku,qty:z.number().int().min(1).max(10)})).min(1).max(25),city:z.string().regex(/^[a-z0-9-]{1,80}$/),coupon:z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,32}$/)}).refine(v=>new Set(v.items.map(i=>i.sku)).size===v.items.length)
const track=z.object({action:z.literal('track'),id:z.uuid()})
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export async function POST(req:Request){
  if(!sameOrigin(req) || !req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'forbidden'},403)
  const reader=req.body?.getReader()
  if(!reader)return reply({error:'invalid'},400)
  const decoder=new TextDecoder()
  let raw='', length=0
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    length+=value.byteLength
    if(length>12000){await reader.cancel();return reply({error:'invalid'},413)}
    raw+=decoder.decode(value,{stream:true})
  }
  let body:unknown
  try{body=JSON.parse(raw+decoder.decode())}catch{return reply({error:'invalid'},400)}
  const order=input.safeParse(body), tracking=track.safeParse(body), pricing=quote.safeParse(body)
  if(!order.success&&!tracking.success&&!pricing.success)return reply({error:'invalid'},400)
  const db=service(),secret=process.env.ORDER_IP_SECRET
  if(!db||!secret)return reply({error:'setup'},503)
  if(order.success||pricing.success){
    const homeSetting=await db.from('settings').select('value').eq('key','home').maybeSingle()
    if(homeSetting.error)return reply({error:'unavailable'},503)
    const configuredLimit=(homeSetting.data?.value as {maxQuantity?:number}|null)?.maxQuantity??10
    const maxQuantity=Number.isInteger(configuredLimit)&&configuredLimit>=1&&configuredLimit<=10?configuredLimit:10
    if((order.success&&order.data.items.some(item=>item.qty>maxQuantity))||
       (pricing.success&&pricing.data.items.some(item=>item.qty>maxQuantity)))return reply({error:'quantity_limit'},409)
  }
  const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'unknown'
  const actor=createHmac('sha256',secret).update(ip+'|'+(order.success?'order':pricing.success?'quote':'track')).digest('hex')
  const throttle=await db.rpc('consume_store_limit',{p_actor:actor,p_limit:order.success?20:60})
  if(throttle.error)return reply({error:'unavailable'},503)
  if(!throttle.data)return reply({error:'rate_limited'},429)
  if(pricing.success){
    const q=pricing.data
    const [v,s,c]=await Promise.all([
      db.from('variants').select('sku,price,stock,products!inner(active,categories!inner(active))').eq('active',true).eq('products.active',true).eq('products.categories.active',true).in('sku',q.items.map(i=>i.sku)),
      db.from('shipping').select('fee,free_from').eq('code',q.city).eq('active',true).maybeSingle(),
      db.from('coupons').select('percent').eq('code',q.coupon).eq('active',true).maybeSingle()
    ])
    if(v.error||s.error||c.error)return reply({error:'unavailable'},503)
    if(!s.data||!c.data)return reply({error:'invalid'},409)
    let subtotal=0
    for(const line of q.items){
      const item=v.data.find(item=>item.sku===line.sku)
      if(!item||item.stock<line.qty)return reply({error:'stock_unavailable'},409)
      subtotal+=item.price*line.qty
    }
    const fee=s.data.free_from!==null&&subtotal>=s.data.free_from?0:s.data.fee
    return reply({total:subtotal-Math.floor(subtotal*c.data.percent/100)+fee})
  }
  if(tracking.success){
    const r=await db.from('orders').select('status').eq('id',tracking.data.id).maybeSingle()
    return r.error?reply({error:'unavailable'},503):r.data?reply(r.data):reply({error:'missing'},404)
  }
  if(!order.success)return reply({error:'invalid'},400)
  const o=order.data
  const items=o.items.toSorted((a,b)=>a.sku.localeCompare(b.sku))
  const authClient=await session()
  const identity=authClient?await authClient.auth.getUser():null
  const user=identity?.data.user?.id??null
  const hash=createHash('sha256').update(JSON.stringify(user?{...o,items,user}:{...o,items})).digest('hex')
  const r=await db.rpc('checkout_customer',{p_id:o.id,p_hash:hash,p_customer:o.customer,p_phone:o.phone,p_city:o.city,
    p_address:o.address,p_notes:o.notes,p_items:items,p_coupon:o.coupon,p_expected:o.expected,p_user:user})
  if(r.error){
    const expected=['rate_limited','idempotency_conflict','price_changed','stock_unavailable','shipping_unavailable','invalid_coupon']
    return expected.includes(r.error.message)?reply({error:r.error.message},r.error.message==='rate_limited'?429:409):reply({error:'unavailable'},503)
  }
  return reply(r.data,201)
}
