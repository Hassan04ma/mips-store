import 'server-only'
import {createClient} from '@supabase/supabase-js'
import {createServerClient} from '@supabase/ssr'
import {cookies} from 'next/headers'
import {defaultSeo} from './experience'
import {defaultHome,defaultContact,seedCategory,seedProducts,seedVariants,type Category,type Product,type Variant,type Shipping,type Contact,type Home} from './content'
export const supaUrl=()=>process.env.NEXT_PUBLIC_SUPABASE_URL
export const publicKey=()=>process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export function service(){
  const url=supaUrl(), key=process.env.SUPABASE_SERVICE_ROLE_KEY
  return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null
}
export async function session(){
  const url=supaUrl(),key=publicKey()
  if(!url||!key)return null
  const jar=await cookies()
  return createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll(items){try{items.forEach(({name,value,options})=>jar.set(name,value,options))}catch{/* proxy refresh */}}}})
}
export async function staff(){
  const client=await session()
  if(!client)return null
  const {data}=await client.auth.getUser()
  if(!data.user)return null
  const {data:role}=await client.rpc('staff_role')
  return ['owner','catalog','fulfillment'].includes(role)?{client,role:String(role),id:data.user.id}:null
}
export async function storefront(){
  const client=service()
  if(!client)return {products:seedProducts,variants:seedVariants,categories:[seedCategory],shipping:[] as Shipping[],contact:defaultContact,home:defaultHome,configured:false,seo:defaultSeo}
  const [p,v,c,s,settings]=await Promise.all([
    client.from('products').select('*').eq('active',true),
    client.from('variants').select('*').eq('active',true),
    client.from('categories').select('*').eq('active',true),
    client.from('shipping').select('*').eq('active',true),
    client.from('settings').select('*')
  ])
  const failures=[p,v,c,s,settings].flatMap((response,index)=>response.error?[{table:['products','variants','categories','shipping','settings'][index],status:response.status,code:response.error.code}]:[])
  if(failures.length){
    console.error('Store data unavailable',failures)
    throw new Error('Store data unavailable')
  }
  const recordedHome=settings.data?.find(s=>s.key==='home')?.value as Home|undefined
  const originals=['/assets/hero.jpg','/assets/olive-pierre.jpg','/assets/marron-pierre.jpg']
  const initialImages=recordedHome?.slides.length===originals.length&&recordedHome.slides.every((slide,i)=>slide.image===originals[i])
  const home=recordedHome?{...defaultHome,...recordedHome,slides:initialImages?
    recordedHome.slides.map((slide,i)=>({...slide,image:defaultHome.slides[i].image})):recordedHome.slides}:defaultHome
  const categories=(c.data??[]) as Category[]
  const products=(p.data??[]).filter(row=>categories.some(c=>c.slug===row.category)) as Product[]
  return {products,variants:(v.data??[]).filter(row=>products.some(p=>p.slug===row.product)) as Variant[],categories,
    shipping:(s.data??[]) as Shipping[],contact:(settings.data?.find(s=>s.key==='contact')?.value??defaultContact) as Contact,
    home,configured:true,seo:(settings.data?.find(s=>s.key==='seo')?.value??defaultSeo) as typeof defaultSeo}
}
