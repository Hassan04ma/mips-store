import type {MetadataRoute} from 'next'
export default function robots():MetadataRoute.Robots{
  const base=process.env.NEXT_PUBLIC_SITE_URL
  if(process.env.STORE_INDEXING!=='1'||!base)return {rules:{userAgent:'*',disallow:'/'}}
  return {
    rules:{userAgent:'*',allow:'/',disallow:['/api/','/auth/','/*/admin','/*/account','/*/cart','/*/checkout','/*/thank-you']},
    sitemap:new URL('/sitemap.xml',base).href,
  }
}
