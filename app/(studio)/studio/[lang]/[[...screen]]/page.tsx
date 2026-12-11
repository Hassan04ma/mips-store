import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,isVideo,locales} from '@/lib/content'
import StudioApp from '@/app/studio-ui/StudioApp'
import {loadStudioCustomer,loadStudioStorefront} from '@/app/studio-ui/storefront'
import {studioColor,colorSlugs} from '@/app/studio-ui/catalog'
import {storefront,storefront as loadCatalog} from '@/lib/db'
import design from '@/app/studio-ui/design.json'
import {homeSeo,languages,ogLocale,productSeo,siteUrl} from '@/lib/seo'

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
  const variant=product?data.variants.filter(v=>v.product===product.slug&&v.active).sort((a,b)=>a.price-b.price)[0]:undefined
  const generated=product?productSeo(lang,variant?.color[lang]??product.title[lang],variant?.price):undefined
  // Admin SEO fields first, then texts generated from the product (they follow admin edits automatically).
  const title=product?.seo_title?.[lang]||generated?.title||saved?.title[lang]||homeSeo.title[lang]
  const description=product?.seo_description?.[lang]||generated?.description||saved?.description[lang]||homeSeo.description[lang]
  const images=product?productPhotos(product).slice(0,4):[design.seo.ogImage]
  const privatePage=screen[0]==='checkout'
  return {
    title:{absolute:title},description,keywords:[...(product?.tags??[]),...homeSeo.keywords],
    openGraph:{type:'website',siteName:'MIPS STORE',locale:ogLocale[lang],url:'/'+lang+path,title,description,images:images.map(url=>({url,alt:title}))},
    twitter:{card:'summary_large_image',title,description,images},
    alternates:{canonical:'/'+lang+path,languages:languages(path)},
    ...(privatePage?{robots:{index:false,follow:false}}:{}),
  }
}

export default async function Page({params}:Props){
  const {lang,screen=[]}=await params
  if((await headers()).get('x-mips-studio')!=='1')notFound()
  const [page,slug]=screen
  if(!isLang(lang)||screen.length>2||page&&!['product','checkout','size-guide','contact'].includes(page)||slug&&page!=='product')notFound()
  const color=slug?studioColor(slug):undefined
  if(slug&&!color)notFound()
  const [storefront,customer,data]=await Promise.all([loadStudioStorefront(lang),loadStudioCustomer(),loadCatalog()])
  if(color&&!storefront.product.colors.some(item=>item.key===color&&item.enabled))notFound()
  const product=color&&data?data.products.find(p=>p.slug===colorSlugs[color]):undefined
  const site=siteUrl()
  const reviews=color?storefront.reviews.filter(review=>review.colorKey===color):[]
  const schema=product&&data?{'@context':'https://schema.org','@type':'Product',name:product.title[lang],description:product.description[lang],
    image:productPhotos(product).slice(0,6).map(url=>url.startsWith('/')?site+url:url),brand:{'@type':'Brand',name:'MIPS STORE'},sku:product.slug,
    offers:data.variants.filter(v=>v.product===product.slug&&v.active).map(v=>({'@type':'Offer',sku:v.sku,price:v.price,priceCurrency:'MAD',url:site+'/'+lang+'/product/'+product.slug,
      availability:'https://schema.org/'+(v.stock>0?'InStock':'OutOfStock'),itemCondition:'https://schema.org/NewCondition'})),
    ...(reviews.length?{aggregateRating:{'@type':'AggregateRating',ratingValue:(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1),reviewCount:reviews.length}}:{})}:null
  const home=site+'/'+lang
  const graph=[
    {'@context':'https://schema.org','@type':'Organization','@id':site+'/#organization',name:'MIPS STORE',url:site,logo:site+'/assets/mips-logo-transparent.png',
      sameAs:[data?.contact.instagram,data?.contact.tiktok].filter(Boolean),contactPoint:{'@type':'ContactPoint',telephone:'+212663368805',contactType:'customer service',areaServed:'MA',availableLanguage:['fr','ar','en']}},
    {'@context':'https://schema.org','@type':'WebSite','@id':site+'/#website',name:'MIPS STORE',url:home,inLanguage:lang,publisher:{'@id':site+'/#organization'}},
    ...(product?[{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'MIPS STORE',item:home},
      {'@type':'ListItem',position:2,name:product.title[lang],item:home+'/product/'+product.slug}]}]:[]),
    ...(schema?[schema]:[]),
  ]
  return <>{graph.map((entry,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(entry).replaceAll('<','\\u003c')}}/>)}<StudioApp locale={lang} initialPage={page??'home'} initialColor={color} storefront={storefront} customer={customer}/></>
}
