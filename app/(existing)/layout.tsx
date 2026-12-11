import type {Metadata} from 'next'
import {headers} from 'next/headers'
import {isLang} from '@/lib/content'
import '../style.css'
import {TrackingSlot} from '@/app/tracking-slot'
import {PreviewBadge} from '@/app/preview-badge'
export const metadata:Metadata={title:{default:'MIPS STORE',template:'%s | MIPS STORE'},description:'Collection Signature MIPS STORE. Paiement à la livraison au Maroc.',
  ...(process.env.NEXT_PUBLIC_SITE_URL?{metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL)}:{}),
  robots:{index:process.env.STORE_INDEXING==='1',follow:process.env.STORE_INDEXING==='1'},icons:{icon:'/assets/mips-logo-transparent.png'}}
export default async function Layout({children}:{children:React.ReactNode}){
  const code=(await headers()).get('x-mips-locale')??'fr'
  const lang=isLang(code)?code:'fr'
  return <html lang={lang} dir={lang==='ar'?'rtl':'ltr'}><body>{children}<TrackingSlot/><PreviewBadge/></body></html>
}
