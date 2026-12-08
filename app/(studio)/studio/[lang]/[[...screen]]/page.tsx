import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,locales} from '@/lib/content'
import StudioApp from '@/app/studio-ui/StudioApp'
import {loadStudioCustomer,loadStudioStorefront} from '@/app/studio-ui/storefront'
import {studioColor} from '@/app/studio-ui/catalog'
import design from '@/app/studio-ui/design.json'

type Props={params:Promise<{lang:string;screen?:string[]}>}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {lang,screen=[]}=await params
  if(!isLang(lang))return {}
  const path=screen.length?'/'+screen.join('/'):''
  return {
    title:design.seo.metaTitle[lang],description:design.seo.metaDescription[lang],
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
