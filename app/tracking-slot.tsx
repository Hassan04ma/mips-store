import {headers} from 'next/headers'
import {isLang} from '@/lib/content'
import {publicTracking} from '@/lib/tracking'
import {isProductionHost} from '@/lib/hosts'
import {Tracker} from './tracking'

/** Storefront-only tracking loader. Admin pages never load marketing pixels. */
export async function TrackingSlot(){
  const request=await headers()
  if(request.get('x-mips-section')==='admin')return null
  // Pixels only fire on the official domain: previews and tests never reach Meta/TikTok/Google.
  if(process.env.STORE_EDGE==='cloudflare'&&!isProductionHost(request.get('x-forwarded-host')??request.get('host')))return null
  const config=await publicTracking()
  if(!config)return null
  const code=request.get('x-mips-locale')??'fr'
  return <Tracker config={config} lang={isLang(code)?code:'fr'}/>
}
