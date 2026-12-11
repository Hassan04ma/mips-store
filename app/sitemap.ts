import type {MetadataRoute} from 'next'
import {locales} from '@/lib/content'
import {pages} from '@/lib/experience'
import {storefront} from '@/lib/db'
export const dynamic='force-dynamic'
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const base=process.env.NEXT_PUBLIC_SITE_URL
  if(!base)return []
  const {products}=await storefront()
  // Only pages that answer 200: shop / offers / categories now redirect to the home catalogue.
  const paths=['','/size-guide',...pages.filter(p=>p.slug!=='size-guide').map(p=>'/pages/'+p.slug),...products.filter(p=>p.active).map(p=>'/product/'+p.slug)]
  return locales.flatMap(lang=>paths.map(path=>({url:new URL('/'+lang+path,base).href,changeFrequency:path.startsWith('/product/')?'weekly' as const:'monthly' as const,
    priority:path===''?1:path.startsWith('/product/')?0.9:0.4,alternates:{languages:{...Object.fromEntries(locales.map(l=>[l,new URL('/'+l+path,base).href])),'x-default':new URL('/fr'+path,base).href}}})))
}
