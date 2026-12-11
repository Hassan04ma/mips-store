/** Ready-made WhatsApp messages opened with free wa.me links (no WhatsApp API, no SMS). Pure module. */

export type MsgLang='fr'|'ar'|'en'
export const messageKinds=['received','confirmed','tracking','preparing','shipped','delivered','cancelled'] as const
export type MessageKind=typeof messageKinds[number]

export const kindLabels:Record<MessageKind,Record<MsgLang,string>>={
  received:{fr:'Commande reçue',ar:'استلام الطلب',en:'Order received'},
  confirmed:{fr:'Commande confirmée',ar:'تأكيد الطلبية',en:'Order confirmed'},
  tracking:{fr:'N° de suivi',ar:'رقم التتبع',en:'Tracking number'},
  preparing:{fr:'En préparation',ar:'تجهيز الطلب',en:'Preparing'},
  shipped:{fr:'Expédition',ar:'الشحن',en:'Shipped'},
  delivered:{fr:'Livraison',ar:'التسليم',en:'Delivered'},
  cancelled:{fr:'Annulation',ar:'الإلغاء',en:'Cancelled'},
}

/**
 * Moroccan number in any format (06…, 07…, 05…, +212…, 00212…, 212…, with spaces or dots,
 * Arabic-Indic digits) → WhatsApp international form 212XXXXXXXXX, or null.
 */
export function whatsappNumber(phone:string){
  let digits=phone.replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-0x660)).replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-0x6f0)).replace(/\D/g,'')
  if(digits.startsWith('00212'))digits=digits.slice(5)
  else if(digits.startsWith('212')&&digits.length>=12)digits=digits.slice(3)
  if(digits.startsWith('0'))digits=digits.slice(1)
  return /^[5-7]\d{8}$/.test(digits)?'212'+digits:null
}

export const whatsappLink=(phone:string,text:string)=>'https://wa.me/'+phone+'?text='+encodeURIComponent(text)
export const orderNumber=(id:string)=>'#'+id.replace(/-/g,'').slice(0,8).toUpperCase()

const mad=(value:number,lang:MsgLang)=>new Intl.NumberFormat(lang==='ar'?'ar-MA':lang==='en'?'en-US':'fr-FR',{maximumFractionDigits:0,numberingSystem:'latn'}).format(value)+' '+(lang==='ar'?'درهم':'MAD')

export type MessageLine={title?:Partial<Record<MsgLang,string>>|null;color?:Partial<Record<MsgLang,string>>|null;size?:string|number|null;quantity:number}
export type MessageOrder={id:string;customer:string;tracking_code:string;total:number;carrier_name?:string|null;tracking_number?:string|null;items?:MessageLine[]}
export type MessageTemplates=Partial<Record<MessageKind,Partial<Record<MsgLang,string>>>>

/** Suggested message for the order's current status. */
export function kindForStatus(status:string):MessageKind{
  if(status==='new'||status==='no_answer')return 'received'
  if(status==='confirmed')return 'confirmed'
  if(status==='preparing')return 'preparing'
  if(['collected','shipped','out_for_delivery'].includes(status))return 'shipped'
  if(status==='delivered')return 'delivered'
  if(['cancelled','refused','returned','refunded'].includes(status))return 'cancelled'
  return 'received'
}

export const placeholders=['{name}','{order}','{tracking}','{products}','{total}','{link}','{carrier}'] as const

/** Default texts. Placeholders are replaced by the order data; admins can override them per language. */
export const defaultTemplates:Record<MessageKind,Record<MsgLang,string>>={
  received:{
    ar:'مرحباً {name}، شكراً لاختياركم MIPS STORE.\nتم استلام طلبيتكم بنجاح.\nرقم الطلبية: {order}\nرقم التتبع: {tracking}\nالمنتجات:\n{products}\nالمبلغ الإجمالي: {total}.\nالتوصيل مجاني والدفع عند الاستلام.\nيمكنكم متابعة طلبيتكم عبر الرابط التالي:\n{link}\nشكراً لثقتكم بنا.',
    fr:'Bonjour {name}, merci d’avoir choisi MIPS STORE.\nVotre commande a bien été reçue.\nN° de commande : {order}\nN° de suivi : {tracking}\nProduits :\n{products}\nTotal : {total}.\nLivraison gratuite et paiement à la livraison.\nSuivez votre commande ici :\n{link}\nMerci pour votre confiance.',
    en:'Hello {name}, thank you for choosing MIPS STORE.\nYour order has been received.\nOrder no.: {order}\nTracking no.: {tracking}\nProducts:\n{products}\nTotal: {total}.\nFree delivery and cash on delivery.\nTrack your order here:\n{link}\nThank you for your trust.'},
  confirmed:{
    ar:'مرحباً {name} ✅\nتم تأكيد طلبيتكم {order} لدى MIPS STORE.\nالمنتجات:\n{products}\nالمبلغ عند الاستلام: {total}\nرقم التتبع: {tracking}\n{link}',
    fr:'Bonjour {name} ✅\nVotre commande {order} chez MIPS STORE est confirmée.\nProduits :\n{products}\nMontant à la livraison : {total}\nN° de suivi : {tracking}\n{link}',
    en:'Hello {name} ✅\nYour MIPS STORE order {order} is confirmed.\nProducts:\n{products}\nAmount due on delivery: {total}\nTracking no.: {tracking}\n{link}'},
  tracking:{
    ar:'مرحباً {name}،\nرقم تتبع طلبيتكم {order} هو: {tracking}\nتابعوا طلبيتكم في أي وقت عبر الرابط:\n{link}',
    fr:'Bonjour {name},\nLe numéro de suivi de votre commande {order} est : {tracking}\nSuivez-la à tout moment ici :\n{link}',
    en:'Hello {name},\nThe tracking number of your order {order} is: {tracking}\nTrack it anytime here:\n{link}'},
  preparing:{
    ar:'مرحباً {name} 🧵\nطلبيتكم {order} قيد التجهيز الآن.\nسنخبركم فور تسليمها لشركة التوصيل.\nالتتبع: {link}',
    fr:'Bonjour {name} 🧵\nVotre commande {order} est en cours de préparation.\nNous vous préviendrons dès sa remise au transporteur.\nSuivi : {link}',
    en:'Hello {name} 🧵\nYour order {order} is being prepared.\nWe will let you know as soon as it is handed to the carrier.\nTracking: {link}'},
  shipped:{
    ar:'مرحباً {name} 📦\nتم شحن طلبيتكم {order}.\nشركة التوصيل: {carrier}\nرقم التتبع: {tracking}\nالمبلغ عند الاستلام: {total}\n{link}',
    fr:'Bonjour {name} 📦\nVotre commande {order} a été expédiée.\nTransporteur : {carrier}\nN° de suivi : {tracking}\nMontant à la livraison : {total}\n{link}',
    en:'Hello {name} 📦\nYour order {order} has been shipped.\nCarrier: {carrier}\nTracking no.: {tracking}\nAmount due on delivery: {total}\n{link}'},
  delivered:{
    ar:'مرحباً {name} ✅\nتم تسليم طلبيتكم {order}. شكراً على ثقتكم!\nيسعدنا رأيكم في المنتج.\n{link}',
    fr:'Bonjour {name} ✅\nVotre commande {order} a été livrée. Merci pour votre confiance !\nVotre avis nous intéresse.\n{link}',
    en:'Hello {name} ✅\nYour order {order} has been delivered. Thank you for your trust!\nWe would love your feedback.\n{link}'},
  cancelled:{
    ar:'مرحباً {name}،\nتم إلغاء طلبيتكم {order} ({tracking}).\nلأي استفسار أو لإعادة الطلب، يكفي الرد على هذه الرسالة.',
    fr:'Bonjour {name},\nVotre commande {order} ({tracking}) a été annulée.\nPour toute question ou pour commander à nouveau, répondez simplement à ce message.',
    en:'Hello {name},\nYour order {order} ({tracking}) has been cancelled.\nFor any question or to order again, just reply to this message.'},
}

export function productLines(lang:MsgLang,items:MessageLine[]|undefined){
  const size=lang==='ar'?'المقاس':lang==='en'?'Size':'Pointure'
  return (items??[]).map(line=>{
    const title=line.title?.[lang]||line.title?.fr||'MIPS STORE'
    const color=line.color?.[lang]||line.color?.fr
    return '• '+[title,color,line.size?size+' '+line.size:null].filter(Boolean).join(' · ')+' × '+line.quantity
  }).join('\n')||'—'
}

/** Store → customer message, ready to send from WhatsApp Business. */
export function customerMessage(kind:MessageKind,lang:MsgLang,order:MessageOrder,trackUrl:string,templates?:MessageTemplates|null){
  const name=order.customer.trim().split(/\s+/)[0]||order.customer.trim()
  const carrier=[order.carrier_name,order.tracking_number].filter(Boolean).join(' · ')||'—'
  const template=templates?.[kind]?.[lang]?.trim()||defaultTemplates[kind][lang]
  const values:Record<string,string>={'{name}':name,'{order}':orderNumber(order.id),'{tracking}':order.tracking_code,
    '{products}':productLines(lang,order.items),'{total}':mad(order.total,lang),'{link}':trackUrl,'{carrier}':carrier}
  return template.replace(/\{(name|order|tracking|products|total|link|carrier)\}/g,match=>values[match])
}

/** Customer → store message (Thank You page, tracking page). */
export function supportMessage(lang:MsgLang,{id,tracking_code}:{id?:string|null;tracking_code?:string|null}){
  const ref=id?orderNumber(id):''
  const parts=[ref&&(lang==='ar'?'رقم الطلب: ':lang==='en'?'Order: ':'Commande : ')+ref,tracking_code&&(lang==='ar'?'رقم التتبع: ':lang==='en'?'Tracking no.: ':'N° de suivi : ')+tracking_code].filter(Boolean)
  const intro=lang==='ar'?'السلام عليكم MIPS STORE، أتواصل معكم بخصوص طلبي.':lang==='en'?'Hello MIPS STORE, I am contacting you about my order.':'Bonjour MIPS STORE, je vous contacte au sujet de ma commande.'
  return [intro,...parts].join('\n')
}

/** Customer → store: request the list of their orders for the phone they write from (no tracking number). */
export function ordersRequestMessage(lang:MsgLang){
  if(lang==='ar')return 'السلام عليكم MIPS STORE، أريد تتبع جميع طلباتي المسجلة بهذا الرقم.'
  if(lang==='en')return 'Hello MIPS STORE, I would like to track all my orders placed with this phone number.'
  return 'Bonjour MIPS STORE, je souhaite suivre toutes mes commandes passées avec ce numéro.'
}

/** Store → customer: every order of a phone number, newest first (answer to a WhatsApp request). */
export function ordersSummaryMessage(lang:MsgLang,orders:{id:string;tracking_code:string;total:number;statusLabel:string;created_at:string}[],site:string){
  const head=lang==='ar'?'السلام عليكم، هذه جميع طلباتكم لدى MIPS STORE:':lang==='en'?'Hello, here are all your MIPS STORE orders:':'Bonjour, voici toutes vos commandes MIPS STORE :'
  const day=(value:string)=>new Date(value).toLocaleDateString(lang==='ar'?'ar-MA':lang==='en'?'en-GB':'fr-FR',{timeZone:'Africa/Casablanca',numberingSystem:'latn'})
  const rows=[...orders].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,15).map(order=>
    `• ${orderNumber(order.id)} · ${order.tracking_code} · ${day(order.created_at)} · ${mad(order.total,lang)} · ${order.statusLabel}\n  ${site.replace(/\/$/,'')}/${lang}/tracking?code=${order.tracking_code}`)
  return [head,...rows].join('\n')
}

/** Customer → store: confirms a saved order with every detail the team needs (Thank You page). */
export function orderConfirmationMessage(lang:MsgLang,order:{id:string;customer:string;tracking_code?:string|null;total:number;city?:string|null;address?:string|null;
  items:(MessageLine&{url?:string|null})[]},trackUrl?:string|null){
  const L=lang==='ar'
    ?{hi:'السلام عليكم MIPS STORE، أؤكد طلبي:',order:'رقم الطلب',name:'الاسم',products:'المنتجات',total:'المجموع',pay:'الدفع عند الاستلام',city:'المدينة',address:'العنوان',track:'رابط التتبع',tracking:'رقم التتبع'}
    :lang==='en'
    ?{hi:'Hello MIPS STORE, I confirm my order:',order:'Order',name:'Name',products:'Products',total:'Total',pay:'cash on delivery',city:'City',address:'Address',track:'Tracking link',tracking:'Tracking no.'}
    :{hi:'Bonjour MIPS STORE, je confirme ma commande :',order:'Commande',name:'Nom',products:'Produits',total:'Total',pay:'paiement à la livraison',city:'Ville',address:'Adresse',track:'Lien de suivi',tracking:'N° de suivi'}
  const size=lang==='ar'?'المقاس':lang==='en'?'Size':'Pointure', qty=lang==='ar'?'الكمية':lang==='en'?'Qty':'Qté'
  const lines=order.items.map(line=>{
    const title=line.title?.[lang]||line.title?.fr||'MIPS STORE', color=line.color?.[lang]||line.color?.fr
    return '• '+[title,color,line.size?size+' '+line.size:null,qty+' '+line.quantity].filter(Boolean).join(' · ')+(line.url?'\n  '+line.url:'')
  })
  return [L.hi,
    L.order+' : '+orderNumber(order.id)+(order.tracking_code?' · '+L.tracking+' : '+order.tracking_code:''),
    L.name+' : '+order.customer.trim(),
    L.products+' :',...lines,
    L.total+' : '+mad(order.total,lang)+' ('+L.pay+')',
    order.city?L.city+' : '+order.city:null,order.address?L.address+' : '+order.address:null,
    trackUrl?L.track+' : '+trackUrl:null,
  ].filter(Boolean).join('\n')
}
