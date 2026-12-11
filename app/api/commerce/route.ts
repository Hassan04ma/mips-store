import {clientIp,sameOrigin} from '@/lib/origin'
import {createHash,createHmac} from 'node:crypto'
import {z} from 'zod'
import {service,session} from '@/lib/db'
import {receiptCookie,receiptLifetime,signReceipt} from '@/lib/receipt'
import {NextResponse,after} from 'next/server'
import {requestContext,sendServerEvent} from '@/lib/tracking'
import {purchaseEventId} from '@/lib/tracking-shared'

const sku=z.string().regex(/^[A-Za-z0-9-]{1,80}$/)
const lines=z.array(z.object({sku,qty:z.number().int().min(1).max(10)})).min(1).max(25)
  .refine(items=>new Set(items.map(item=>item.sku)).size===items.length)
const coupon=z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,30}$/).or(z.literal('')).default('')
const quote=z.object({action:z.literal('quote'),items:lines,coupon})
const normalizePhone=(value:string)=>value.replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)-(digit<'۰'?0x660:0x6f0))).replace(/[\s().-]/g,'').replace(/^(?:\+212|00212|212(?=0?[5-7]\d{8}$))0?/,'0')
const input=z.object({
  action:z.literal('order'),id:z.uuid(),customer:z.string().trim().min(2).max(120).regex(/\p{L}/u),
  phone:z.string().max(25).transform(normalizePhone).pipe(z.string().regex(/^0[5-7]\d{8}$/)),
  city:z.string().trim().min(2).max(80).regex(/^[\p{L}\p{M}\p{N} .’'\-]+$/u).regex(/\p{L}/u),
  address:z.string().trim().min(5).max(240),notes:z.string().trim().max(400).default(''),
  items:lines,expected:z.number().int().min(1).max(25001000),coupon
})
// Tracking needs the phone used at checkout AND a tracking code (MIPS-2026-000001) or the order reference.
const track=z.object({action:z.literal('track'),
  code:z.string().trim().toUpperCase().regex(/^MIPS-\d{4}-\d{6,9}$/).optional(),id:z.uuid().optional(),
  phone:z.string().max(25).transform(normalizePhone).pipe(z.string().regex(/^0[5-7]\d{8}$/))
}).refine(value=>Boolean(value.code||value.id))
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}})

function checkoutError(code:string){
  if(code==='rate_limited')return reply({error:code},429)
  if(['idempotency_conflict','price_changed','stock_unavailable','delivery_unavailable','coupon_invalid','coupon_not_combinable'].includes(code))return reply({error:code},409)
  return reply({error:'unavailable'},503)
}

export async function POST(req:Request){
  if(!sameOrigin(req)||!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'forbidden'},403)
  const reader=req.body?.getReader()
  if(!reader)return reply({error:'invalid'},400)
  const decoder=new TextDecoder()
  let raw='',length=0
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    length+=value.byteLength
    if(length>12000){await reader.cancel();return reply({error:'invalid'},413)}
    raw+=decoder.decode(value,{stream:true})
  }
  let body:unknown
  try{body=JSON.parse(raw+decoder.decode())}catch{return reply({error:'invalid'},400)}
  const order=input.safeParse(body),tracking=track.safeParse(body),quotation=quote.safeParse(body)
  if(!order.success&&!tracking.success&&!quotation.success)return reply({error:'invalid'},400)
  const db=service(),secret=process.env.ORDER_IP_SECRET
  if(!db||!secret)return reply({error:'setup'},503)
  const actor=createHmac('sha256',secret).update(clientIp(req)+'|'+(order.success?'order':quotation.success?'quote':'track')).digest('hex')
  const throttle=await db.rpc('consume_store_limit',{p_actor:actor,p_limit:order.success?20:60})
  if(throttle.error)return reply({error:'unavailable'},503)
  if(!throttle.data)return reply({error:'rate_limited'},429)
  if(tracking.success){
    const {id,code,phone}=tracking.data
    // Second limit per phone number, so one number cannot be probed from many addresses.
    const perPhone=await db.rpc('consume_store_limit',{p_actor:createHmac('sha256',secret).update(phone+'|track-phone').digest('hex'),p_limit:20})
    if(perPhone.error)return reply({error:'unavailable'},503)
    if(!perPhone.data)return reply({error:'rate_limited'},429)
    const result=await db.rpc('mips_track_orders',{p_phone:phone,p_code:code??id})
    if(result.error)return reply({error:'unavailable'},503)
    const orders=(Array.isArray(result.data)?result.data:[]) as {matched:boolean;status:string;carrier_name:string|null;tracking_number:string|null}[]
    const row=orders.find(order=>order.matched)
    if(!row)return reply({error:'missing'},404)
    return reply({status:row.status,carrier_name:row.carrier_name,tracking_number:row.tracking_number,orders})
  }
  if(quotation.success){
    const result=await db.rpc('mips_quote_v2',{p_items:quotation.data.items,p_coupon:quotation.data.coupon})
    if(result.error)return checkoutError(result.error.message)
    return reply(result.data)
  }
  if(!order.success)return reply({error:'invalid'},400)
  const o=order.data
  const items=o.items.toSorted((a,b)=>a.sku.localeCompare(b.sku))
  const authClient=await session()
  const identity=authClient?await authClient.auth.getUser():null
  const user=identity?.data.user?.id??null
  const hash=createHash('sha256').update(JSON.stringify({...o,items,user})).digest('hex')
  const result=await db.rpc('checkout_mips_order_v2',{p_id:o.id,p_hash:hash,p_customer:o.customer,p_phone:o.phone,p_city:o.city,
    p_address:o.address,p_notes:o.notes,p_items:items,p_expected:o.expected,p_user:user,p_coupon:o.coupon})
  if(result.error)return checkoutError(result.error.message)
  const context=requestContext(req)
  after(async()=>{
    // Meta Conversions API Purchase, deduplicated with the browser pixel by the order-based event id.
    const lines=await db.from('order_items').select('sku,quantity,price').eq('order_id',o.id)
    if(lines.error||!lines.data?.length)return
    const total=Number((result.data as {total?:number})?.total)
    await sendServerEvent('Purchase',purchaseEventId(o.id),{orderId:o.id,currency:'MAD',
      value:Number.isFinite(total)?total:lines.data.reduce((sum,line)=>sum+line.price*line.quantity,0),
      items:lines.data.map(line=>({id:String(line.sku),quantity:line.quantity,price:line.price}))},context,{phone:o.phone,city:o.city})
  })
  const response=reply(result.data,201)
  response.cookies.set(receiptCookie,signReceipt(o.id,secret),{
    path:'/',httpOnly:true,sameSite:'lax',maxAge:receiptLifetime,secure:req.headers.get('origin')?.startsWith('https://'),
  })
  return response
}
