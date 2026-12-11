'use server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {z} from 'zod'
import {isLang} from '@/lib/content'
import {session} from '@/lib/db'

const back=(lang:string,view:string,extra='')=>'/'+(isLang(lang)?lang:'fr')+'/account?view='+view+extra
async function customer(lang:string){
  const client=await session()
  const result=client?await client.auth.getUser():null
  if(!client||!result?.data.user)redirect('/'+(isLang(lang)?lang:'fr')+'/account?error=session')
  return {client,user:result.data.user}
}
const phone=z.string().trim().max(25).transform(value=>value.replace(/[\s().-]/g,'').replace(/^(?:\+212|00212|212(?=0?[5-7]\d{8}$))0?/,'0'))
  .pipe(z.string().regex(/^(0[5-7]\d{8})?$/))

export async function saveAddress(lang:string,form:FormData){
  const {client,user}=await customer(lang)
  const value=z.object({
    id:z.uuid().optional(),label:z.string().trim().max(40),city:z.string().trim().min(2).max(80),
    address:z.string().trim().min(5).max(240),phone,makeDefault:z.boolean(),
  }).safeParse({id:form.get('id')||undefined,label:form.get('label')??'',city:form.get('city'),address:form.get('address'),phone:form.get('phone')??'',makeDefault:form.get('default')==='on'})
  if(!value.success)redirect(back(lang,'addresses','&error=validation'))
  const {id,makeDefault,...fields}=value.data
  const existing=await client.from('customer_addresses').select('id').eq('user_id',user.id).limit(51)
  if(!id&&(existing.data?.length??0)>=50)redirect(back(lang,'addresses','&error=limit'))
  const write=(values:Record<string,unknown>)=>id
    ?client.from('customer_addresses').update(values).eq('id',id).eq('user_id',user.id).select('id').maybeSingle()
    :client.from('customer_addresses').insert({...values,user_id:user.id}).select('id').maybeSingle()
  let saved=await write(fields)
  // Before migration 20261211200000 the table has only city and address: save those.
  if(saved.error&&['PGRST204','42703'].includes(saved.error.code??''))saved=await write({city:fields.city,address:fields.address})
  if(saved.error||!saved.data)redirect(back(lang,'addresses','&error=database'))
  if(makeDefault||!existing.data?.length)await client.rpc('set_default_address',{p_id:saved.data.id})
  revalidatePath('/'+lang,'layout')
  redirect(back(lang,'addresses','&saved=1'))
}

export async function deleteAddress(lang:string,id:string){
  const {client,user}=await customer(lang)
  if(!z.uuid().safeParse(id).success)redirect(back(lang,'addresses','&error=1'))
  const removed=await client.from('customer_addresses').delete().eq('id',id).eq('user_id',user.id).select('id')
  redirect(back(lang,'addresses',removed.error||!removed.data?.length?'&error=1':'&deleted=1'))
}

export async function setDefaultAddress(lang:string,id:string){
  const {client}=await customer(lang)
  if(!z.uuid().safeParse(id).success)redirect(back(lang,'addresses','&error=1'))
  const result=await client.rpc('set_default_address',{p_id:id})
  redirect(back(lang,'addresses',result.error||!result.data?'&error=1':'&saved=1'))
}

export async function requestReturn(lang:string,form:FormData){
  const {client,user}=await customer(lang)
  const value=z.object({
    order_id:z.uuid(),kind:z.enum(['exchange','return']),reason:z.enum(['size','defect','different','changed_mind','other']),
    exchange_size:z.string().regex(/^(3[5-9]|4[0-9])$/).nullable(),details:z.string().trim().max(600),
  }).safeParse({order_id:form.get('order_id'),kind:form.get('kind'),reason:form.get('reason'),exchange_size:String(form.get('exchange_size')||'')||null,details:form.get('details')??''})
  if(!value.success)redirect(back(lang,'returns','&error=validation'))
  if(value.data.kind==='return')value.data.exchange_size=null
  const created=await client.from('return_requests').insert({...value.data,user_id:user.id}).select('id').maybeSingle()
  if(created.error)redirect(back(lang,'returns','&error='+(created.error.code==='23505'?'duplicate':created.error.code==='42501'?'window':'database')))
  redirect(back(lang,'returns','&saved=1'))
}

export async function changePassword(lang:string,form:FormData){
  const {client,user}=await customer(lang)
  const value=z.object({current:z.string().min(1).max(128),next:z.string().min(12).max(128)}).safeParse({current:form.get('current'),next:form.get('next')})
  if(!value.success||!user.email)redirect(back(lang,'security','&error=validation'))
  const check=await client.auth.signInWithPassword({email:user.email,password:value.data.current})
  if(check.error)redirect(back(lang,'security','&error=password'))
  const updated=await client.auth.updateUser({password:value.data.next})
  redirect(back(lang,'security',updated.error?'&error=database':'&saved=1'))
}
