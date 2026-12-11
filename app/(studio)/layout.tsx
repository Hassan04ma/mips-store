import {headers} from 'next/headers'
import type {Metadata} from 'next'
import {isLang} from '@/lib/content'
import {Barlow_Condensed,Cairo,Cormorant_Garamond,Plus_Jakarta_Sans} from 'next/font/google'
import '@/app/studio-ui/studio.css'
import {TrackingSlot} from '@/app/tracking-slot'
import {PreviewBadge} from '@/app/preview-badge'

// Self-hosted at build time (no render-blocking request to Google Fonts, fonts served from the store's own domain).
const jakarta=Plus_Jakarta_Sans({subsets:['latin'],weight:['400','500','600','700'],variable:'--f-jakarta',display:'swap'})
const cairo=Cairo({subsets:['arabic','latin'],weight:['400','600','700'],variable:'--f-cairo',display:'swap'})
const barlow=Barlow_Condensed({subsets:['latin'],weight:['700','800'],variable:'--f-barlow',display:'swap'})
const cormorant=Cormorant_Garamond({subsets:['latin'],weight:['600'],variable:'--f-cormorant',display:'swap',preload:false})

export const metadata:Metadata={
  title:{default:'MIPS STORE',template:'%s | MIPS STORE'},
  ...(process.env.NEXT_PUBLIC_SITE_URL?{metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL)}:{}),
  robots:{index:process.env.STORE_INDEXING==='1',follow:process.env.STORE_INDEXING==='1'},
  icons:{icon:'/assets/logo-emblem-transparent.png'},
}

export default async function Layout({children}:{children:React.ReactNode}){
  const locale=(await headers()).get('x-mips-locale')??'fr'
  const lang=isLang(locale)?locale:'fr'
  return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'} className={[jakarta.variable,cairo.variable,barlow.variable,cormorant.variable].join(' ')}>
    <body>{children}<TrackingSlot/><PreviewBadge/></body>
  </html>
}
