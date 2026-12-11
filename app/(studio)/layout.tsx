import {headers} from 'next/headers'
import type {Metadata} from 'next'
import {isLang} from '@/lib/content'
import '@/app/studio-ui/studio.css'
import {TrackingSlot} from '@/app/tracking-slot'
import {PreviewBadge} from '@/app/preview-badge'

export const metadata:Metadata={
  title:{default:'MIPS STORE',template:'%s | MIPS STORE'},
  ...(process.env.NEXT_PUBLIC_SITE_URL?{metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL)}:{}),
  robots:{index:process.env.STORE_INDEXING==='1',follow:process.env.STORE_INDEXING==='1'},
  icons:{icon:'/assets/logo-emblem-transparent.png'},
}

export default async function Layout({children}:{children:React.ReactNode}){
  const locale=(await headers()).get('x-mips-locale')??'fr'
  const lang=isLang(locale)?locale:'fr'
  return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'}>
    <head>
      <link rel="preconnect" href="https://fonts.googleapis.com"/>
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- This is the storefront root layout. */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800&family=Cairo:wght@400;500;600;700;800&family=Cormorant+Garamond:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"/>
    </head>
    <body>{children}<TrackingSlot/><PreviewBadge/></body>
  </html>
}
