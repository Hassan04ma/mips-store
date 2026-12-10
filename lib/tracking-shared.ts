/** Shared (browser + server) types and helpers for marketing tracking. No secrets here. */

export const trackingPatterns={
  meta_pixel_id:/^[0-9]{10,20}$/,
  tiktok_pixel_id:/^[A-Z0-9]{10,30}$/,
  ga4_measurement_id:/^G-[A-Z0-9]{4,16}$/,
  gtm_container_id:/^GTM-[A-Z0-9]{4,12}$/,
  meta_test_event_code:/^[A-Za-z0-9]{4,32}$/,
  meta_capi_token:/^[A-Za-z0-9_\-|.]{20,1024}$/,
}

/** What the storefront needs to load the pixels. Only public identifiers. */
export type PublicTracking={
  metaPixelId:string|null
  tiktokPixelId:string|null
  ga4Id:string|null
  gtmId:string|null
  capi:boolean
  consentRequired:boolean
}

export const trackingEvents=['PageView','ViewContent','Search','AddToCart','InitiateCheckout','Purchase'] as const
export type TrackingEventName=typeof trackingEvents[number]

export type TrackingItem={id:string;quantity:number;price:number;name?:string}
export type TrackingPayload={
  items?:TrackingItem[]
  value?:number
  currency?:'MAD'
  searchString?:string
  orderId?:string
  contentName?:string
}
export type TrackingEvent={name:TrackingEventName;eventId:string;payload:TrackingPayload}

export const consentCookie='mips_consent'
export const trackingEventName='mips:track'

export function newEventId(name:TrackingEventName){
  const random=typeof crypto!=='undefined'&&'randomUUID' in crypto?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36)
  return name.toLowerCase()+'.'+random
}

/** The Purchase event id is derived from the order id so the browser and server events match. */
export const purchaseEventId=(orderId:string)=>'purchase.'+orderId

export function itemsValue(items:TrackingItem[]){
  return items.reduce((sum,item)=>sum+item.price*item.quantity,0)
}

type Queue={__mipsTrackQueue?:TrackingEvent[]}

/**
 * Emit a storefront tracking event. Safe to call anywhere in the browser: if the tracker
 * has not loaded yet the event is queued, and if tracking is disabled it is ignored.
 */
export function track(name:TrackingEventName,payload:TrackingPayload={},eventId=newEventId(name)){
  if(typeof window==='undefined')return
  const event:TrackingEvent={name,eventId,payload:{currency:'MAD',...payload}}
  const w=window as unknown as Queue
  ;(w.__mipsTrackQueue??=[]).push(event)
  window.dispatchEvent(new CustomEvent(trackingEventName))
}
