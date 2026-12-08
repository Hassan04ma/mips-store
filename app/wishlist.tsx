'use client'
import {useEffect,useState,useSyncExternalStore} from 'react'
import Link from 'next/link'
import {writeWishlist} from './customer-actions'
import {labels} from '@/lib/experience'
import {isVideo,words,type Lang,type Product} from '@/lib/content'

const key='mips-device-wishlist'
function load():string[]{
  try{const value=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(value)?value.filter(v=>typeof v==='string'):[]}catch{return []}
}
function subscribe(refresh:()=>void){
  window.addEventListener(key,refresh)
  window.addEventListener('storage',refresh)
  return ()=>{window.removeEventListener(key,refresh);window.removeEventListener('storage',refresh)}
}
function save(items:string[]){localStorage.setItem(key,JSON.stringify(items));window.dispatchEvent(new Event(key))}
export function WishButton({product,lang,saved}:{product:string;lang:Lang;saved?:boolean}){
  const [serverSelected,set]=useState(Boolean(saved)),[busy,setBusy]=useState(false),[error,setError]=useState(false)
  const localSelected=useSyncExternalStore(subscribe,()=>load().includes(product),()=>false)
  const selected=saved===undefined?localSelected:serverSelected
  return <><button className="wish-button" type="button" aria-label={labels.wishlist[lang]} aria-pressed={selected} disabled={busy} onClick={async()=>{
    const next=!selected
    setBusy(true);setError(false)
    try{
      if(saved!==undefined){if(await writeWishlist(product,next)!==true){setError(true);return}}
      else {const list=load().filter(v=>v!==product);save(next?[...list,product]:list)}
      if(saved!==undefined)set(next)
    }catch{setError(true)}finally{setBusy(false)}
  }}>{selected?'♥':'♡'}</button>{error&&<small role="alert">{words.error[lang]}</small>}</>
}
export function LocalWishlist({products,lang}:{products:Product[];lang:Lang}){
  const [items,set]=useState<string[]>([])
  useEffect(()=>{const sync=()=>set(load());sync();window.addEventListener(key,sync);return()=>window.removeEventListener(key,sync)},[])
  const results=products.filter(p=>items.includes(p.slug))
  return <div className="stack">{!results.length&&<p>{words.empty[lang]}</p>}
    <div className="product-grid">{results.map(p=><article className="product-card" key={p.slug}>
      <Link href={'/'+lang+'/product/'+p.slug}><img src={p.media.find(m=>!isVideo(m))??'/assets/logo.webp'} alt={p.title[lang]} loading="lazy"/><h3>{p.title[lang]}</h3></Link>
      <button type="button" className="button secondary" onClick={()=>save(items.filter(v=>v!==p.slug))}>{words.remove[lang]}</button>
    </article>)}</div>
  </div>
}
