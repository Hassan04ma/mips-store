import 'server-only'
import {cache} from 'react'
import {service} from './db'
import {consentCookie,trackingPatterns,type PublicTracking,type TrackingEventName,type TrackingPayload} from './tracking-shared'
import {decryptSecret,metaEventBody,type CustomerData,type ServerContext} from './tracking-core'
import {isProductionHost} from './hosts'

export const graphVersion='v26.0'

export type TrackingRow={
  meta_pixel_id:string|null;meta_enabled:boolean;meta_capi_enabled:boolean;meta_test_event_code:string|null
  tiktok_pixel_id:string|null;tiktok_enabled:boolean
  ga4_measurement_id:string|null;ga4_enabled:boolean
  gtm_container_id:string|null;gtm_enabled:boolean
  consent_required:boolean;advanced_matching:boolean
  last_test:{at:string;ok:boolean;message:string;received?:number;fbtrace?:string}|null
  updated_at:string|null
}
export const emptyTracking:TrackingRow={meta_pixel_id:null,meta_enabled:false,meta_capi_enabled:false,meta_test_event_code:null,
  tiktok_pixel_id:null,tiktok_enabled:false,ga4_measurement_id:null,ga4_enabled:false,gtm_container_id:null,gtm_enabled:false,
  consent_required:true,advanced_matching:false,last_test:null,updated_at:null}

const valid=(value:string|null,pattern:RegExp)=>value&&pattern.test(value)?value:null

export function toPublic(row:TrackingRow,hasToken:boolean):PublicTracking{
  const metaPixelId=row.meta_enabled?valid(row.meta_pixel_id,trackingPatterns.meta_pixel_id):null
  return {
    metaPixelId,
    tiktokPixelId:row.tiktok_enabled?valid(row.tiktok_pixel_id,trackingPatterns.tiktok_pixel_id):null,
    ga4Id:row.ga4_enabled?valid(row.ga4_measurement_id,trackingPatterns.ga4_measurement_id):null,
    gtmId:row.gtm_enabled?valid(row.gtm_container_id,trackingPatterns.gtm_container_id):null,
    capi:Boolean(metaPixelId&&row.meta_capi_enabled&&hasToken),
    consentRequired:row.consent_required,
  }
}

/** Reads the settings with the service role. Returns null when the migration is not applied yet. */
export async function readTracking():Promise<{row:TrackingRow;tokenHint:string|null;ciphertext:string|null}|null>{
  const db=service()
  if(!db)return null
  const [settings,secret]=await Promise.all([
    db.from('marketing_tracking').select('*').eq('id',true).maybeSingle(),
    db.from('marketing_secrets').select('ciphertext,hint').eq('name','meta_capi_token').maybeSingle(),
  ])
  if(settings.error){
    if(!['42P01','PGRST205'].includes(settings.error.code??''))console.error('Tracking settings unavailable',{code:settings.error.code})
    return null
  }
  return {row:{...emptyTracking,...settings.data},tokenHint:secret.data?.hint??null,ciphertext:secret.data?.ciphertext??null}
}

/** Public storefront configuration, once per request. Never throws: tracking must not break the store. */
export const publicTracking=cache(async():Promise<PublicTracking|null>=>{
  try{
    const data=await readTracking()
    if(!data)return null
    const config=toPublic(data.row,Boolean(data.ciphertext))
    return config.metaPixelId||config.tiktokPixelId||config.ga4Id||config.gtmId?config:null
  }catch(error){
    console.error('Tracking configuration failed',{message:error instanceof Error?error.message:'unknown'})
    return null
  }
})

/* ---------- Meta Conversions API ---------- */

export {decryptSecret,encryptSecret,metaEventBody} from './tracking-core'
export type {CustomerData,ServerContext} from './tracking-core'

export function requestContext(req:Request,url?:string|null):ServerContext{
  const cookies=new Map<string,string>()
  for(const part of (req.headers.get('cookie')??'').split(';')){
    const index=part.indexOf('=')
    if(index>0)cookies.set(part.slice(0,index).trim(),decodeURIComponent(part.slice(index+1).trim()))
  }
  const ip=req.headers.get('cf-connecting-ip')??req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()??null
  let host:string|null=null
  try{host=new URL(req.url).host}catch{host=req.headers.get('host')}
  return {ip,userAgent:req.headers.get('user-agent'),cookies,url:url??req.headers.get('referer'),production:process.env.STORE_EDGE!=='cloudflare'||isProductionHost(host)}
}

export const hasConsent=(config:{consent_required:boolean},context:ServerContext)=>!config.consent_required||context.cookies.get(consentCookie)==='granted'

export async function postToMeta(pixelId:string,token:string,events:unknown[],testCode?:string|null){
  const response=await fetch('https://graph.facebook.com/'+graphVersion+'/'+pixelId+'/events',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({data:events,access_token:token,...(testCode?{test_event_code:testCode}:{})}),
    signal:AbortSignal.timeout(8000),
  })
  const result=await response.json().catch(()=>({})) as {events_received?:number;fbtrace_id?:string;error?:{message?:string;code?:number}}
  return {ok:response.ok&&!result.error,received:result.events_received,fbtrace:result.fbtrace_id,message:result.error?.message??(response.ok?'OK':'HTTP '+response.status)}
}

/**
 * Sends one event to the Conversions API when it is enabled and the visitor consented.
 * Failures are logged without customer data and never thrown.
 */
export async function sendServerEvent(name:TrackingEventName,eventId:string,payload:TrackingPayload,context:ServerContext,customer?:CustomerData,
  preloaded?:Awaited<ReturnType<typeof readTracking>>){
  try{
    const data=preloaded===undefined?await readTracking():preloaded
    if(!data?.ciphertext)return false
    const {row}=data
    const pixel=row.meta_enabled?valid(row.meta_pixel_id,trackingPatterns.meta_pixel_id):null
    if(!pixel||!row.meta_capi_enabled||!hasConsent(row,context)||!context.production)return false
    const token=await decryptSecret(data.ciphertext)
    const body=await metaEventBody(name,eventId,payload,context,row.advanced_matching?customer:undefined)
    const result=await postToMeta(pixel,token,[body],row.meta_test_event_code)
    if(!result.ok)console.error('Conversions API rejected event',{name,message:result.message,fbtrace:result.fbtrace})
    return result.ok
  }catch(error){
    console.error('Conversions API unavailable',{name,message:error instanceof Error?error.message:'unknown'})
    return false
  }
}
