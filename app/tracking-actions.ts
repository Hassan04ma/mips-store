'use server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {z} from 'zod'
import {isLang} from '@/lib/content'
import {service,staff} from '@/lib/db'
import {decryptSecret,encryptSecret,graphVersion,postToMeta,readTracking} from '@/lib/tracking'
import {trackingPatterns} from '@/lib/tracking-shared'

const page=(lang:string)=>'/'+(isLang(lang)?lang:'fr')+'/admin?tab=tracking'
const optional=(pattern:RegExp)=>z.string().trim().transform(value=>value||null).pipe(z.string().regex(pattern).nullable())
const schema=z.object({
  meta_pixel_id:optional(trackingPatterns.meta_pixel_id),
  meta_test_event_code:optional(trackingPatterns.meta_test_event_code),
  tiktok_pixel_id:z.string().trim().toUpperCase().transform(value=>value||null).pipe(z.string().regex(trackingPatterns.tiktok_pixel_id).nullable()),
  ga4_measurement_id:z.string().trim().toUpperCase().transform(value=>value||null).pipe(z.string().regex(trackingPatterns.ga4_measurement_id).nullable()),
  gtm_container_id:z.string().trim().toUpperCase().transform(value=>value||null).pipe(z.string().regex(trackingPatterns.gtm_container_id).nullable()),
  meta_enabled:z.boolean(),meta_capi_enabled:z.boolean(),tiktok_enabled:z.boolean(),ga4_enabled:z.boolean(),gtm_enabled:z.boolean(),
  consent_required:z.boolean(),advanced_matching:z.boolean(),
})
const isMissingTable=(code?:string)=>['42P01','PGRST205','PGRST204'].includes(code??'')

async function owner(lang:string){
  const user=await staff()
  if(!user)redirect(page(lang)+'&error=session')
  if(user.role!=='owner')redirect(page(lang)+'&error=forbidden')
  return user
}
function refresh(){
  for(const lang of ['fr','ar','en'])revalidatePath('/'+lang,'layout')
}

export async function saveTracking(lang:string,form:FormData){
  const user=await owner(lang)
  const text=(key:string)=>String(form.get(key)??'')
  const flag=(key:string)=>form.get(key)==='on'
  const input=schema.safeParse({
    meta_pixel_id:text('meta_pixel_id'),meta_test_event_code:text('meta_test_event_code'),tiktok_pixel_id:text('tiktok_pixel_id'),
    ga4_measurement_id:text('ga4_measurement_id'),gtm_container_id:text('gtm_container_id'),
    meta_enabled:flag('meta_enabled'),meta_capi_enabled:flag('meta_capi_enabled'),tiktok_enabled:flag('tiktok_enabled'),
    ga4_enabled:flag('ga4_enabled'),gtm_enabled:flag('gtm_enabled'),consent_required:flag('consent_required'),advanced_matching:flag('advanced_matching'),
  })
  if(!input.success)redirect(page(lang)+'&error=validation&field='+encodeURIComponent(String(input.error.issues[0]?.path[0]??'')))
  const values=input.data
  // A provider cannot be enabled without its identifier.
  if(values.meta_enabled&&!values.meta_pixel_id)redirect(page(lang)+'&error=validation&field=meta_pixel_id')
  if(values.tiktok_enabled&&!values.tiktok_pixel_id)redirect(page(lang)+'&error=validation&field=tiktok_pixel_id')
  if(values.ga4_enabled&&!values.ga4_measurement_id)redirect(page(lang)+'&error=validation&field=ga4_measurement_id')
  if(values.gtm_enabled&&!values.gtm_container_id)redirect(page(lang)+'&error=validation&field=gtm_container_id')

  const token=text('meta_capi_token').trim()
  const db=service()
  if(token||form.get('remove_token')==='on'){
    if(!db)redirect(page(lang)+'&error=encryption')
    if(token&&!trackingPatterns.meta_capi_token.test(token))redirect(page(lang)+'&error=validation&field=meta_capi_token')
  }
  const result=await user.client.from('marketing_tracking').upsert({id:true,...values,updated_at:new Date().toISOString()}).select('id')
  if(result.error){
    console.error('Tracking settings not saved',{code:result.error.code})
    redirect(page(lang)+(isMissingTable(result.error.code)?'&error=tracking_migration':'&error=database&code='+encodeURIComponent(result.error.code??'')))
  }
  if(!result.data?.length)redirect(page(lang)+'&error=forbidden')

  if(db&&form.get('remove_token')==='on'&&!token){
    const removed=await db.from('marketing_secrets').delete().eq('name','meta_capi_token')
    if(removed.error)redirect(page(lang)+'&error=database&code='+encodeURIComponent(removed.error.code??''))
  }
  if(db&&token){
    let ciphertext:string
    try{ciphertext=await encryptSecret(token)}catch{redirect(page(lang)+'&error=encryption')}
    const saved=await db.from('marketing_secrets').upsert({name:'meta_capi_token',ciphertext,hint:token.slice(-4),updated_at:new Date().toISOString()})
    if(saved.error)redirect(page(lang)+(isMissingTable(saved.error.code)?'&error=tracking_migration':'&error=database&code='+encodeURIComponent(saved.error.code??'')))
  }
  refresh()
  redirect(page(lang)+'&saved=1')
}

export async function deleteTracking(lang:string,form:FormData){
  const user=await owner(lang)
  if(form.get('confirm')!=='yes')redirect(page(lang)+'&error=confirm')
  const reset=await user.client.from('marketing_tracking').upsert({id:true,meta_pixel_id:null,meta_enabled:false,meta_capi_enabled:false,meta_test_event_code:null,
    tiktok_pixel_id:null,tiktok_enabled:false,ga4_measurement_id:null,ga4_enabled:false,gtm_container_id:null,gtm_enabled:false,
    consent_required:true,advanced_matching:false,last_test:null,updated_at:new Date().toISOString()}).select('id')
  if(reset.error)redirect(page(lang)+(isMissingTable(reset.error.code)?'&error=tracking_migration':'&error=database&code='+encodeURIComponent(reset.error.code??'')))
  const removed=await service()?.from('marketing_secrets').delete().eq('name','meta_capi_token')
  if(removed?.error)redirect(page(lang)+'&error=database&code='+encodeURIComponent(removed.error.code??''))
  refresh()
  redirect(page(lang)+'&deleted=1')
}

/** Verifies the pixel and the access token with Meta, and sends a test event when a test code is set. */
export async function testTracking(lang:string){
  const user=await owner(lang)
  const data=await readTracking()
  if(!data)redirect(page(lang)+'&error=tracking_migration')
  const {row,ciphertext}=data
  let outcome:{ok:boolean;message:string;received?:number;fbtrace?:string}
  if(!row.meta_pixel_id)outcome={ok:false,message:'Meta Pixel ID missing'}
  else if(!ciphertext)outcome={ok:true,message:'Pixel ID format valid. Add a Conversions API token to verify it with Meta.'}
  else{
    try{
      const token=await decryptSecret(ciphertext)
      const info=await fetch('https://graph.facebook.com/'+graphVersion+'/'+row.meta_pixel_id+'?fields=id,name,last_fired_time',{
        headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000)})
      const pixel=await info.json().catch(()=>({})) as {id?:string;name?:string;last_fired_time?:string;error?:{message?:string}}
      if(!info.ok||pixel.error)outcome={ok:false,message:'Meta: '+(pixel.error?.message??'HTTP '+info.status).slice(0,200)}
      else if(!row.meta_test_event_code)outcome={ok:true,message:'Pixel « '+(pixel.name??pixel.id)+' » reachable. Last fired: '+(pixel.last_fired_time??'never')+'. Add a Test Event Code to send a test event.'}
      else{
        const sent=await postToMeta(row.meta_pixel_id,token,[{event_name:'PageView',event_time:Math.floor(Date.now()/1000),event_id:'test.'+crypto.randomUUID(),
          action_source:'website',event_source_url:(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com')+'/fr',user_data:{client_user_agent:'MIPS STORE admin test',client_ip_address:'127.0.0.1'}}],row.meta_test_event_code)
        outcome={...sent,message:sent.ok?'Pixel « '+(pixel.name??pixel.id)+' »: test event received ('+(sent.received??0)+'). Check Events Manager → Test events.':'Meta: '+sent.message.slice(0,200)}
      }
    }catch(error){
      outcome={ok:false,message:error instanceof Error&&error.message.startsWith('encryption')?'Server encryption key unavailable':'Token unreadable or Meta unreachable. Re-enter the access token.'}
    }
  }
  const last_test={at:new Date().toISOString(),...outcome}
  const result=await user.client.from('marketing_tracking').update({last_test}).eq('id',true).select('id')
  if(result.error)redirect(page(lang)+'&error=database&code='+encodeURIComponent(result.error.code??''))
  redirect(page(lang)+(outcome.ok?'&saved=1':'&error=test_failed'))
}
