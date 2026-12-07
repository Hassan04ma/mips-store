'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {isVideo,money,words,type Lang,type Slide,type Variant,type Shipping,type Contact} from '@/lib/content'

type Line={sku:string;qty:number}
const cartKey='mips-next-cart'
function loadCart():Line[]{
  try{
    const value=JSON.parse(localStorage.getItem(cartKey)??'null')
    if(Array.isArray(value))return value.filter(v=>typeof v?.sku==='string'&&Number.isInteger(v.qty)&&v.qty>0&&v.qty<=10)
    const previous=JSON.parse(localStorage.getItem('mips-basket-v2')??'[]')
    if(!Array.isArray(previous))return []
    return previous.filter(v=>v&&['beige','olive','marron','gris','noir'].includes(v.id)&&[40,41,42,43,44].includes(v.size)&&Number.isInteger(v.qty)&&v.qty>0&&v.qty<=10).map(v=>({sku:'MIPS-'+v.id.toUpperCase()+'-'+v.size,qty:v.qty}))
  }catch{return []}
}
function store(lines:Line[]){localStorage.setItem(cartKey,JSON.stringify(lines));window.dispatchEvent(new Event('mips-cart'))}
export function CartLink({lang}:{lang:Lang}){
  const [count,set]=useState(0)
  useEffect(()=>{const update=()=>set(loadCart().reduce((sum,l)=>sum+l.qty,0));update();window.addEventListener('mips-cart',update);return()=>window.removeEventListener('mips-cart',update)},[])
  return <Link href={'/'+lang+'/cart'}>{words.cart[lang]} ({count})</Link>
}
export function Hero({lang,slides}:{lang:Lang;slides:Slide[]}){
  const [index,set]=useState(0), active=slides[index%slides.length]
  return <section className="hero" aria-label={words.shop[lang]}>
    <div className="hero-copy"><p className="eyebrow">MIPS STORE · SIGNATURE</p><h1>{active.title[lang]}</h1><p>{active.text[lang]}</p>
    <Link className="button light" href={'/'+lang+'/shop'}>{words.discover[lang]}</Link>
    <div className="slide-buttons">{slides.map((s,i)=><button type="button" key={i} aria-label={s.title[lang]} aria-pressed={i===index} onClick={()=>set(i)}>{i+1}</button>)}</div></div>
    <img key={active.image} src={active.image} alt={active.title[lang]} srcSet={active.image==='/assets/hero.jpg'?'/assets/hero-mobile.webp 620w, /assets/hero-desktop.webp 1240w':undefined} sizes="(max-width: 650px) 100vw, 62vw" fetchPriority={index===0?'high':'auto'} width="960" height="640"/>
  </section>
}
export function Gallery({media,title}:{media:string[];title:string}){
  const [index,set]=useState(0)
  const item=media[index]??media[0]??'/assets/logo.webp'
  return <div className="gallery">
    {isVideo(item)?<video controls src={item} playsInline preload="metadata"/>:<img src={item} width="800" height="800" alt={title}/>}
    <div className="thumbs">{media.map((src,i)=><button key={i} aria-label={title+' '+(i+1)} aria-pressed={index===i} onClick={()=>set(i)}>{isVideo(src)?'▶':<img src={src} alt="" width="100" height="100"/>}</button>)}</div>
  </div>
}
export function AddProduct({lang,variants}:{lang:Lang;variants:Variant[]}){
  const [sku,set]=useState(variants.find(v=>v.stock>0)?.sku??''),[qty,setQty]=useState(1),[added,setAdded]=useState(false)
  const variant=variants.find(v=>v.sku===sku)
  const displayPrice=variant??variants[0]
  const max=Math.min(variant?.stock??0,10)
  function add(direct:boolean){
    if(!variant||max===0)return
    const lines=loadCart(), old=lines.find(l=>l.sku===sku)
    if(direct){sessionStorage.setItem('mips-direct',JSON.stringify([{sku,qty}]));window.location.assign('/'+lang+'/checkout?direct=1');return}
    if(old)old.qty=Math.min(max,old.qty+qty)
    else lines.push({sku,qty})
    store(lines)
    setAdded(true)
  }
  return <div className="stack">
    {displayPrice&&<p className="price">{money(displayPrice.price,lang)} {displayPrice.old_price&&<del>{money(displayPrice.old_price,lang)}</del>}</p>}
    <label>{words.size[lang]}<select value={sku} onChange={e=>{set(e.target.value);setQty(1);setAdded(false)}}>
      {!sku&&<option value="">{words.unavailable[lang]}</option>}
      {variants.toSorted((a,b)=>a.size-b.size).map(v=><option key={v.sku} value={v.sku} disabled={!v.stock}>{v.size}{!v.stock?' · '+words.unavailable[lang]:''}</option>)}
    </select></label>
    <label>{words.qty[lang]}<input type="number" min="1" max={max||1} value={qty} onChange={e=>setQty(Math.max(1,Math.min(max,Math.floor(Number(e.target.value)||1))))}/></label>
    <button className="button" disabled={!max} onClick={()=>add(false)}>{words.add[lang]}</button>
    <button className="button secondary" disabled={!max} onClick={()=>add(true)}>{words.buy[lang]}</button>
    {added&&<Link href={'/'+lang+'/cart'}>{words.cart[lang]}</Link>}
  </div>
}
async function commerce(body:unknown){
  const r=await fetch('/api/commerce',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const result=await r.json()
  if(!r.ok)throw new Error(result.error)
  return result
}
export function Basket({lang,variants,shipping,checkout,direct,contact}:{lang:Lang;variants:Variant[];shipping:Shipping[];checkout:boolean;direct:boolean;contact:Contact}){
  const [lines,set]=useState<Line[]>([]),[city,setCity]=useState(''),[code,setCode]=useState(''),[quote,setQuote]=useState<{total:number;code:string}|null>(null)
  const [pending,setPending]=useState<{signature:string;id:string}|null>(null),[message,setMessage]=useState(''),[receipt,setReceipt]=useState<{id:string;total:number}|null>(null),[busy,setBusy]=useState(false)
  useEffect(()=>{
    if(direct){
      try{set(JSON.parse(sessionStorage.getItem('mips-direct')??'[]'))}catch{set([])}
    }else set(loadCart())
  },[direct])
  const rows=lines.map(line=>({line,v:variants.find(v=>v.sku===line.sku)}))
  const total=rows.reduce((sum,r)=>sum+(r.v?.price??0)*r.line.qty,0)
  const zone=shipping.find(z=>z.code===city), fee=zone&&!(zone.free_from!==null&&total>=zone.free_from)?zone.fee:0
  const invalid=rows.some(({line,v})=>!v||v.stock<line.qty)
  const estimate=quote&&quote.code===code?quote.total:total+fee
  async function submit(form:HTMLFormElement){
    const fields=Object.fromEntries(new FormData(form))
    setMessage('')
    setBusy(true)
    try{
      if(code&&quote?.code!==code){
        const result=await commerce({action:'quote',items:lines,city,coupon:code})
        setQuote({total:result.total,code})
        return
      }
      const order={...fields,action:'order',items:lines,city,coupon:code,expected:estimate}
      const signature=JSON.stringify(order)
      const id=pending?.signature===signature?pending.id:crypto.randomUUID()
      setPending({signature,id})
      const result=await commerce({...order,id})
      if(direct)sessionStorage.removeItem('mips-direct');else store([])
      set([]);setReceipt(result)
    }catch{setMessage(words.error[lang])}finally{setBusy(false)}
  }
  if(receipt)return <section className="panel stack"><h2>{words.sent[lang]}</h2><p>{words.ref[lang]} <bdi>{receipt.id}</bdi></p><p>{money(receipt.total,lang)}</p><a className="button" href={'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent('MIPS STORE · '+receipt.id)}>WhatsApp</a><Link href={'/'+lang+'/tracking'}>{words.track[lang]}</Link></section>
  return <div className="stack">
    {!lines.length&&<p>{words.empty[lang]}</p>}
    {rows.map(({line,v})=><div className="basket-row" key={line.sku}><span>{v?.color[lang]} · {v?.size??line.sku} × {line.qty}{(!v||v.stock<line.qty)&&' · '+words.unavailable[lang]}</span>
      {v&&<strong>{money(v.price*line.qty,lang)}</strong>}
      {!checkout&&<button type="button" onClick={()=>{const next=lines.filter(l=>l.sku!==line.sku);set(next);store(next)}}>{words.remove[lang]}</button>}</div>)}
    {!!lines.length&&<strong>{words.total[lang]} · {money(estimate,lang)}</strong>}
    {!checkout&&!!lines.length&&!invalid&&<Link className="button" href={'/'+lang+'/checkout'}>{words.checkout[lang]}</Link>}
    {checkout&&(!shipping.length||invalid)&&<p>{words.unavailableCheckout[lang]}</p>}
    {checkout&&!!shipping.length&&!!lines.length&&!invalid&&<form className="panel stack" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
      <label>{words.name[lang]}<input name="customer" autoComplete="name" minLength={2} maxLength={120} required/></label>
      <label>{words.phone[lang]}<input name="phone" type="tel" autoComplete="tel" maxLength={25} required/></label>
      <label>{words.city[lang]}<select value={city} onChange={e=>{setCity(e.target.value);setQuote(null)}} required><option value="">{words.city[lang]}</option>{shipping.map(s=><option value={s.code} key={s.code}>{s.city[lang]}</option>)}</select></label>
      <label>{words.address[lang]}<input name="address" autoComplete="street-address" minLength={5} maxLength={240} required/></label>
      <label>{words.notes[lang]}<textarea name="notes" maxLength={400}/></label>
      <label>{words.coupon[lang]}<input value={code} onChange={e=>{setCode(e.target.value.toUpperCase());setQuote(null)}} maxLength={32}/></label>
      <p>{words.delivery[lang]} · {money(fee,lang)}<br/>{words.cod[lang]}</p>
      <button className="button" disabled={busy}>{code&&quote?.code!==code?words.total[lang]:words.checkout[lang]}</button>
      <p role="status">{message}</p>
    </form>}
  </div>
}
export function Tracking({lang}:{lang:Lang}){
  const [status,set]=useState('')
  return <form className="panel stack" onSubmit={async e=>{
    e.preventDefault()
    const id=String(new FormData(e.currentTarget).get('id')).trim()
    try{const v=await commerce({action:'track',id});const key=v.status as keyof typeof words;set(words[key]?.[lang]??words.error[lang])}catch{set(words.error[lang])}
  }}>
    <label>{words.ref[lang]}<input name="id" maxLength={36} required/></label>
    <button className="button">{words.track[lang]}</button><p role="status">{status}</p>
  </form>
}
