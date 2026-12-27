'use server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {z} from 'zod'
import {isLang} from '@/lib/content'
import {staff} from '@/lib/db'
import {blogSlug,defaultPosts,slugify} from '@/lib/blog'
import {isMissingTable} from '@/lib/blog-store'

export type BlogError='session'|'forbidden'|'title'|'body'|'language'|'length'|'image'|'date'|'exists'|'migration'|'database'
export type BlogState={error?:BlogError}
const page=(lang:string)=>'/'+(isLang(lang)?lang:'fr')+'/admin?tab=blog'
const field=(max:number)=>z.object({fr:z.string().trim().max(max),ar:z.string().trim().max(max),en:z.string().trim().max(max)})
const image=z.string().max(600).refine(value=>{
  if(value===''||!value.includes('..')&&/^\/assets\/[\w./-]+\.(jpe?g|png|webp)$/i.test(value))return true
  try{
    const url=new URL(value)
    return url.origin===new URL(process.env.NEXT_PUBLIC_SUPABASE_URL??'').origin&&url.pathname.startsWith('/storage/v1/object/public/mips-media/')&&/\.(jpe?g|png|webp)$/i.test(url.pathname)
  }catch{return false}
})
const schema=z.object({title:field(160),excerpt:field(320),body:field(30000),image,image_alt:field(200),active:z.boolean(),published_on:z.iso.date()})

async function editor(){
  const user=await staff()
  return !user?'session' as const:['owner','catalog'].includes(user.role)?user:'forbidden' as const
}
const refresh=()=>revalidatePath('/','layout')

/** Errors are returned (not redirected) so the text being written is never lost. */
export async function saveBlogPost(lang:string,existing:string|null,_state:BlogState,form:FormData):Promise<BlogState>{
  const user=await editor()
  if(typeof user==='string')return {error:user}
  const localized=(name:string)=>Object.fromEntries(['fr','ar','en'].map(code=>[code,String(form.get(name+'_'+code)??'').replace(/\r\n/g,'\n')]))
  const parsed=schema.safeParse({title:localized('title'),excerpt:localized('excerpt'),body:localized('body'),image:String(form.get('image')??''),image_alt:localized('image_alt'),
    active:form.get('active')==='on',published_on:form.get('published_on')})
  if(!parsed.success){
    const key=parsed.error.issues[0]?.path[0]
    return {error:key==='image'?'image':key==='published_on'?'date':'length'}
  }
  const value=parsed.data
  if(!value.title.fr)return {error:'title'}
  if(!value.body.fr)return {error:'body'}
  if((['ar','en'] as const).some(code=>Boolean(value.title[code])!==Boolean(value.body[code])))return {error:'language'}
  const slug=existing??slugify(value.title.fr)
  if(!blogSlug.test(slug)||slug.length>80)return {error:'title'}
  if(!existing&&defaultPosts.some(post=>post.slug===slug))return {error:'exists'}
  const row={slug,...value,updated_at:new Date().toISOString()},table=user.client.from('blog_posts')
  const result=await (existing?table.upsert(row):table.insert(row)).select('slug')
  if(result.error){
    console.error('Article not saved',{code:result.error.code})
    return {error:result.error.code==='23505'?'exists':isMissingTable(result.error.code)?'migration':'database'}
  }
  if(!result.data?.length)return {error:'forbidden'}
  refresh()
  redirect(page(lang)+'&saved=1')
}

/** Built-in articles come back when their saved copy is deleted, so they can only be hidden. */
export async function deleteBlogPost(lang:string,slug:string,form:FormData){
  const user=await editor()
  if(typeof user==='string')redirect(page(lang)+'&error='+user)
  if(form.get('confirm')!=='yes')redirect(page(lang)+'&error=confirm')
  if(!blogSlug.test(slug)||defaultPosts.some(post=>post.slug===slug))redirect(page(lang)+'&error=forbidden')
  const result=await user.client.from('blog_posts').delete().eq('slug',slug).select('slug')
  if(result.error||!result.data?.length)redirect(page(lang)+'&error='+(result.error?'1':'forbidden'))
  refresh()
  redirect(page(lang)+'&deleted=1')
}
