import 'server-only'
import {service,session,storefront} from '@/lib/db'
import {studioColor,colorSlugs} from './catalog'
import type {ColorKey,ProductAngleImage,CategoryItem,Locale,CustomerPublicProfile,ContactInfo,DeliverySettings,HeroSlide,ProductConfig,ReviewItem,SeoSettings,StoreDesignConfig,VideoSettings} from './shared/commerce'
import designData from './design.json'
import type {GalleryItem} from '@/lib/content'
import {activeOffer} from '@/lib/offers'

const isVideoUrl=(url:string)=>/\.(mp4|webm)(\?|$)/i.test(url)
const placeholder='/assets/logo-full-dark-transparent.png'
/** Ordered gallery: main photo first, hover photo second, then the rest in admin order. */
export function galleryImages(gallery:GalleryItem[]|null|undefined,label:ProductAngleImage['label']):ProductAngleImage[]{
  const photos=(Array.isArray(gallery)?gallery:[]).filter(item=>item&&item.kind==='image'&&typeof item.url==='string'&&item.url)
  if(!photos.length)return []
  const main=photos.find(item=>item.main)??photos[0]
  const hover=photos.find(item=>item.hover&&item!==main)
  const ordered=[main,...(hover?[hover]:[]),...photos.filter(item=>item!==main&&item!==hover)]
  return ordered.map(item=>({url:item.url,thumb:item.thumb||item.url,alt:item.alt,label,cropPreset:'full' as const}))
}
function productImages(media:string[]|undefined,defaults:ProductAngleImage[],fromDatabase:boolean,label:ProductAngleImage['label'],gallery?:GalleryItem[]|null):ProductAngleImage[]{
  if(!fromDatabase)return defaults
  const fromGallery=galleryImages(gallery,label)
  if(fromGallery.length)return fromGallery
  const photos=[...new Set((Array.isArray(media)?media:[]).filter(url=>typeof url==='string'&&url&&!isVideoUrl(url)))]
  if(!photos.length)return [{url:placeholder,label,cropPreset:'full'}]
  return photos.map(url=>({url,label,cropPreset:'full'}))
}

export async function loadStudioStorefront(locale:Locale){
  const [data,offer]=await Promise.all([storefront(),activeOffer()])
  const db=service()
  const since=new Date(Date.now()-90*864e5).toISOString()
  const [published,sold]=await Promise.all([
    db?db.from('product_reviews').select('*').eq('approved',true).order('created_at',{ascending:false}).limit(200):null,
    // Pairs sold per colour over 90 days (service role, aggregated: no customer data leaves the server).
    db?db.from('order_items').select('sku,quantity,orders!inner(status,created_at)').gte('orders.created_at',since).not('orders.status','in','(cancelled,refunded,returned)').limit(5000):null,
  ])
  const productOfSku=new Map(data.variants.map(variant=>[variant.sku,variant.product]))
  const sales:Partial<Record<ColorKey,number>>={}
  for(const row of sold?.data??[]){const color=studioColor(productOfSku.get(row.sku)??'');if(color)sales[color]=(sales[color]??0)+row.quantity}
  const baseline=designData.design as StoreDesignConfig
  const configuredHome=data.studioHome
  const design=configuredHome?{...baseline,copy:{
    ...baseline.copy,detailsDesc:configuredHome.story,
    ...(configuredHome.faq?{faqItems:configuredHome.faq.map((item,index)=>({id:String(index),q:item.question,a:item.answer}))}:{}),
  }}:baseline
  const slides:HeroSlide[]=configuredHome?.slides.map((slide,index)=>({
    id:String(index),image:slide.image,mobileImage:slide.mobileImage,mobilePosition:slide.mobilePosition,title:slide.title,subtitle:slide.text,
    ctaLabel:slide.cta??(designData.slides as HeroSlide[])[0].ctaLabel,
    targetColor:studioColor(slide.href?.split('/').at(-1)??''),
  }))??designData.slides as HeroSlide[]
  const delivery=designData.delivery as DeliverySettings
  const nationwide=data.shipping.find(option=>option.code==='morocco')
  const product=designData.product as ProductConfig
  const available=data.variants.filter(variant=>studioColor(variant.product))
  const lead=[...available].sort((a,b)=>a.price-b.price)[0]
  const productConfig:ProductConfig={
    ...product,
    priceMad:lead?.price??0,
    compareAtMad:lead?.old_price??0,
    maxOrderQty:10,
    sizes:[...new Set(available.map(row=>row.size))].sort((a,b)=>a-b).map(String),
    colors:product.colors.map(color=>{
      const row=data.products.find(item=>item.slug===colorSlugs[color.key])
      const variants=available.filter(variant=>variant.product===row?.slug)
      return {
        ...color,
        enabled:Boolean(row&&variants.length),
        name:variants[0]?.color??color.name,
        // products.media is the single source of truth for photos once the product exists in the database:
        // design.json defaults are only used when the store runs without Supabase (seed/demo mode).
        images:productImages(row?.media,color.images,Boolean(db),color.name,row?.gallery),
        description:row?.description,
        stockBySize:Object.fromEntries(variants.map(variant=>[variant.size,data.configured?variant.stock:0])),
        variants:Object.fromEntries(variants.map(variant=>[variant.size,{sku:variant.sku,price:variant.price,compareAt:variant.old_price??0}])),
      }
    }),
  }
  const reviews:ReviewItem[]=(published?.data??[]).flatMap(row=>{
    const colorKey=studioColor(row.product)
    return colorKey?[{id:row.id,colorKey,authorName:String(row.author_name??'').trim(),rating:row.rating,comment:row.body,approved:true,createdAt:row.created_at,photoUrl:row.photo_path?'/api/review-photo/'+row.id:undefined,reply:typeof row.reply==='string'&&row.reply.trim()?row.reply.trim():undefined}]:[]
  })
  return {
    product:productConfig,
    design,
    slides,
    video:{...designData.video,...(configuredHome?{videoUrl:configuredHome.video,enabled:Boolean(configuredHome.video)}:{})} as VideoSettings,
    delivery:{
      defaultFeeMad:0,
      freeThresholdMad:0,
      cities:delivery.cities.map(city=>({...city,feeMad:nationwide?.fee??0,freeDelivery:!nationwide?.fee,estimatedDays:nationwide?.estimate?.[locale]??''})),
    },
    contact:{...(designData.contact as ContactInfo),...data.contact,
      ...(configuredHome?{announcements:[configuredHome.announcement,...(configuredHome.announcements??[])]}:{})},
    seo:designData.seo as SeoSettings,
    reviews,
    sales,
    configured:data.configured,
    categories:designData.categories as CategoryItem[],
    offer,

  }
}
export type StudioStorefront=Awaited<ReturnType<typeof loadStudioStorefront>>

export async function loadStudioCustomer():Promise<CustomerPublicProfile|null>{
  const client=await session()
  if(!client)return null
  const {data:{user}}=await client.auth.getUser()
  if(!user)return null
  const [profile,addresses,wishlist]=await Promise.all([
    client.from('customer_profiles').select('name,phone').eq('user_id',user.id).maybeSingle(),
    // Default address first (autofills checkout); falls back while the 20261211200000 columns are not applied.
    client.from('customer_addresses').select('id,city,address,label,phone,is_default').eq('user_id',user.id).order('is_default',{ascending:false}).limit(50)
      .then(result=>result.error?client.from('customer_addresses').select('id,city,address').eq('user_id',user.id).limit(50):result),
    client.from('customer_wishlist').select('product').eq('user_id',user.id).limit(100),
  ])
  return {
    id:user.id,email:user.email??'',createdAt:user.created_at,
    fullName:profile.data?.name??'',phone:profile.data?.phone??'',
    addresses:((addresses.data??[]) as {id:string;city:string;address:string;label?:string|null;phone?:string|null}[]).map(address=>({id:address.id,label:address.label||address.city,cityId:address.city,address:address.address,phone:address.phone||profile.data?.phone||''})),
    wishlist:(wishlist.data??[]).flatMap(row=>{const color=studioColor(row.product);return color?[color]:[]}),
  }
}
