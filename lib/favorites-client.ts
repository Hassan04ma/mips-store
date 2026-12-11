/**
 * One favourites list for the whole store, keyed by stable product slugs (noir, marron, gris, olive, beige).
 * Migrates the two older browser lists once (colour keys of the AI Studio store and the legacy slugs list).
 */
export const favoritesKey='mips_favorites_v2'
export const favoritesEvent='mips:favorites'
const legacyStudioKey='mips_wishlist_v1'
const legacyDeviceKey='mips-device-wishlist'
const colourToSlug:Record<string,string>={black:'noir',brown:'marron',grey:'gris',gray:'gris',olive:'olive',beige:'beige'}
const slugPattern=/^[a-z0-9-]{1,80}$/

const parse=(raw:string|null):unknown[]=>{try{const value=JSON.parse(raw??'[]');return Array.isArray(value)?value:[]}catch{return []}}
const clean=(values:unknown[])=>[...new Set(values.filter((value):value is string=>typeof value==='string').map(value=>colourToSlug[value]??value).filter(value=>slugPattern.test(value)))]

/** Pure merge used by the migration and by the login sync (tested). */
export function mergeFavorites(...lists:unknown[][]){return clean(lists.flat())}

export function readFavorites():string[]{
  if(typeof window==='undefined')return []
  try{
    const current=parse(localStorage.getItem(favoritesKey))
    const studio=parse(localStorage.getItem(legacyStudioKey)),device=parse(localStorage.getItem(legacyDeviceKey))
    if(studio.length||device.length||localStorage.getItem(legacyStudioKey)!==null||localStorage.getItem(legacyDeviceKey)!==null){
      const merged=mergeFavorites(current,studio,device)
      localStorage.setItem(favoritesKey,JSON.stringify(merged))
      localStorage.removeItem(legacyStudioKey);localStorage.removeItem(legacyDeviceKey)
      return merged
    }
    return clean(current)
  }catch{return []}
}

export function writeFavorites(slugs:string[]){
  try{localStorage.setItem(favoritesKey,JSON.stringify(clean(slugs)));window.dispatchEvent(new Event(favoritesEvent))}catch{}
}

export function subscribeFavorites(refresh:()=>void){
  const onStorage=(event:StorageEvent)=>{if(!event.key||event.key===favoritesKey)refresh()}
  window.addEventListener(favoritesEvent,refresh);window.addEventListener('storage',onStorage)
  return ()=>{window.removeEventListener(favoritesEvent,refresh);window.removeEventListener('storage',onStorage)}
}
