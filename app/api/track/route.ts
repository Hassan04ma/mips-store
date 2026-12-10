import {createHmac} from 'node:crypto'
import {z} from 'zod'
import {NextResponse} from 'next/server'
import {service} from '@/lib/db'
import {clientIp,sameOrigin} from '@/lib/origin'
import {hasConsent,readTracking,requestContext,sendServerEvent} from '@/lib/tracking'

const item=z.object({id:z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),quantity:z.number().int().min(1).max(100),price:z.number().min(0).max(1000000),name:z.string().max(200).optional()})
// Purchase is sent by the checkout endpoint itself, from the stored order, never from the browser.
const body=z.object({
  name:z.enum(['PageView','ViewContent','Search','AddToCart','InitiateCheckout']),
  eventId:z.string().regex(/^[a-z]+\.[A-Za-z0-9-]{8,64}$/),
  url:z.url().max(1000).optional(),
  payload:z.object({items:z.array(item).max(25).optional(),value:z.number().min(0).max(100000000).optional(),
    currency:z.literal('MAD').optional(),searchString:z.string().max(100).optional(),contentName:z.string().max(200).optional()}).default({}),
})
const done=(status=204)=>new NextResponse(null,{status,headers:{'Cache-Control':'no-store'}})

/** Relays storefront events to the Meta Conversions API with the same event id as the browser pixel. */
export async function POST(req:Request){
  if(!sameOrigin(req))return done(403)
  const text=await req.text()
  if(text.length>8000)return done(413)
  let parsed
  try{parsed=body.safeParse(JSON.parse(text))}catch{return done(400)}
  if(!parsed.success)return done(400)
  const data=await readTracking()
  const context=requestContext(req,parsed.data.url)
  if(!data?.ciphertext||!data.row.meta_capi_enabled||!data.row.meta_enabled||!hasConsent(data.row,context))return done()
  const db=service(),secret=process.env.ORDER_IP_SECRET
  if(db&&secret){
    const actor=createHmac('sha256',secret).update(clientIp(req)+'|track').digest('hex')
    const throttle=await db.rpc('consume_store_limit',{p_actor:actor,p_limit:240})
    if(throttle.error||!throttle.data)return done(429)
  }
  const {name,eventId,payload}=parsed.data
  await sendServerEvent(name,eventId,payload,context,undefined,data)
  return done()
}
