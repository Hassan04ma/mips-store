/** Ready-made WhatsApp messages opened with free wa.me links (no WhatsApp API, no SMS). Pure module. */

export type MsgLang='fr'|'ar'|'en'
export const messageKinds=['confirmation','shipped','delivered','cancelled'] as const
export type MessageKind=typeof messageKinds[number]

export const kindLabels:Record<MessageKind,Record<MsgLang,string>>={
  confirmation:{fr:'Confirmation',ar:'تأكيد الطلب',en:'Confirmation'},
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

export type MessageOrder={id:string;customer:string;tracking_code:string;total:number;carrier_name?:string|null;tracking_number?:string|null}

/** Suggested message for the order's current status. */
export function kindForStatus(status:string):MessageKind{
  if(['collected','shipped','out_for_delivery'].includes(status))return 'shipped'
  if(status==='delivered')return 'delivered'
  if(['cancelled','refused','returned','refunded'].includes(status))return 'cancelled'
  return 'confirmation'
}

/** Store → customer message, ready to send from WhatsApp Business. */
export function customerMessage(kind:MessageKind,lang:MsgLang,order:MessageOrder,trackUrl:string){
  const name=order.customer.trim().split(/\s+/)[0]||order.customer.trim()
  const ref=orderNumber(order.id),code=order.tracking_code,total=mad(order.total,lang)
  const carrier=[order.carrier_name,order.tracking_number].filter(Boolean).join(' · ')
  const lines:Record<MsgLang,Record<MessageKind,string[]>>={
    fr:{
      confirmation:[`Bonjour ${name} 👋`,`Merci pour votre commande chez MIPS STORE !`,`Commande : ${ref}`,`N° de suivi : ${code}`,`Total : ${total} (paiement à la livraison)`,`Pouvez-vous nous confirmer votre commande en répondant « OUI » ?`,`Suivre votre commande : ${trackUrl}`],
      shipped:[`Bonjour ${name} 📦`,`Votre commande MIPS STORE ${ref} a été expédiée.`,`N° de suivi : ${code}`,...(carrier?[`Transporteur : ${carrier}`]:[]),`Total à régler à la livraison : ${total}`,`Suivre votre commande : ${trackUrl}`],
      delivered:[`Bonjour ${name} ✅`,`Votre commande MIPS STORE ${ref} (${code}) a été livrée.`,`Merci pour votre confiance ! Votre avis compte beaucoup pour nous.`,`Détails : ${trackUrl}`],
      cancelled:[`Bonjour ${name},`,`Votre commande MIPS STORE ${ref} (${code}) a été annulée.`,`Pour toute question ou pour commander à nouveau, répondez simplement à ce message.`,`Détails : ${trackUrl}`],
    },
    ar:{
      confirmation:[`السلام عليكم ${name} 👋`,`شكراً على طلبكم من MIPS STORE!`,`رقم الطلب: ${ref}`,`رقم التتبع: ${code}`,`المجموع: ${total} (الدفع عند الاستلام)`,`المرجو تأكيد الطلب بالرد بـ «نعم».`,`تتبعوا طلبكم من هنا: ${trackUrl}`],
      shipped:[`السلام عليكم ${name} 📦`,`تم شحن طلبكم من MIPS STORE رقم ${ref}.`,`رقم التتبع: ${code}`,...(carrier?[`شركة التوصيل: ${carrier}`]:[]),`المبلغ عند الاستلام: ${total}`,`تتبعوا طلبكم من هنا: ${trackUrl}`],
      delivered:[`السلام عليكم ${name} ✅`,`تم تسليم طلبكم من MIPS STORE رقم ${ref} (${code}).`,`شكراً على ثقتكم! رأيكم يهمنا.`,`التفاصيل: ${trackUrl}`],
      cancelled:[`السلام عليكم ${name}،`,`تم إلغاء طلبكم من MIPS STORE رقم ${ref} (${code}).`,`لأي استفسار أو لإعادة الطلب، يكفي الرد على هذه الرسالة.`,`التفاصيل: ${trackUrl}`],
    },
    en:{
      confirmation:[`Hello ${name} 👋`,`Thank you for your MIPS STORE order!`,`Order: ${ref}`,`Tracking no.: ${code}`,`Total: ${total} (cash on delivery)`,`Could you confirm your order by replying "YES"?`,`Track your order: ${trackUrl}`],
      shipped:[`Hello ${name} 📦`,`Your MIPS STORE order ${ref} has been shipped.`,`Tracking no.: ${code}`,...(carrier?[`Carrier: ${carrier}`]:[]),`Amount due on delivery: ${total}`,`Track your order: ${trackUrl}`],
      delivered:[`Hello ${name} ✅`,`Your MIPS STORE order ${ref} (${code}) has been delivered.`,`Thank you for your trust! We would love your feedback.`,`Details: ${trackUrl}`],
      cancelled:[`Hello ${name},`,`Your MIPS STORE order ${ref} (${code}) has been cancelled.`,`For any question or to order again, just reply to this message.`,`Details: ${trackUrl}`],
    },
  }
  return lines[lang][kind].join('\n')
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
