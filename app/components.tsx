'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {labels} from '@/lib/experience'
import {isVideo,money,words,type Lang,type Slide,type Variant,type Shipping} from '@/lib/content'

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
  return <Link className="icon-link cart-link" href={'/'+lang+'/cart'} aria-label={words.cart[lang]+' ('+count+')'}><Icon name="bag"/><span>{count}</span></Link>
}
export function Hero({lang,slides}:{lang:Lang;slides:Slide[]}){
  const [index,set]=useState(0),[paused,pause]=useState(false),[hovered,hover]=useState(false)
  useRotation(slides.length,paused||hovered,set,5000)
  const current=index%slides.length
  const active=slides[current]
  if(!active)return null
  return <section className="hero" aria-label={words.shop[lang]} onMouseEnter={()=>hover(true)} onMouseLeave={()=>hover(false)}
    onFocusCapture={()=>hover(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))hover(false)}}>
    <div className="hero-copy">
      <div key={current} className="hero-message">
        <p className="eyebrow">MIPS STORE · SIGNATURE</p>
        <h1>{active.title[lang]}</h1><p>{active.text[lang]}</p>
        <Link className="button light" href={'/'+lang+(active.href??'/shop')}>{active.cta?.[lang]||words.discover[lang]}</Link>
      </div>
      {slides.length>1&&<div className="slide-buttons">
        {slides.map((slide,i)=><button className="slide-indicator" type="button" key={i} aria-label={slide.title[lang]} aria-pressed={i===current} onClick={()=>{set(i);pause(true)}}/>)}
        <button type="button" className="slide-pause" onClick={()=>pause(!paused)} aria-label={labels[paused?'play':'pause'][lang]}>{paused?'▶':'Ⅱ'}</button>
      </div>}
    </div>
    <div className="hero-media">
      {slides.map((slide,i)=><picture key={i} className={i===current?'hero-image active':'hero-image'} aria-hidden={i!==current} data-mobile-position={slide.mobilePosition??'bottom'}>
        {slide.mobileImage&&<source media="(max-width: 650px)" srcSet={slide.mobileImage}/>}
        <img src={slide.image} alt={slide.title[lang]} fetchPriority={i===0?'high':'auto'} width="960" height="640"/>
      </picture>)}
    </div>
  </section>
}

export function Gallery({media,title,lang}:{media:string[];title:string;lang:Lang}){
  const zoom=useRef<HTMLDialogElement>(null)
  const [index,set]=useState(0)
  const item=media[index]??media[0]??'/assets/logo.webp'
  return <div className="gallery">
    {isVideo(item)?<video controls src={item} playsInline preload="metadata"/>:<button type="button" className="zoom-photo" aria-label={labels.zoom[lang]} onClick={()=>zoom.current?.showModal()}><img src={item} width="800" height="800" alt={title}/></button>}
    <dialog ref={zoom} className="photo-dialog"><button className="button secondary" onClick={()=>zoom.current?.close()}>{labels.close[lang]}</button>{!isVideo(item)&&<img src={item} alt={title}/>}</dialog>
    <div className="thumbs">{media.map((src,i)=><button key={i} aria-label={title+' '+(i+1)} aria-pressed={index===i} onClick={()=>set(i)}>{isVideo(src)?'▶':<img src={src} alt="" width="100" height="100"/>}</button>)}</div>
  </div>
}
export function AddProduct({lang,variants,maxQuantity=10}:{lang:Lang;variants:Variant[];maxQuantity?:number}){
  const [sku,set]=useState(variants.find(v=>v.stock>0)?.sku??''),[qty,setQty]=useState(1),[added,setAdded]=useState(false)
  const variant=variants.find(v=>v.sku===sku)
  const displayPrice=variant??variants[0]
  const max=Math.min(variant?.stock??0,maxQuantity,10)
  function add(direct:boolean){
    if(!variant||max===0)return
    const lines=loadCart(), old=lines.find(l=>l.sku===sku)
    if(direct){sessionStorage.setItem('mips-direct',JSON.stringify([{sku,qty}]));window.location.assign('/'+lang+'/checkout?direct=1');return}
    if(old)old.qty=Math.min(max,old.qty+qty)
    else lines.push({sku,qty})
    store(lines)
    setAdded(true)
  }
  return <div className="stack product-buy-box">
    {displayPrice&&<p className="price">{money(displayPrice.price,lang)} {displayPrice.old_price&&<del>{money(displayPrice.old_price,lang)}</del>}</p>}
    <fieldset className="size-picker">
      <legend>{words.size[lang]}</legend>
      <div className="size-options">
        {variants.toSorted((a,b)=>a.size-b.size).map(v=><button type="button" key={v.sku}
          className={'size-option'+(v.stock===0?' out-of-stock':'')}
          aria-pressed={sku===v.sku}
          aria-label={String(v.size)+(v.stock===0?' · '+words.unavailable[lang]:'')}
          onClick={()=>{set(v.sku);setQty(1);setAdded(false)}}>{v.size}</button>)}
      </div>
      {variant?.stock===0&&<p className="size-alert" role="status">{words.size[lang]} {variant.size} · {words.unavailable[lang]}</p>}
      {!variants.some(v=>v.stock>0)&&<p className="size-alert" role="status">{words.unavailable[lang]}</p>}
    </fieldset>
    <div className="quantity-stepper" role="group" aria-label={words.qty[lang]}>
      <span>{words.qty[lang]}</span>
      <button type="button" aria-label={words.decrease[lang]} disabled={qty<=1||!max} onClick={()=>setQty(q=>Math.max(1,q-1))}>−</button>
      <output aria-live="polite">{qty}</output>
      <button type="button" aria-label={words.increase[lang]} disabled={qty>=max} onClick={()=>setQty(q=>Math.min(max,q+1))}>+</button>
    </div>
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
export function Basket({lang,variants,products,shipping,checkout,direct,maxQuantity=10,savedAddresses=[]}:{lang:Lang;variants:Variant[];products:import('@/lib/content').Product[];shipping:Shipping[];checkout:boolean;direct:boolean;maxQuantity?:number;savedAddresses?:{id:string;city:string;address:string}[]}){
  const [lines,set]=useState<Line[]>([]),[city,setCity]=useState(''),[code,setCode]=useState(''),[quote,setQuote]=useState<{total:number;code:string}|null>(null)
  const [pending,setPending]=useState<{signature:string;id:string}|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{
    if(direct){
      try{set(JSON.parse(sessionStorage.getItem('mips-direct')??'[]'))}catch{set([])}
    }else set(loadCart())
  },[direct])
  const [address,setAddress]=useState('')
  const rows=lines.map(line=>{const v=variants.find(v=>v.sku===line.sku);return {line,v,product:products.find(p=>p.slug===v?.product)}})
  const total=rows.reduce((sum,r)=>sum+(r.v?.price??0)*r.line.qty,0)
  const zone=shipping.find(z=>z.code===city), fee=zone&&!(zone.free_from!==null&&total>=zone.free_from)?zone.fee:0
  const invalid=rows.some(({line,v})=>!v||v.stock<line.qty||line.qty>maxQuantity)
  const estimate=quote&&quote.code===code?quote.total:total+fee
  function changeQuantity(sku:string,quantity:number){
    const variant=variants.find(v=>v.sku===sku)
    if(!variant)return
    const next=lines.map(line=>line.sku===sku?{...line,qty:Math.max(1,Math.min(quantity,variant.stock,maxQuantity,10))}:line)
    set(next);setQuote(null)
    if(direct)sessionStorage.setItem('mips-direct',JSON.stringify(next));else store(next)
  }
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
      let saved:{signature:string;id:string}|null=null
      try{saved=JSON.parse(sessionStorage.getItem('mips-pending-order')??'null')}catch{}
      const id=pending?.signature===signature?pending.id:saved?.signature===signature?saved.id:crypto.randomUUID()
      setPending({signature,id})
      sessionStorage.setItem('mips-pending-order',JSON.stringify({signature,id}))
      const result=await commerce({...order,id})
      if(direct)sessionStorage.removeItem('mips-direct');else store([])
      sessionStorage.removeItem('mips-pending-order')
      window.location.assign('/'+lang+'/thank-you?ref='+encodeURIComponent(result.id))
    }catch{setMessage(words.error[lang])}finally{setBusy(false)}
  }
  return <div className="stack">
    {!lines.length&&<p>{words.empty[lang]}</p>}
    {rows.map(({line,v,product})=><div className="basket-row" key={line.sku}>
      {product&&<img className="basket-thumb" src={product.media.find(src=>!isVideo(src))??'/assets/logo.webp'} alt={product.title[lang]} width="88" height="88"/>}
      <div className="basket-item-detail"><span>{product?.title[lang]??v?.color[lang]} · {v?.color[lang]} · {v?.size??line.sku}</span>
        {v&&<strong>{money(v.price*line.qty,lang)}</strong>}
        <div className="quantity-stepper">
          <button type="button" aria-label={words.decrease[lang]} disabled={line.qty<=1} onClick={()=>changeQuantity(line.sku,line.qty-1)}>−</button>
          <output aria-live="polite">{line.qty}</output>
          <button type="button" aria-label={words.increase[lang]} disabled={!v||line.qty>=Math.min(v.stock,maxQuantity,10)} onClick={()=>changeQuantity(line.sku,line.qty+1)}>+</button>
          <span>{words.qty[lang]}</span>
        </div>
        {(!v||v.stock<line.qty||line.qty>maxQuantity)&&<p className="size-alert">{words.unavailable[lang]}</p>}
        {!checkout&&<button type="button" className="remove-line" onClick={()=>{const next=lines.filter(l=>l.sku!==line.sku);set(next);store(next)}}>{words.remove[lang]}</button>}
      </div>
    </div>)}
    {!!lines.length&&<strong>{words.total[lang]} · {money(estimate,lang)}</strong>}
    {!checkout&&!!lines.length&&!invalid&&<Link className="button" href={'/'+lang+'/checkout'}>{words.checkout[lang]}</Link>}
    {checkout&&(!shipping.length||invalid)&&<p>{words.unavailableCheckout[lang]}</p>}
    {checkout&&!!shipping.length&&!!lines.length&&!invalid&&<form className="panel stack" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
      <label>{words.name[lang]}<input name="customer" autoComplete="name" minLength={2} maxLength={120} required/></label>
      <label>{words.phone[lang]}<input name="phone" type="tel" autoComplete="tel" maxLength={25} required/></label>
      {zone?.estimate?.[lang]&&<p>{labels.estimate[lang]} · {zone.estimate[lang]}</p>}
      <label>{words.city[lang]}<select value={city} onChange={e=>{setCity(e.target.value);setQuote(null)}} required><option value="">{words.city[lang]}</option>{shipping.map(s=><option value={s.code} key={s.code}>{s.city[lang]}</option>)}</select></label>
      {savedAddresses.length>0&&<label>{labels.addresses[lang]}<select defaultValue="" onChange={e=>{const a=savedAddresses.find(x=>x.id===e.target.value);if(a){setAddress(a.address);const z=shipping.find(x=>x.code===a.city||x.city[lang].toLowerCase()===a.city.toLowerCase());if(z){setCity(z.code);setQuote(null)}}}}><option value="">{labels.addresses[lang]}</option>{savedAddresses.map(a=><option value={a.id} key={a.id}>{a.address} · {a.city}</option>)}</select></label>}
      <label>{words.address[lang]}<input name="address" value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" minLength={5} maxLength={240} required/></label>
      <label>{words.notes[lang]}<textarea name="notes" maxLength={400}/></label>
      <label>{words.coupon[lang]}<input value={code} onChange={e=>{setCode(e.target.value.toUpperCase());setQuote(null)}} maxLength={32}/></label>
      <p>{words.delivery[lang]} · {zone?money(fee,lang):words.chooseCity[lang]}<br/>{words.cod[lang]}</p>
      <button className="button" disabled={busy}>{code&&quote?.code!==code?words.total[lang]:words.checkout[lang]}</button>
      <p role="status">{message}</p>
    </form>}
  </div>
}
export function Tracking({lang,initialId=''}:{lang:Lang;initialId?:string}){
  const [status,set]=useState('')
  return <form className="panel stack" onSubmit={async e=>{
    e.preventDefault()
    const id=String(new FormData(e.currentTarget).get('id')).trim()
    try{const v=await commerce({action:'track',id});const key=v.status as keyof typeof words;set(words[key]?.[lang]??words.error[lang])}catch{set(words.error[lang])}
  }}>
    <label>{words.ref[lang]}<input name="id" maxLength={36} defaultValue={initialId} required/></label>
    <button className="button">{words.track[lang]}</button><p role="status">{status}</p>
  </form>
}

function useRotation(length:number,paused:boolean,advance:React.Dispatch<React.SetStateAction<number>>,interval:number){
  useEffect(()=>{
    if(length<2||paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const timer=window.setInterval(()=>{if(!document.hidden)advance(i=>(i+1)%length)},interval)
    return ()=>window.clearInterval(timer)
  },[length,paused,advance,interval])
}
export function Announcement({messages}:{messages:string[]}){
  const [index,set]=useState(0),[paused,pause]=useState(false)
  useRotation(messages.length,paused,set,5200)
  return <div className="announcement" onMouseEnter={()=>pause(true)} onMouseLeave={()=>pause(false)}>{messages[index%messages.length]}</div>
}
export function Icon({name}:{name:'search'|'account'|'heart'|'bag'|'chat'|'truck'|'instagram'|'tiktok'}){
  const path={
    search:'M21 21l-5-5m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
    account:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    heart:'M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z',
    bag:'M5 7h14l2 14H3L5 7Zm4 1V6a3 3 0 0 1 6 0v2',
    truck:'M3 5h12v11H3Zm12 4h3l3 3v4h-6M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm12 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    instagram:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm9 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2-5h.01',
    tiktok:'M14 3v12a4 4 0 1 1-4-4m4-8c1 4 3 5 6 5',
    chat:'M20.5 11.5A8.5 8.5 0 0 1 12 20a9 9 0 0 1-3.6-.8L4 20l.8-4.4a8.5 8.5 0 1 1 15.7-4.1ZM8.5 8.5c0 3.5 3.5 7 7 7'
  }
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path[name]}/></svg>
}
