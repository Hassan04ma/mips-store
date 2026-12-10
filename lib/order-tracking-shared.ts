/** Customer-facing order tracking: stages, labels and helpers. Pure (no framework imports). */

export type TrackLang='fr'|'ar'|'en'
type Text={fr:string;ar:string;en:string}

export const stageLabels:Record<string,Text>={
  received:{fr:'Commande reçue',ar:'تم استلام الطلب',en:'Order received'},
  confirmed:{fr:'Commande confirmée',ar:'تم تأكيد الطلب',en:'Order confirmed'},
  preparing:{fr:'En préparation',ar:'قيد التجهيز',en:'Being prepared'},
  handed:{fr:'Remise au transporteur',ar:'تم التسليم لشركة التوصيل',en:'Handed to the carrier'},
  transit:{fr:'En transit',ar:'في الطريق',en:'In transit'},
  out:{fr:'En cours de livraison',ar:'خرجت للتوصيل',en:'Out for delivery'},
  delivered:{fr:'Livrée',ar:'تم التسليم',en:'Delivered'},
  cancelled:{fr:'Annulée',ar:'تم الإلغاء',en:'Cancelled'},
  returned:{fr:'Retournée',ar:'تم الإرجاع',en:'Returned'},
  refused:{fr:'Refusée à la livraison',ar:'تم رفض الاستلام',en:'Refused on delivery'},
  refunded:{fr:'Remboursée',ar:'تم استرداد المبلغ',en:'Refunded'},
}

export const mainStages=['received','confirmed','preparing','handed','transit','out','delivered'] as const
const statusStage:Record<string,string>={new:'received',no_answer:'received',confirmed:'confirmed',preparing:'preparing',
  collected:'handed',shipped:'transit',out_for_delivery:'out',delivered:'delivered',
  cancelled:'cancelled',returned:'returned',refused:'refused',refunded:'refunded'}
const terminal=new Set(['cancelled','returned','refused','refunded'])

export const stageOf=(status:string)=>statusStage[status]??'received'

export type TrackEvent={status:string;at:string}
export type TimelineStep={key:string;at:string|null;state:'done'|'current'|'todo'|'stopped'}

/** Builds the timeline shown to the customer from the current status and the status history. */
export function timeline(status:string,events:TrackEvent[]):TimelineStep[]{
  const at=new Map<string,string>()
  for(const event of events){
    const key=stageOf(event.status)
    // First time a stage was reached is the meaningful date for "received"; latest for the rest.
    if(key==='received'&&at.has(key))continue
    at.set(key,event.at)
  }
  const current=stageOf(status)
  if(!terminal.has(current)){
    const index=mainStages.indexOf(current as typeof mainStages[number])
    return mainStages.map((key,i)=>({key,at:i<=index?at.get(key)??null:null,state:i<index?'done':i===index?'current':'todo'}))
  }
  // Stopped order: the stages actually reached, then the terminal steps in the order they happened.
  const reached=Math.max(0,...events.map(event=>mainStages.indexOf(stageOf(event.status) as typeof mainStages[number])))
  const steps:TimelineStep[]=mainStages.slice(0,reached+1).map(key=>({key,at:at.get(key)??null,state:'done'}))
  const ends=events.filter(event=>terminal.has(stageOf(event.status))).map(event=>stageOf(event.status))
  const order=[...new Set([...ends,current])]
  for(const key of order)steps.push({key,at:at.get(key)??null,state:key===current?'stopped':'done'})
  return steps
}

export const isTrackingCode=(value:string)=>/^MIPS-\d{4}-\d{6,9}$/i.test(value.trim())
export const isOrderReference=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim())

export function trackingUrl(site:string,lang:TrackLang,code:string){
  return site.replace(/\/$/,'')+'/'+lang+'/tracking?code='+encodeURIComponent(code)
}

/** Ready-to-send WhatsApp message for a customer (admin side and receipt). */
export function trackingMessage(lang:TrackLang,{name,code,status,url}:{name:string;code:string;status:string;url:string}){
  const label=stageLabels[stageOf(status)][lang]
  if(lang==='ar')return `السلام عليكم ${name}،\nطلبكم من MIPS STORE رقم ${code}\nالحالة: ${label}\nتتبعوا طلبكم من هنا: ${url}`
  if(lang==='en')return `Hello ${name},\nYour MIPS STORE order ${code}\nStatus: ${label}\nTrack it here: ${url}`
  return `Bonjour ${name},\nVotre commande MIPS STORE ${code}\nStatut : ${label}\nSuivez-la ici : ${url}`
}
