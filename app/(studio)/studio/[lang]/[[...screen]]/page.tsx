import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,locales} from '@/lib/content'
import StudioApp from '@/app/studio-ui/StudioApp'
import {loadStudioCustomer,loadStudioStorefront} from '@/app/studio-ui/storefront'
import {studioColor,colorSlugs} from '@/app/studio-ui/catalog'
import {storefront} from '@/lib/db'
import design from '@/app/studio-ui/design.json'

type Props={params:Promise<{lang:string;screen?:string[]}>}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {lang,screen=[]}=await params
  if(!isLang(lang))return {}
  const path=screen.length?'/'+screen.join('/'):''
  const color=screen[0]==='product'?studioColor(screen[1]??''):undefined
  const data=await storefront()
  const product=color?data.products.find(p=>p.slug===colorSlugs[color]):undefined
  const saved=data.seoSaved?data.seo:undefined
  const title=product?.seo_title?.[lang]||product?.title[lang]||saved?.title[lang]||design.seo.metaTitle[lang]
  const description=product?.seo_description?.[lang]||product?.description[lang]||saved?.description[lang]||design.seo.metaDescription[lang]
  return {
    title,description,keywords:product?.tags,
    openGraph:{title,description,images:product?.media.filter(url=>!url.match(/\\.(mp4|webm)(\\?|$)/i)).slice(0,4)},
    alternates:{canonical:'/'+lang+path,languages:Object.fromEntries(locales.map(code=>[code,'/'+code+path]))},
    ...(screen[0]==='checkout'?{robots:{index:false,follow:false}}:{}),
  }
}

export default async function Page({params}:Props){
  const {lang,screen=[]}=await params
  if((await headers()).get('x-mips-studio')!=='1')notFound()
  const [page,slug]=screen
  if(!isLang(lang)||screen.length>2||page&&!['product','checkout','size-guide','contact'].includes(page)||slug&&page!=='product')notFound()
  const color=slug?studioColor(slug):undefined
  if(slug&&!color)notFound()
  const [storefront,customer]=await Promise.all([loadStudioStorefront(lang),loadStudioCustomer()])
  if(color&&!storefront.product.colors.some(item=>item.key===color&&item.enabled))notFound()
  return <StudioApp locale={lang} initialPage={page??'home'} initialColor={color} storefront={storefront} customer={customer}/>
}
