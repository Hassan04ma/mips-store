'use server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {z} from 'zod'
import {isLang} from '@/lib/content'
import {staff} from '@/lib/db'
import {messageKinds} from '@/lib/whatsapp-messages'

const page=(lang:string,tab:string)=>'/'+(isLang(lang)?lang:'fr')+'/admin?tab='+tab
function refresh(){for(const lang of ['fr','ar','en'])revalidatePath('/'+lang,'layout')}
async function allowed(lang:string,tab:string,roles:string[]){
  const user=await staff()
  if(!user)redirect(page(lang,tab)+'&error=session')
  if(!roles.includes(user.role))redirect(page(lang,tab)+'&error=forbidden')
  return user
}

/* ---------- Product gallery ---------- */
const storageHost=(()=>{try{return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'').host}catch{return ''}})()
const mediaUrl=z.string().max(500).refine(value=>{
  if(/^\/assets\/[\w./-]+\.(jpe?g|png|webp|mp4|webm)$/i.test(value))return true
  try{const url=new URL(value);return url.protocol==='https:'&&url.host===storageHost&&url.pathname.startsWith('/storage/v1/object/public/mips-media/')}catch{return false}
},'media')
const text=z.string().trim().max(200)
const item=z.object({
  id:z.string().regex(/^[\w-]{1,64}$/),kind:z.enum(['image','video']),url:mediaUrl,thumb:mediaUrl.optional(),original:mediaUrl.optional(),poster:mediaUrl.optional(),
  alt:z.object({fr:text,ar:text,en:text}).partial().optional(),main:z.boolean().optional(),hover:z.boolean().optional(),
})
const gallery=z.array(item).max(40).refine(items=>items.filter(entry=>entry.main).length<=1&&items.filter(entry=>entry.hover).length<=1)

export async function saveGallery(lang:string,form:FormData){
  const user=await allowed(lang,'gallery',['owner','catalog'])
  const slug=z.string().regex(/^[a-z0-9-]{1,80}$/).safeParse(form.get('slug'))
  let parsed:unknown
  try{parsed=JSON.parse(String(form.get('gallery')??'[]'))}catch{parsed=null}
  const value=gallery.safeParse(parsed)
  if(!slug.success||!value.success)redirect(page(lang,'gallery')+'&error=validation&field=gallery')
  // Photos stay main/hover only if they are images.
  const items=value.data.map(entry=>entry.kind==='video'?{...entry,main:false,hover:false}:entry)
  const result=await user.client.from('products').update({gallery:items}).eq('slug',slug.data).select('slug')
  if(result.error)redirect(page(lang,'gallery')+'&error=database&code='+encodeURIComponent(result.error.code??''))
  if(!result.data?.length)redirect(page(lang,'gallery')+'&error=forbidden')
  refresh()
  redirect(page(lang,'gallery')+'&saved=1#'+slug.data)
}

/* ---------- Quantity offers ---------- */
const localized=z.object({fr:z.string().trim().max(160),ar:z.string().trim().max(160),en:z.string().trim().max(160)})
const offer=z.object({
  code:z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/),title:localized,
  tiers:z.array(z.object({qty:z.number().int().min(2).max(20),total:z.number().int().min(1).max(100000)})).min(1).max(10)
    .refine(tiers=>new Set(tiers.map(tier=>tier.qty)).size===tiers.length),
  products:z.array(z.string().regex(/^[a-z0-9-]{1,80}$/)).max(50),
  starts_at:z.string().datetime({offset:true}).nullable(),ends_at:z.string().datetime({offset:true}).nullable(),
  active:z.boolean(),combine_with_coupons:z.boolean(),beyond:z.enum(['repeat','single']),priority:z.number().int().min(-100).max(100),
})
/** datetime-local values are entered in Morocco time (Africa/Casablanca, whose offset changes during Ramadan). */
function localDate(value:FormDataEntryValue|null){
  const raw=String(value??'').trim()
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw))return null
  const asUtc=new Date(raw+':00Z')
  const offsetText=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Casablanca',timeZoneName:'longOffset'}).formatToParts(asUtc).find(part=>part.type==='timeZoneName')?.value??'GMT'
  const match=/GMT([+-])(\d{2}):?(\d{2})?/.exec(offsetText)
  const minutes=match?(match[1]==='-'?-1:1)*(Number(match[2])*60+Number(match[3]??0)):0
  return new Date(asUtc.getTime()-minutes*60000).toISOString()
}

export async function saveOffer(lang:string,form:FormData){
  const user=await allowed(lang,'offers',['owner','catalog'])
  const tiers=String(form.get('tiers')??'').split(/[\n,;]+/).map(entry=>entry.trim()).filter(Boolean).map(entry=>{
    const [qty,total]=entry.split(/[=:x\s]+/).map(Number);return {qty,total}
  })
  const value=offer.safeParse({
    code:form.get('code'),title:{fr:form.get('title_fr')??'',ar:form.get('title_ar')??'',en:form.get('title_en')??''},tiers,
    products:form.getAll('products').map(String),starts_at:localDate(form.get('starts_at')),ends_at:localDate(form.get('ends_at')),
    active:form.get('active')==='on',combine_with_coupons:form.get('combine_with_coupons')==='on',beyond:form.get('beyond'),priority:Number(form.get('priority')??0),
  })
  if(!value.success)redirect(page(lang,'offers')+'&error=validation&field='+encodeURIComponent(String(value.error.issues[0]?.path[0]??'')))
  if(value.data.starts_at&&value.data.ends_at&&value.data.ends_at<=value.data.starts_at)redirect(page(lang,'offers')+'&error=validation&field=ends_at')
  const result=await user.client.from('offers').upsert(value.data).select('code')
  if(result.error)redirect(page(lang,'offers')+'&error=database&code='+encodeURIComponent(result.error.code??''))
  if(!result.data?.length)redirect(page(lang,'offers')+'&error=forbidden')
  refresh()
  redirect(page(lang,'offers')+'&saved=1')
}

export async function deleteOffer(lang:string,code:string){
  const user=await allowed(lang,'offers',['owner','catalog'])
  if(!/^[a-z0-9-]{2,40}$/.test(code))redirect(page(lang,'offers')+'&error=1')
  const result=await user.client.from('offers').delete().eq('code',code).select('code')
  if(result.error||!result.data?.length)redirect(page(lang,'offers')+'&error=forbidden')
  refresh()
  redirect(page(lang,'offers')+'&deleted=1')
}

/* ---------- WhatsApp message templates ---------- */
const template=z.string().max(1200)
export async function saveWhatsappTemplates(lang:string,form:FormData){
  const user=await allowed(lang,'whatsapp',['owner'])
  const value:Record<string,Record<string,string>>={}
  for(const kind of messageKinds){
    value[kind]={}
    for(const code of ['fr','ar','en']){
      const parsed=template.safeParse(String(form.get(kind+'_'+code)??'').replace(/\r\n/g,'\n'))
      if(!parsed.success)redirect(page(lang,'whatsapp')+'&error=validation&field='+kind)
      if(parsed.data.trim())value[kind][code]=parsed.data
    }
  }
  const result=await user.client.from('settings').upsert({key:'whatsapp_templates',value}).select('key')
  if(result.error)redirect(page(lang,'whatsapp')+'&error=database&code='+encodeURIComponent(result.error.code??''))
  if(!result.data?.length)redirect(page(lang,'whatsapp')+'&error=forbidden')
  redirect(page(lang,'whatsapp')+'&saved=1')
}

/* ---------- Returns and exchanges ---------- */
export async function updateReturnRequest(lang:string,id:string,form:FormData){
  const user=await allowed(lang,'returns',['owner','fulfillment'])
  const value=z.object({id:z.uuid(),status:z.enum(['requested','approved','rejected','completed']),staff_note:z.string().trim().max(400)})
    .safeParse({id,status:form.get('status'),staff_note:form.get('staff_note')??''})
  if(!value.success)redirect(page(lang,'returns')+'&error=validation')
  const result=await user.client.from('return_requests').update({status:value.data.status,staff_note:value.data.staff_note||null,updated_at:new Date().toISOString()}).eq('id',value.data.id).select('id')
  if(result.error||!result.data?.length)redirect(page(lang,'returns')+'&error='+(result.error?'database':'forbidden'))
  redirect(page(lang,'returns')+'&saved=1')
}

/* ---------- Finance (owner) ---------- */
export async function saveProductCosts(lang:string,form:FormData){
  const user=await allowed(lang,'finance',['owner'])
  const rows:{sku:string;unit_cost_mad:number;updated_at:string}[]=[]
  for(const [key,raw] of form.entries()){
    if(!key.startsWith('cost:'))continue
    const sku=key.slice(5),text=String(raw).trim()
    if(!text)continue
    const cost=Number(text)
    if(!/^[A-Z0-9-]{1,60}$/.test(sku)||!Number.isInteger(cost)||cost<0||cost>100000)redirect(page(lang,'finance')+'&error=validation&field='+encodeURIComponent(sku))
    rows.push({sku,unit_cost_mad:cost,updated_at:new Date().toISOString()})
  }
  if(rows.length){
    const result=await user.client.from('product_costs').upsert(rows.slice(0,500),{onConflict:'sku'})
    if(result.error)redirect(page(lang,'finance')+'&error=database&code='+encodeURIComponent(result.error.code??''))
  }
  redirect(page(lang,'finance')+'&saved=1')
}
export async function saveFinanceSettings(lang:string,form:FormData){
  const user=await allowed(lang,'finance',['owner'])
  const value=z.object({delivery_cost_per_order:z.coerce.number().int().min(0).max(10000),return_cost_per_order:z.coerce.number().int().min(0).max(10000)})
    .safeParse({delivery_cost_per_order:form.get('delivery_cost_per_order')||0,return_cost_per_order:form.get('return_cost_per_order')||0})
  if(!value.success)redirect(page(lang,'finance')+'&error=validation')
  const result=await user.client.from('finance_settings').update({...value.data,updated_at:new Date().toISOString()}).eq('id',true).select('id')
  redirect(page(lang,'finance')+(result.error||!result.data?.length?'&error=database':'&saved=1'))
}
export async function addCategorizedExpense(lang:string,form:FormData){
  const user=await allowed(lang,'finance',['owner'])
  const value=z.object({incurred_on:z.iso.date(),description:z.string().trim().min(1).max(200),amount_mad:z.coerce.number().int().min(1).max(100000000),
    category:z.enum(['ads','delivery','stock','packaging','returns','salaries','tools','other'])})
    .safeParse({incurred_on:form.get('incurred_on'),description:form.get('description'),amount_mad:form.get('amount_mad'),category:form.get('category')})
  if(!value.success)redirect(page(lang,'finance')+'&error=validation')
  const result=await user.client.from('store_expenses').insert(value.data)
  redirect(page(lang,'finance')+(result.error?'&error=database':'&saved=1'))
}
