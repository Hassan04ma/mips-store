import type {MetadataRoute} from 'next'
import {locales} from '@/lib/content'
import {pages} from '@/lib/experience'
import {storefront} from '@/lib/db'
export const dynamic='force-dynamic'
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const base=process.env.NEXT_PUBLIC_SITE_URL
  if(!base)return []
  const {products,categories}=await storefront()
  return locales.flatMap(lang=>['','/shop','/offers','/categories',...pages.map(p=>'/pages/'+p.slug),...products.map(p=>'/product/'+p.slug),...categories.map(c=>'/categories/'+c.slug)].map(path=>({url:new URL('/'+lang+path,base).href,alternates:{languages:Object.fromEntries(locales.map(l=>[l,new URL('/'+l+path,base).href]))}})))
}
