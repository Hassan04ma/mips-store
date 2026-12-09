'use server'
import {redirect} from 'next/navigation'
import {z} from 'zod'
import {isLang,tr} from '@/lib/content'
import {orderStatuses} from '@/lib/orders'
import {canManageOrders} from '@/lib/admin-orders'
import {pages} from '@/lib/experience'
import {session,staff} from '@/lib/db'

const localized=z.object({fr:z.string().trim().min(1).max(1500),ar:z.string().trim().min(1).max(1500),en:z.string().trim().min(1).max(1500)})
const slug=z.string().regex(/^[a-z0-9-]{1,80}$/)
const price=z.number().int().min(1).max(100000)
const imagePath=/\.(jpe?g|webp|png)$/i
const asset=z.string().max(600).refine(value=>{
  if(/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(jpe?g|webp|png|mp4|webm)$/i.test(value))return true
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL
  if(!url)return false
  return value.startsWith(new URL(url).origin+'/storage/v1/object/public/mips-media/')&&/\.(jpe?g|webp|png|mp4|webm)$/i.test(value)
})
const photoAsset=asset.refine(value=>imagePath.test(value))
const phone=z.string().regex(/^\+212[567]\d{8}$/)
const recordSchemas={
  products:z.object({slug,category:slug,title:localized,description:localized,media:z.array(asset).max(100),seo_title:z.object({fr:z.string().max(160),ar:z.string().max(160),en:z.string().max(160)}).optional(),seo_description:z.object({fr:z.string().max(320),ar:z.string().max(320),en:z.string().max(320)}).optional(),tags:z.array(z.string().trim().min(1).max(60)).max(30).optional(),active:z.boolean(),featured:z.boolean().optional(),new_arrival:z.boolean().optional()}),
  categories:z.object({slug,title:localized,active:z.boolean()}),
  variants:z.object({sku:z.string().regex(/^[A-Za-z0-9-]{1,80}$/),product:slug,color:localized,size:z.number().int().min(15).max(60),price,old_price:price.nullable(),stock:z.number().int().min(0).max(1000000),active:z.boolean()}).refine(v=>v.old_price===null||v.old_price>v.price),
  shipping:z.object({fee:z.number().int().min(0).max(1000),free_from:z.number().int().positive().nullable(),active:z.boolean(),estimate:z.object({fr:z.string().trim().max(150),ar:z.string().trim().max(150),en:z.string().trim().max(150)})}),
  coupons:z.object({code:z.string().regex(/^[A-Z0-9-]{3,32}$/),percent:z.number().int().min(1).max(90),active:z.boolean()}),
  staff:z.object({id:z.uuid(),role:z.enum(['catalog','fulfillment'])}),
  contact:z.object({brandName:z.literal('MIPS STORE'),phone,whatsapp:z.string().regex(/^212[67]\d{8}$/),email:z.email().max(254),instagram:z.url().regex(/^https:\/\/(?:www\.)?instagram\.com\//),tiktok:z.url().regex(/^https:\/\/(?:www\.)?tiktok\.com\//)}),
  store_pages:z.object({slug:z.enum(pages.map(p=>p.slug)),title:localized,body:z.object({fr:z.string().trim().min(1).max(8000),ar:z.string().trim().min(1).max(8000),en:z.string().trim().min(1).max(8000)}),approved:z.boolean()}),
  seo:z.object({title:localized,description:localized}),
  home:z.object({announcement:localized,announcements:z.array(localized).max(6).optional(),slides:z.array(z.object({image:photoAsset,mobileImage:z.union([photoAsset,z.literal('')]).optional(),mobilePosition:z.enum(['top','center','bottom']).optional(),title:localized,text:localized,cta:z.object({fr:z.string().max(80),ar:z.string().max(80),en:z.string().max(80)}).optional(),href:z.string().regex(/^\/(shop|offers|categories(\/[a-z0-9-]+)?|product\/[a-z0-9-]+)$/).optional()})).min(1).max(8),faq:z.array(z.object({question:localized,answer:localized})).min(1).max(12).optional(),video:z.union([asset,z.literal('')]),story:localized})
}
const definitions={...recordSchemas,studio_home:recordSchemas.home}
const prefix=(lang:string)=>'/'+(isLang(lang)?lang:'fr')+'/admin'
export async function signIn(lang:string,form:FormData){
  const email=z.email().max(254).safeParse(form.get('email'))
  const password=z.string().min(8).max(128).safeParse(form.get('password'))
  const supabase=await session()
  if(!supabase||!email.success||!password.success)redirect(prefix(lang)+'?error=1')
  const result=await supabase.auth.signInWithPassword({email:email.data,password:password.data})
  if(result.error)redirect(prefix(lang)+'?error=1')
  redirect(prefix(lang))
}
export async function signOut(lang:string){
  const supabase=await session()
  await supabase?.auth.signOut({scope:'local'})
  redirect(prefix(lang))
}
export async function updateRecord(lang:string,section:string,form:FormData){
  if(!Object.hasOwn(definitions,section))redirect(prefix(lang)+'?error=1')
  const target=section as keyof typeof definitions
  const user=await staff()
  let value:unknown
  try{const raw=String(form.get('payload'));if(raw.length<=32000)value=JSON.parse(raw)}catch{}
  const parsed=definitions[target].safeParse(value)
  const url=prefix(lang)+'?tab='+target
  const allowed=user?.role==='owner'||user?.role==='catalog'&&['products','categories','variants','coupons','home','studio_home'].includes(target)||user?.role==='fulfillment'&&target==='shipping'
  if(!user||!allowed||!parsed.success)redirect(url+'&error=1')
  if(target==='staff'&&'id' in parsed.data&&parsed.data.id===user.id)redirect(url+'&error=1')
  const result=target==='contact'||target==='home'||target==='studio_home'||target==='seo'
    ?await user.client.from('settings').upsert({key:target,value:parsed.data})
    :target==='shipping'
      ?await user.client.from('shipping').upsert({code:'morocco',city:tr('Maroc','المغرب','Morocco'),...parsed.data})
      :await user.client.from(target).upsert<Record<string,unknown>>(parsed.data)
  redirect(url+(result.error?'&error=1':'&saved=1'))
}
export async function changeStatus(lang:string,id:string,form:FormData){
  const user=await staff()
  const data=z.object({id:z.uuid(),status:z.enum(orderStatuses)}).safeParse({id,status:form.get('status')})
  const url=prefix(lang)+'?tab=orders'
  if(!user||!canManageOrders(user.role)||!data.success)redirect(url+'&error=1')
  const r=await user.client.rpc('change_order_status',{p_id:data.data.id,p_status:data.data.status})
  redirect(url+(!r.error&&r.data?'&saved=1':'&error=1'))
}

export async function moderateReview(lang:string,id:string,approved:boolean){
  const url=prefix(lang)+'?tab=reviews'
  const user=await staff()
  if(!user||!['owner','catalog'].includes(user.role)||!z.uuid().safeParse(id).success)redirect(url+'&error=1')
  const result=await user.client.from('product_reviews').update({approved}).eq('id',id)
  redirect(url+(result.error?'&error=1':'&saved=1'))
}

export async function setDelivery(lang:string,id:string,form:FormData){
  const url=prefix(lang)+'?tab=orders'
  const user=await staff()
  const fields=z.object({id:z.uuid(),carrier:z.string().trim().max(100),tracking:z.string().trim().max(120),note:z.string().trim().max(500)})
    .safeParse({id,carrier:form.get('carrier'),tracking:form.get('tracking'),note:form.get('note')})
  if(!user||!canManageOrders(user.role)||!fields.success)redirect(url+'&error=1')
  const result=await user.client.rpc('set_order_delivery',{p_id:id,p_carrier:fields.data.carrier,p_tracking:fields.data.tracking,p_note:fields.data.note})
  redirect(url+(!result.error&&result.data?'&saved=1':'&error=1'))
}

export async function removeStaff(lang:string,id:string){
  const url=prefix(lang)+'?tab=staff'
  const user=await staff()
  if(!user||user.role!=='owner'||!z.uuid().safeParse(id).success||id===user.id)redirect(url+'&error=1')
  const result=await user.client.from('staff').delete().eq('id',id).neq('role','owner').select('id').maybeSingle()
  redirect(url+(!result.error&&result.data?'&saved=1':'&error=1'))
}

export async function saveDeliveryCompany(lang:string,form:FormData){
  const url=prefix(lang)+'?tab=carriers'
  const user=await staff()
  const input=z.object({code:slug,name:z.string().trim().min(1).max(100),active:z.boolean()})
    .safeParse({code:form.get('code'),name:form.get('name'),active:form.get('active')==='on'})
  if(!user||!canManageOrders(user.role)||!input.success)redirect(url+'&error=1')
  const result=await user.client.from('delivery_companies').upsert(input.data)
  redirect(url+(result.error?'&error=1':'&saved=1'))
}

export async function addStoreExpense(lang:string,form:FormData){
  const url=prefix(lang)+'?tab=finance'
  const user=await staff()
  const input=z.object({incurred_on:z.iso.date(),description:z.string().trim().min(1).max(200),amount_mad:z.coerce.number().int().min(1).max(100000000)})
    .safeParse({incurred_on:form.get('incurred_on'),description:form.get('description'),amount_mad:form.get('amount_mad')})
  if(!user||user.role!=='owner'||!input.success)redirect(url+'&error=1')
  const result=await user.client.from('store_expenses').insert(input.data)
  redirect(url+(result.error?'&error=1':'&saved=1'))
}

export async function settleOrder(lang:string,form:FormData){
  const url=prefix(lang)+'?tab=finance'
  const user=await staff()
  const input=z.object({order:z.uuid(),amount:z.coerce.number().int().min(1).max(25001000),reference:z.string().trim().min(1).max(120)})
    .safeParse({order:form.get('order'),amount:form.get('amount'),reference:form.get('reference')})
  if(!user||user.role!=='owner'||!input.success)redirect(url+'&error=1')
  const result=await user.client.rpc('record_cod_settlement',{p_order:input.data.order,p_amount:input.data.amount,p_reference:input.data.reference})
  redirect(url+(result.error||result.data!==true?'&error=1':'&saved=1'))
}
