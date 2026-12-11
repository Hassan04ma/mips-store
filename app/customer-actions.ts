'use server'
import {cookies,headers} from 'next/headers'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {z} from 'zod'
import {session,service,storefront} from '@/lib/db'
import {isLang} from '@/lib/content'

const base=(lang:string)=>'/'+(isLang(lang)?lang:'fr')
const field=(form:FormData,name:string)=>String(form.get(name)??'').trim()
const password=z.string().min(12).max(128)
const address=z.object({city:z.string().min(2).max(80),address:z.string().min(5).max(240)})
/** Where a customer goes after signing in: back to checkout, to the account, or to the store (default). */
function nextPath(lang:string,value:FormDataEntryValue|string|null){
  const next=String(value??'')
  return base(lang)+(next==='checkout'?'/checkout':next==='account'?'/account':'')
}

async function callback(lang:string,recovery=false,next=''){
  const request=await headers(), host=request.get('host')??''
  const configured=process.env.NEXT_PUBLIC_SITE_URL
  const origin=configured?new URL(configured).origin:process.env.VERCEL&&/^[a-z0-9-]+\.vercel\.app$/.test(host)?'https://'+host:!process.env.VERCEL&&/^(localhost|127\.0\.0\.1):\d+$/.test(host)?'http://'+host:null
  if(!origin)return undefined
  return origin+'/auth/callback?lang='+base(lang).slice(1)+(recovery?'&recovery=1':'')+(['checkout','account'].includes(next)?'&next='+next:'')
}

export async function accountAuth(lang:string,mode:string,form:FormData){
  const url=base(lang)+'/account',client=await session(), email=z.email().max(254).safeParse(field(form,'email'))
  const pass=password.safeParse(form.get('password'))
  if(!client||!email.success||mode!=='recover'&&!pass.success)redirect(url+'?mode='+mode+'&error=1')
  if(mode==='register'){
    const target=await callback(lang,false,field(form,'next'))
    if(!target)redirect(url+'?mode=register&error=1')
    const result=await client.auth.signUp({email:email.data,password:pass.data!,options:{emailRedirectTo:target}})
    if(result.error)redirect(url+'?mode=register&error=1')
    redirect(url+'?sent=1')
  }
  if(mode==='recover'){
    const target=await callback(lang,true)
    if(!target)redirect(url+'?mode=recover&error=1')
    await client.auth.resetPasswordForEmail(email.data,{redirectTo:target})
    redirect(url+'?sent=1')
  }
  const result=await client.auth.signInWithPassword({email:email.data,password:pass.data!})
  const next=field(form,'next')
  if(result.error)redirect(url+'?error=1'+(['checkout','account'].includes(next)?'&next='+next:''))
  // Cart, favourites and language live in the browser and in the URL, so they are kept as they are.
  redirect(nextPath(lang,next))
}

async function reviewPhoto(file:FormDataEntryValue|null,user:string){
  if(!(file instanceof File)||!file.size)return null
  const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as Record<string,string>)[file.type]
  if(!ext||file.size>700000)throw Error('Review photo size or type')
  const bytes=new Uint8Array(await file.arrayBuffer())
  const begins=(sig:number[])=>sig.every((n,i)=>bytes[i]===n)
  if(ext==='jpg'&&!begins([255,216,255])||ext==='png'&&!begins([137,80,78,71,13,10,26,10])||
     ext==='webp'&&(!begins([82,73,70,70])||String.fromCharCode(...bytes.slice(8,12))!=='WEBP'))throw Error('Invalid image')
  const bucket=service()?.storage.from('mips-review-photos')
  if(!bucket)throw Error('Storage unavailable')
  const path=user+'/'+crypto.randomUUID()+'.'+ext
  const {error}=await bucket.upload(path,bytes,{contentType:file.type,upsert:false})
  if(error)throw error
  return {path,bucket}
}

/** Product page the review form came from, so the customer returns to it after submitting. */
function reviewReturn(value:FormDataEntryValue|null){
  const path=String(value??'')
  return /^\/(fr|ar|en)\/product\/[a-z0-9-]{1,80}$/.test(path)?path:null
}

export async function accountChange(lang:string,form:FormData){
  const url=base(lang)+'/account', client=await session(), jar=await cookies()
  const action=field(form,'action')
  if(action==='logout'){
    await client?.auth.signOut({scope:'local'})
    jar.delete('mips-recovery')
    redirect(url)
  }
  const back=action==='review'?reviewReturn(form.get('return')):null
  const {data}=client?await client.auth.getUser():{data:null}
  if(!client||!data?.user)redirect(back?back+'?review=login#reviews':url+'?error=1')
  const user_id=data.user.id
  let failed=true
  if(action==='password'){
    const pass=password.safeParse(form.get('password'))
    if(pass.success&&jar.get('mips-recovery')?.value===user_id){
      failed=Boolean((await client.auth.updateUser({password:pass.data})).error)
      if(!failed)jar.delete('mips-recovery')
    }
  }
  if(action==='profile'){
    const p=z.object({name:z.string().max(120),phone:z.string().max(25)}).safeParse({name:field(form,'name'),phone:field(form,'phone')})
    if(p.success)failed=Boolean((await client.from('customer_profiles').upsert({user_id,...p.data})).error)
  }
  if(action==='address'){
    const p=address.safeParse({city:field(form,'city'),address:field(form,'address')})
    if(p.success)failed=Boolean((await client.from('customer_addresses').insert({user_id,...p.data})).error)
  }
  if(action==='remove-address'&&z.uuid().safeParse(form.get('id')).success){
    failed=Boolean((await client.from('customer_addresses').delete().eq('user_id',user_id).eq('id',field(form,'id'))).error)
  }
  if(action==='remove-wish'){
    failed=Boolean((await client.from('customer_wishlist').delete().eq('user_id',user_id).eq('product',field(form,'product'))).error)
  }
  if(action==='cancel-order'&&z.uuid().safeParse(form.get('id')).success){
    const cancelled=await client.rpc('cancel_customer_order',{p_id:field(form,'id')})
    failed=Boolean(cancelled.error)||cancelled.data!==true
  }
  let reviewStatus='error'
  if(action==='review'){
    const p=z.object({product:z.string().regex(/^[a-z0-9-]{1,80}$/),rating:z.coerce.number().int().min(1).max(5),body:z.string().min(3).max(800)}).safeParse({product:field(form,'product'),rating:field(form,'rating'),body:field(form,'body')})
    const author=field(form,'author_name').replace(/\s+/g,' ').slice(0,60)
    if(p.success){
      const eligible=await client.rpc('can_review_product',{p_product:p.data.product})
      if(eligible.data!==true)reviewStatus='not-eligible'
      else{
        let photo:Awaited<ReturnType<typeof reviewPhoto>>=null
        try{
          photo=await reviewPhoto(form.get('photo'),user_id)
          const row:Record<string,unknown>={user_id,...p.data,photo_path:photo?.path??null}
          let inserted=await client.from('product_reviews').insert(author?{...row,author_name:author}:row)
          // Databases without the 20261210120000 migration have no author_name column yet: save the review without it.
          if(inserted.error?.code==='PGRST204'&&author)inserted=await client.from('product_reviews').insert(row)
          failed=Boolean(inserted.error)
          if(inserted.error?.code==='23505')reviewStatus='duplicate'
        }catch{failed=true}
        if(failed&&photo)await photo.bucket.remove([photo.path])
        if(!failed)reviewStatus='sent'
      }
    }
  }
  revalidatePath(url)
  if(back){revalidatePath(back);redirect(back+'?review='+reviewStatus+'#reviews')}
  const view=['dashboard','profile','orders','addresses','reviews','security'].includes(field(form,'view'))?'view='+field(form,'view')+'&':''
  redirect(url+'?'+view+(failed?'error=1':'saved=1'))
}

export async function writeWishlist(product:string,desired:boolean){
  if(!/^[a-z0-9-]{1,80}$/.test(product))return false
  const client=await session(), result=client?await client.auth.getUser():null
  if(!client||!result?.data.user)return null
  const user_id=result.data.user.id
  const saved=desired?await client.from('customer_wishlist').upsert({user_id,product}):
    await client.from('customer_wishlist').delete().eq('user_id',user_id).eq('product',product)
  return !saved.error
}

/** Merges the browser favourites into the signed-in account (no duplicates) and returns the account list. */
export async function syncFavorites(slugs:string[]){
  const wanted=[...new Set((Array.isArray(slugs)?slugs:[]).filter(slug=>typeof slug==='string'&&/^[a-z0-9-]{1,80}$/.test(slug)))].slice(0,100)
  const client=await session(), result=client?await client.auth.getUser():null
  if(!client||!result?.data.user)return null
  const user_id=result.data.user.id
  if(wanted.length){
    // Customers cannot read the products table: check against the public catalogue (the foreign key still guards the insert).
    const known=new Set((await storefront()).products.filter(product=>product.active).map(product=>product.slug))
    const valid=wanted.filter(slug=>known.has(slug))
    if(valid.length)await client.from('customer_wishlist').upsert(valid.map(product=>({user_id,product})),{onConflict:'user_id,product',ignoreDuplicates:true})
  }
  const saved=await client.from('customer_wishlist').select('product').eq('user_id',user_id).limit(100)
  return saved.error?null:(saved.data??[]).map(row=>row.product as string)
}
