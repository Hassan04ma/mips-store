import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,isVideo,locales} from '@/lib/content'
import StudioApp from '@/app/studio-ui/StudioApp'
import {loadStudioCustomer,loadStudioStorefront} from '@/app/studio-ui/storefront'
import {studioColor,colorSlugs} from '@/app/studio-ui/catalog'
import {storefront,storefront as loadCatalog} from '@/lib/db'
import design from '@/app/studio-ui/design.json'

/** New gallery photos first (1600px WebP); legacy media only for products without a gallery. */
function productPhotos(product:{gallery?:{kind:string;url:string;main?:boolean}[]|null;media:string[]}){
  const gallery=(product.gallery??[]).filter(item=>item.kind==='image')
  const ordered=[...gallery.filter(item=>item.main),...gallery.filter(item=>!item.main)].map(item=>item.url)
  return ordered.length?ordered:product.media.filter(url=>!isVideo(url))
}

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
    openGraph:{title,description,images:product?productPhotos(product).slice(0,4):undefined},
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
  const [storefront,customer,data]=await Promise.all([loadStudioStorefront(lang),loadStudioCustomer(),color?loadCatalog():null])
  if(color&&!storefront.product.colors.some(item=>item.key===color&&item.enabled))notFound()
  const product=color&&data?data.products.find(p=>p.slug===colorSlugs[color]):undefined
  const site=(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')
  const reviews=color?storefront.reviews.filter(review=>review.colorKey===color):[]
  const schema=product&&data?{'@context':'https://schema.org','@type':'Product',name:product.title[lang],description:product.description[lang],
    image:productPhotos(product).slice(0,6).map(url=>url.startsWith('/')?site+url:url),brand:{'@type':'Brand',name:'MIPS STORE'},sku:product.slug,
    offers:data.variants.filter(v=>v.product===product.slug&&v.active).map(v=>({'@type':'Offer',sku:v.sku,price:v.price,priceCurrency:'MAD',url:site+'/'+lang+'/product/'+product.slug,
      availability:'https://schema.org/'+(v.stock>0?'InStock':'OutOfStock'),itemCondition:'https://schema.org/NewCondition'})),
    ...(reviews.length?{aggregateRating:{'@type':'AggregateRating',ratingValue:(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1),reviewCount:reviews.length}}:{})}:null
  return <>{schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>}<StudioApp locale={lang} initialPage={page??'home'} initialColor={color} storefront={storefront} customer={customer}/></>
}
