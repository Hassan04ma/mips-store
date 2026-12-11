'use client'
import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import {labels} from '@/lib/experience'
import {checkoutCopy,moroccanCities} from '@/lib/checkout'
import {loadCart,storeCart as store,type Line} from '@/lib/browser-cart'
import {commerce,orderId} from '@/lib/commerce-client'
import {track} from '@/lib/tracking-shared'
import {orderLabel,isOrderStatus} from '@/lib/orders'
import {isVideo,money,words,type Lang,type Slide,type Translation,type Variant} from '@/lib/content'

const emptyLines:Line[]=[]
function subscribeCart(refresh:()=>void){
  window.addEventListener('mips-cart',refresh)
  window.addEventListener('storage',refresh)
  return ()=>{window.removeEventListener('mips-cart',refresh);window.removeEventListener('storage',refresh)}
}
function storedLines(direct:boolean){
  try{return direct?sessionStorage.getItem('mips-direct'):localStorage.getItem('mips-next-cart')??localStorage.getItem('mips-basket-v2')}
  catch{return null}
}
export function CartLink({lang,href}:{lang:Lang;href?:string}){
  const [count,set]=useState(0)
  useEffect(()=>{const update=()=>set(loadCart().reduce((sum,l)=>sum+l.qty,0));update();window.addEventListener('mips-cart',update);return()=>window.removeEventListener('mips-cart',update)},[])
  return <Link className="icon-link cart-link" href={href??'/'+lang+'/cart'} aria-label={words.cart[lang]+' ('+count+')'}><Icon name="bag"/><span>{count}</span></Link>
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
      {slides.map((slide,i)=><picture key={i} className={i===current?'hero-image active':'hero-image'} data-mobile-position={slide.mobilePosition??'bottom'}>
        {slide.mobileImage&&<source media="(max-width: 650px)" srcSet={slide.mobileImage}/>}
        <img src={slide.image} alt={i===current?slide.title[lang]:''} fetchPriority={i===0?'high':'auto'} width="960" height="640"/>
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
type SavedAddress={id:string;city:string;address:string}

export function AddProduct({lang,variants,configured,savedAddresses,estimate}:{lang:Lang;variants:Variant[];configured:boolean;savedAddresses:SavedAddress[];estimate?:Translation|null}){
  const [sku,setSku]=useState(variants.find(v=>v.stock>0)?.sku??''),[qty,setQty]=useState(1),[added,setAdded]=useState(false)
  const variant=variants.find(v=>v.sku===sku)
  const displayPrice=variant??variants[0]
  const max=Math.min(variant?.stock??0,10)
  const quantity=(value:number)=>setQty(Math.max(1,Math.min(max,Math.floor(value)||1)))
  useEffect(()=>{
    if(variants.length)track('ViewContent',{value:variants[0].price,items:variants.map(v=>({id:v.sku,quantity:1,price:v.price}))})
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once per product page
  },[])
  function add(){
    if(!max)return
    if(variant)track('AddToCart',{value:variant.price*qty,items:[{id:variant.sku,quantity:qty,price:variant.price}]})
    const lines=loadCart(), old=lines.find(l=>l.sku===sku)
    if(old)old.qty=Math.min(max,old.qty+qty)
    else lines.push({sku,qty})
    store(lines)
    setAdded(true)
  }
  return <div className="stack">
    {displayPrice&&<p className="price">{money(displayPrice.price,lang)} {displayPrice.old_price&&<del>{money(displayPrice.old_price,lang)}</del>}</p>}
    <fieldset className="size-options">
      <legend>{words.size[lang]}</legend>
      <div>{variants.toSorted((a,b)=>a.size-b.size).map(v=><label key={v.sku}>
        <input type="radio" name="product-size" value={v.sku} checked={sku===v.sku} disabled={!v.stock} onChange={()=>{setSku(v.sku);setQty(1);setAdded(false)}}/>
        <span>{v.size}{!v.stock&&<span className="sr-only"> · {words.unavailable[lang]}</span>}</span>
      </label>)}</div>
    </fieldset>
    <div className="quantity-control">
      <button type="button" aria-label={words.qty[lang]+' −'} disabled={qty<=1} onClick={()=>quantity(qty-1)}>−</button>
      <label>{words.qty[lang]}<input type="number" min="1" max={max||1} value={qty} disabled={!max} onChange={e=>quantity(Number(e.target.value))}/></label>
      <button type="button" aria-label={words.qty[lang]+' +'} disabled={qty>=max} onClick={()=>quantity(qty+1)}>+</button>
    </div>
    <button className="button secondary" disabled={!max} onClick={add}>{words.add[lang]}</button>
    {added&&<Link href={'/'+lang+'/cart'}>{words.cart[lang]}</Link>}
    {configured&&variant&&max>0?<CheckoutForm lang={lang} items={[{sku,qty}]} total={variant.price*qty} savedAddresses={savedAddresses} estimate={estimate}/>:<p>{words.unavailableCheckout[lang]}</p>}
  </div>
}

function CheckoutForm({lang,items,total:listTotal,savedAddresses,estimate,afterOrder}:{lang:Lang;items:Line[];total:number;savedAddresses:SavedAddress[];estimate?:Translation|null;afterOrder?:()=>void}){
  // The server prices the basket (pack offers, coupons); the list total is only shown until the quote arrives.
  const itemsKey=JSON.stringify([...items].sort((a,b)=>a.sku.localeCompare(b.sku)))
  const [quoted,setQuoted]=useState<{key:string;total:number}|null>(null)
  const requestQuote=async(key:string)=>{
    const data=await commerce({action:'quote',items:JSON.parse(key)})
    if(typeof data.total!=='number')throw new Error('unavailable')
    return {key,total:data.total as number}
  }
  useEffect(()=>{
    // Debounced: size and quantity changes in a row trigger a single quote.
    let active=true
    const timer=window.setTimeout(()=>{requestQuote(itemsKey).then(value=>{if(active)setQuoted(value)}).catch(()=>{})},400)
    return ()=>{active=false;window.clearTimeout(timer)}
  },[itemsKey])
  const total=quoted?.key===itemsKey?quoted.total:listTotal
  const [city,setCity]=useState(''),[otherCity,setOtherCity]=useState(''),[address,setAddress]=useState('')
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  const submitting=useRef(false),router=useRouter(),started=useRef(false)
  const begin=()=>{
    if(started.current)return
    started.current=true
    const count=items.reduce((sum,item)=>sum+item.qty,0)||1
    track('InitiateCheckout',{value:total,items:items.map(item=>({id:item.sku,quantity:item.qty,price:Math.round(total/count)}))})
  }
  function fillAddress(id:string){
    const saved=savedAddresses.find(item=>item.id===id)
    if(!saved)return
    const normalize=(name:string)=>name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^\p{L}]+/gu,'')
    const known=moroccanCities.find(item=>Object.values(item).some(name=>normalize(name)===normalize(saved.city)))
    setAddress(saved.address)
    setCity(known?.fr??'other')
    setOtherCity(known?'':saved.city)
  }
  async function submit(form:HTMLFormElement){
    if(submitting.current)return
    submitting.current=true
    const fields=Object.fromEntries(new FormData(form))
    // Always submit the server price: refresh the quote if the displayed one is not for this basket.
    let expected=total
    if(quoted?.key!==itemsKey){try{const fresh=await requestQuote(itemsKey);setQuoted(fresh);expected=fresh.total}catch{/* the server re-checks the price */}}
    const order={...fields,action:'order',items:[...items].sort((a,b)=>a.sku.localeCompare(b.sku)),city:city==='other'?otherCity.trim():city,expected}
    setMessage('')
    setBusy(true)
    try{
      const {id,key}=await orderId(order)
      await commerce({...order,id})
      try{sessionStorage.removeItem(key);afterOrder?.()}catch{/* the order is already recorded */}
      router.replace('/'+lang+'/thank-you')
    }catch(error){
      const code=error instanceof Error?error.message:''
      const messages:Record<string,string>={stock_unavailable:checkoutCopy.stock_unavailable[lang],price_changed:checkoutCopy.price_changed[lang],rate_limited:checkoutCopy.rate_limited[lang]}
      setMessage(messages[code]??words.error[lang])
      if(code==='price_changed')requestQuote(itemsKey).then(setQuoted).catch(()=>{})
      submitting.current=false
      setBusy(false)
    }
  }
  return <form className="panel stack checkout-form" onFocus={begin} onSubmit={e=>{e.preventDefault();begin();void submit(e.currentTarget)}}>
    <h2>{words.checkout[lang]}</h2>
    <p>{checkoutCopy.delivery[lang]}<br/>{words.cod[lang]}{estimate?.[lang]&&<><br/>{labels.estimate[lang]} · {estimate[lang]}</>}</p>
    <fieldset disabled={busy} className="stack">
      <label>{words.name[lang]}<input name="customer" autoComplete="name" minLength={2} maxLength={120} required/></label>
      <label>{words.phone[lang]}<input name="phone" type="tel" autoComplete="tel" dir="ltr" maxLength={25} placeholder={checkoutCopy.phoneHint[lang]} required/></label>
      {savedAddresses.length>0&&<label>{labels.addresses[lang]}<select defaultValue="" onChange={e=>fillAddress(e.target.value)}><option value="">{labels.addresses[lang]}</option>{savedAddresses.map(a=><option value={a.id} key={a.id}>{a.address} · {a.city}</option>)}</select></label>}
      <label>{words.city[lang]}<select value={city} autoComplete="address-level2" onChange={e=>setCity(e.target.value)} required><option value="">{checkoutCopy.chooseCity[lang]}</option>{moroccanCities.map(c=><option key={c.fr} value={c.fr}>{c[lang]}</option>)}<option value="other">{checkoutCopy.other[lang]}</option></select></label>
      {city==='other'&&<label>{checkoutCopy.other[lang]}<input value={otherCity} onChange={e=>setOtherCity(e.target.value)} required minLength={2} maxLength={80}/></label>}
      <label>{words.address[lang]}<input name="address" value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" minLength={5} maxLength={240} required/></label>
      <label>{words.notes[lang]}<textarea name="notes" maxLength={400}/></label>
    </fieldset>
    {total<listTotal&&<p data-testid="legacy-offer-discount" style={{color:'#2F6B3A',fontWeight:700,margin:0}}>{({fr:'Remise offre packs',ar:'تخفيض عرض الأزواج',en:'Pack offer discount'})[lang]} · −{money(listTotal-total,lang)}</p>}
    <strong aria-live="polite">{words.total[lang]} · {money(total,lang)}</strong>
    <button className="button" disabled={busy}>{checkoutCopy.place[lang]}</button>
    {message&&<p role="alert">{message}</p>}
  </form>
}

export function Basket({lang,variants,checkout,direct,configured,savedAddresses=[],estimate}:{lang:Lang;variants:Variant[];checkout:boolean;direct:boolean;configured:boolean;savedAddresses?:SavedAddress[];estimate?:Translation|null}){
  const stored=useSyncExternalStore(subscribeCart,()=>storedLines(direct),()=>null)
  let lines=emptyLines
  if(stored!==null){
    if(!direct)lines=loadCart()
    else try{
      const parsed=JSON.parse(stored)
      if(Array.isArray(parsed))lines=parsed.filter(v=>typeof v?.sku==='string'&&Number.isInteger(v.qty)&&v.qty>0&&v.qty<=10)
    }catch{/* no valid direct cart */}
  }
  const rows=lines.map(line=>({line,v:variants.find(v=>v.sku===line.sku)}))
  const total=rows.reduce((sum,r)=>sum+(r.v?.price??0)*r.line.qty,0)
  const invalid=rows.some(({line,v})=>!v||v.stock<line.qty)
  return <div className="stack">
    {!lines.length&&<p>{words.empty[lang]}</p>}
    {rows.map(({line,v})=><div className="basket-row" key={line.sku}><span>{v?.color[lang]} · {v?.size??line.sku} × {line.qty}{(!v||v.stock<line.qty)&&' · '+words.unavailable[lang]}</span>
      {v&&<strong>{money(v.price*line.qty,lang)}</strong>}
      {!checkout&&<button type="button" onClick={()=>{const next=lines.filter(l=>l.sku!==line.sku);store(next)}}>{words.remove[lang]}</button>}</div>)}
    {!checkout&&!!lines.length&&<strong>{words.total[lang]} · {money(total,lang)}</strong>}
    {!checkout&&!!lines.length&&!invalid&&<Link className="button" href={'/'+lang+'/checkout'}>{words.checkout[lang]}</Link>}
    {checkout&&(!configured||invalid)&&<p>{words.unavailableCheckout[lang]}</p>}
    {checkout&&configured&&!!lines.length&&!invalid&&<CheckoutForm lang={lang} items={lines} total={total} savedAddresses={savedAddresses} estimate={estimate} afterOrder={()=>{if(direct)sessionStorage.removeItem('mips-direct');else store([])}}/>}
  </div>
}
export function Tracking({lang,initialId,support}:{lang:Lang;initialId?:string;support?:string}){
  const [status,set]=useState(''),[carrier,setCarrier]=useState(''),[reference,setReference]=useState(''),[busy,setBusy]=useState(false),[rawStatus,setRawStatus]=useState('')
  const [verifiedId,setVerifiedId]=useState('')
  const stages=['new','confirmed','preparing','collected','shipped','out_for_delivery','delivered']
  const current=rawStatus==='no_answer'?0:stages.indexOf(rawStatus)
  const labels={fr:{phone:'Numéro de téléphone',carrier:'Transporteur',reference:'Numéro de suivi colis',hint:'Saisissez le numéro de commande et le téléphone utilisé lors de l’achat.'},ar:{phone:'رقم الهاتف',carrier:'شركة التوصيل',reference:'رقم تتبع الشحنة',hint:'أدخل رقم الطلب ورقم الهاتف الذي استعملته عند الشراء.'},en:{phone:'Phone number',carrier:'Carrier',reference:'Shipment tracking number',hint:'Enter your order number and the phone number used at checkout.'}}[lang]
  return <form className="panel stack order-tracking" onSubmit={async e=>{
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    setBusy(true);setVerifiedId('');setRawStatus('');set('');setCarrier('');setReference('')
    try{const v=await commerce({action:'track',id:String(form.get('id')).trim(),phone:String(form.get('phone')).trim()});if(isOrderStatus(v.status)){setRawStatus(v.status);setVerifiedId(String(form.get('id')).trim())};set(orderLabel(v.status)[lang]);setCarrier(v.carrier_name??'');setReference(v.tracking_number??'')}catch{set(words.error[lang])}finally{setBusy(false)}
  }}>
    <p className="tracking-hint">{labels.hint}</p>
    <label>{words.ref[lang]}<input name="id" defaultValue={initialId} maxLength={36} autoComplete="off" required/></label>
    <label>{labels.phone}<input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" maxLength={25} placeholder="+212 6 00 00 00 00" required/></label>
    <button className="button tracking-submit" disabled={busy}>{busy?(lang==='ar'?'جارٍ البحث…':lang==='fr'?'Recherche…':'Searching…'):words.track[lang]}</button>
    <div className="tracking-result" role="status" aria-live="polite">{status&&<strong>{status}</strong>}{current>=0&&<ol aria-label={words.track[lang]} style={{listStyle:'none',padding:0,margin:'1rem 0',display:'grid',gap:12}}>{stages.map((stage,index)=><li key={stage} aria-current={index===current?'step':undefined} style={{display:'flex',alignItems:'center',gap:12,color:index<=current?'#166534':'#64748b',fontWeight:index===current?700:400}}><span aria-hidden="true" style={{display:'grid',placeItems:'center',width:28,height:28,borderRadius:'50%',flexShrink:0,background:index<=current?'#166534':'#e2e8f0',color:index<=current?'white':'#475569'}}>{index<current?'✓':index+1}</span>{orderLabel(stage)[lang]}</li>)}</ol>}{carrier&&<p>{labels.carrier}: {carrier}</p>}{reference&&<p>{labels.reference}: <bdi>{reference}</bdi></p>}</div>
    {support&&<a href={'https://wa.me/'+support+'?text='+encodeURIComponent('MIPS STORE · '+(verifiedId||'Support'))} target="_blank" rel="noopener noreferrer" style={{textAlign:'center',color:'#166534',fontWeight:600}}>{lang==='fr'?'Contacter le support · WhatsApp':lang==='ar'?'تواصل مع الدعم عبر واتساب':'Contact support · WhatsApp'}</a>}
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

export function CopyOrderReference({id,lang}:{id:string;lang:Lang}){
  const [copied,setCopied]=useState(false)
  return <button type="button" className="button secondary" onClick={async()=>{try{await navigator.clipboard.writeText(id);setCopied(true)}catch{setCopied(false)}}}>{copied?({fr:'Copié',ar:'تم النسخ',en:'Copied'}[lang]):({fr:'Copier le numéro',ar:'نسخ رقم الطلب',en:'Copy order number'}[lang])}</button>
}
