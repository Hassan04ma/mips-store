'use client'
import {useEffect,useRef,useState} from 'react'
import {consentCookie,itemsValue,purchaseEventId,track,trackingEventName,type PublicTracking,type TrackingEvent,type TrackingItem} from '@/lib/tracking-shared'

type Lang='fr'|'ar'|'en'
type Fbq=((...args:unknown[])=>void)&{callMethod?:(...args:unknown[])=>void;queue:unknown[];push:unknown;loaded:boolean;version:string}
type TrackWindow=Window&{
  fbq?:Fbq;_fbq?:Fbq;ttq?:{page:()=>void;track:(...args:unknown[])=>void}
  dataLayer?:unknown[];gtag?:(...args:unknown[])=>void
  __mipsTrackQueue?:TrackingEvent[];__mipsTrackerReady?:boolean
}

const copy={
  text:{fr:'Nous utilisons des cookies de mesure (Meta, TikTok, Google) pour améliorer nos publicités et la boutique. Acceptez-vous ?',
    ar:'نستخدم ملفات تعريف الارتباط للقياس (Meta وTikTok وGoogle) لتحسين إعلاناتنا والمتجر. هل توافق؟',
    en:'We use measurement cookies (Meta, TikTok, Google) to improve our ads and the store. Do you accept?'},
  accept:{fr:'Accepter',ar:'موافق',en:'Accept'},
  refuse:{fr:'Refuser',ar:'رفض',en:'Decline'},
}

function readConsent(){
  const match=document.cookie.split('; ').find(part=>part.startsWith(consentCookie+'='))
  return match?.split('=')[1]==='granted'?'granted':match?'denied':null
}
function writeConsent(value:'granted'|'denied'){
  const secure=location.protocol==='https:'?'; Secure':''
  document.cookie=consentCookie+'='+value+'; Path=/; Max-Age='+(180*86400)+'; SameSite=Lax'+secure
}
const debugging=()=>{try{return sessionStorage.getItem('mips_track_debug')==='1'}catch{return false}}

function addScript(src:string,id:string){
  if(document.getElementById(id))return
  const script=document.createElement('script')
  script.async=true;script.src=src;script.id=id
  document.head.appendChild(script)
}

function loadVendors(config:PublicTracking){
  const w=window as TrackWindow
  if(config.metaPixelId&&!w.fbq){
    const fbq=function(...args:unknown[]){fbq.callMethod?fbq.callMethod(...args):fbq.queue.push(args)} as Fbq
    fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[]
    w.fbq=fbq;w._fbq=fbq
    addScript('https://connect.facebook.net/en_US/fbevents.js','mips-meta-pixel')
    fbq('init',config.metaPixelId)
  }
  if(config.tiktokPixelId&&!w.ttq){
    // Official TikTok base code, written out: queue calls until events.js replaces the stub.
    type Stub=unknown[]&Record<string,unknown>
    const ttq=[] as unknown as Stub
    const methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie','holdConsent','revokeConsent','grantConsent']
    const defer=(target:Stub,method:string)=>{target[method]=(...args:unknown[])=>{target.push([method,...args])}}
    ttq.methods=methods
    ttq.setAndDefer=defer
    methods.forEach(method=>defer(ttq,method))
    ttq.instance=(id:string)=>{const instance=((ttq._i as Record<string,Stub>)[id]??[]) as Stub;methods.forEach(method=>defer(instance,method));return instance}
    const id=config.tiktokPixelId,src='https://analytics.tiktok.com/i18n/pixel/events.js'
    const loaded=[] as unknown as Stub;loaded._u=src
    ttq._i={[id]:loaded};ttq._t={[id]:Date.now()};ttq._o={[id]:{}}
    ;(window as unknown as {TiktokAnalyticsObject:string}).TiktokAnalyticsObject='ttq'
    w.ttq=ttq as unknown as TrackWindow['ttq']
    addScript(src+'?sdkid='+encodeURIComponent(id)+'&lib=ttq','mips-tiktok-pixel')
  }
  if(config.ga4Id||config.gtmId)w.dataLayer??=[]
  if(config.ga4Id&&!w.gtag){
    w.gtag=function(){
      // gtag expects the arguments object itself.
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments)
    }
    w.gtag('js',new Date())
    w.gtag('config',config.ga4Id)
    addScript('https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(config.ga4Id),'mips-ga4')
  }
  if(config.gtmId&&!document.getElementById('mips-gtm')){
    w.dataLayer!.push({'gtm.start':Date.now(),event:'gtm.js'})
    addScript('https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(config.gtmId),'mips-gtm')
  }
}

const metaData=(event:TrackingEvent)=>{
  const {items=[],value,searchString,orderId,contentName}=event.payload
  const data:Record<string,unknown>={currency:'MAD'}
  if(items.length){
    data.content_ids=items.map(item=>item.id)
    data.contents=items.map(item=>({id:item.id,quantity:item.quantity,item_price:item.price}))
    data.content_type='product'
    data.num_items=items.reduce((sum,item)=>sum+item.quantity,0)
  }
  const total=value??(items.length?itemsValue(items):undefined)
  if(total!==undefined)data.value=total
  if(searchString)data.search_string=searchString
  if(orderId)data.order_id=orderId
  if(contentName)data.content_name=contentName
  return data
}
const googleItems=(items:TrackingItem[])=>items.map(item=>({item_id:item.id,item_name:item.name??item.id,price:item.price,quantity:item.quantity}))
const ga4Names:Record<string,string>={ViewContent:'view_item',Search:'search',AddToCart:'add_to_cart',InitiateCheckout:'begin_checkout',Purchase:'purchase'}
const tiktokNames:Record<string,string>={ViewContent:'ViewContent',Search:'Search',AddToCart:'AddToCart',InitiateCheckout:'InitiateCheckout',Purchase:'CompletePayment'}

function dispatch(config:PublicTracking,event:TrackingEvent){
  const w=window as TrackWindow
  const {items=[],searchString,orderId}=event.payload
  const value=event.payload.value??(items.length?itemsValue(items):undefined)
  if(debugging())console.info('[MIPS tracking]',event.name,event.eventId,event.payload)
  if(config.metaPixelId&&w.fbq)w.fbq('track',event.name,metaData(event),{eventID:event.eventId})
  if(config.tiktokPixelId&&w.ttq){
    if(event.name==='PageView')w.ttq.page()
    else w.ttq.track(tiktokNames[event.name],{currency:'MAD',value,content_type:'product',
      contents:items.map(item=>({content_id:item.id,quantity:item.quantity,price:item.price,content_name:item.name})),
      ...(searchString?{query:searchString}:{})},{event_id:event.eventId})
  }
  if(config.ga4Id&&w.gtag&&event.name!=='PageView'){
    w.gtag('event',ga4Names[event.name],{currency:'MAD',value,items:googleItems(items),
      ...(searchString?{search_term:searchString}:{}),...(orderId?{transaction_id:orderId}:{})})
  }
  if(config.gtmId&&w.dataLayer){
    if(event.name!=='PageView')w.dataLayer.push({ecommerce:null})
    w.dataLayer.push({event:event.name==='PageView'?'mips_page_view':ga4Names[event.name],event_id:event.eventId,
      ...(event.name==='PageView'?{page_path:location.pathname}:{ecommerce:{currency:'MAD',value,items:googleItems(items),
        ...(orderId?{transaction_id:orderId}:{})}}),...(searchString?{search_term:searchString}:{})})
  }
  if(config.capi&&config.metaPixelId&&event.name!=='Purchase'){
    void fetch('/api/track',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:event.name,eventId:event.eventId,payload:event.payload,url:location.href})}).catch(()=>{})
  }
}

/** Loads the configured pixels (after consent when required) and forwards storefront events to them. */
export function Tracker({config,lang}:{config:PublicTracking;lang:Lang}){
  const [consent,setConsent]=useState<'granted'|'denied'|'unknown'|null>(null)
  const lastPath=useRef<string|null>(null)

  useEffect(()=>{
    try{if(new URLSearchParams(location.search).get('mips_track_debug')==='1')sessionStorage.setItem('mips_track_debug','1')}catch{}
    const value=config.consentRequired?readConsent()??'unknown':'granted'
    queueMicrotask(()=>setConsent(value))
  },[config.consentRequired])

  useEffect(()=>{
    if(consent!=='granted'&&consent!=='denied')return
    const w=window as TrackWindow
    if(consent==='denied'){w.__mipsTrackQueue=[];return}
    loadVendors(config)
    const flush=()=>{
      const queue=w.__mipsTrackQueue??[]
      w.__mipsTrackQueue=[]
      for(const event of queue){try{dispatch(config,event)}catch(error){if(debugging())console.warn('[MIPS tracking] failed',error)}}
    }
    const pageView=()=>{
      if(lastPath.current===location.pathname)return
      lastPath.current=location.pathname
      track('PageView')
    }
    window.addEventListener(trackingEventName,flush)
    const {pushState,replaceState}=history
    history.pushState=function(...args){pushState.apply(this,args);pageView()}
    history.replaceState=function(...args){replaceState.apply(this,args);pageView()}
    window.addEventListener('popstate',pageView)
    w.__mipsTrackerReady=true
    pageView()
    flush()
    return ()=>{
      window.removeEventListener(trackingEventName,flush)
      window.removeEventListener('popstate',pageView)
      history.pushState=pushState;history.replaceState=replaceState
      w.__mipsTrackerReady=false
    }
  },[consent,config])

  if(consent!=='unknown')return null
  const choose=(value:'granted'|'denied')=>{writeConsent(value);setConsent(value)}
  return <div role="dialog" aria-live="polite" aria-label="Cookies" style={{position:'fixed',insetInline:12,bottom:12,zIndex:2147483000,maxWidth:520,marginInline:'auto',
    background:'#171717',color:'#fafaf9',borderRadius:16,padding:'14px 16px',boxShadow:'0 12px 40px #0000004d',display:'grid',gap:10,fontSize:14,lineHeight:1.45,fontFamily:'inherit'}}>
    <p style={{margin:0}}>{copy.text[lang]}</p>
    <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
      <button type="button" onClick={()=>choose('denied')} style={{border:'1px solid #a8a29e',background:'transparent',color:'inherit',borderRadius:999,padding:'8px 16px',cursor:'pointer'}}>{copy.refuse[lang]}</button>
      <button type="button" onClick={()=>choose('granted')} style={{border:0,background:'#e7d8c3',color:'#171717',borderRadius:999,padding:'8px 16px',fontWeight:700,cursor:'pointer'}}>{copy.accept[lang]}</button>
    </div>
  </div>
}

/** Fires Purchase once per order on the Thank You page, even when the page is refreshed. */
export function PurchaseEvent({orderId,value,items}:{orderId:string;value:number;items:TrackingItem[]}){
  useEffect(()=>{
    const key='mips_tracked_orders'
    let done:string[]=[]
    try{done=JSON.parse(localStorage.getItem(key)??'[]');if(!Array.isArray(done))done=[]}catch{done=[]}
    if(done.includes(orderId))return
    try{localStorage.setItem(key,JSON.stringify([...done,orderId].slice(-20)))}catch{}
    track('Purchase',{orderId,value,currency:'MAD',items},purchaseEventId(orderId))
  },[orderId,value,items])
  return null
}
