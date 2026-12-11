import type {MetadataRoute} from 'next'
import {headers} from 'next/headers'
export default async function robots():Promise<MetadataRoute.Robots>{
  const base=process.env.NEXT_PUBLIC_SITE_URL
  const host=(await headers()).get('host')??''
  // Preview deployments are never indexed, even once indexing is enabled for mipsstore.com.
  if(process.env.STORE_INDEXING!=='1'||!base||/\.workers\.dev(:\d+)?$/.test(host))return {rules:{userAgent:'*',disallow:'/'}}
  return {
    rules:{userAgent:'*',allow:'/',disallow:['/api/','/auth/','/studio/','/*/admin','/*/account','/*/wishlist','/*/cart','/*/checkout','/*/thank-you','/*/tracking']},
    sitemap:new URL('/sitemap.xml',base).href,
  }
}
