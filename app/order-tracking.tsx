'use client'
import {useState} from 'react'
import {commerce} from '@/lib/commerce-client'
import {isOrderReference,isTrackingCode,stageLabels,stageOf,timeline,type TrackLang} from '@/lib/order-tracking-shared'

type Localized={fr?:string;ar?:string;en?:string}|null
type TrackedOrder={
  id:string;tracking_code:string;created_at:string;status:string;status_updated_at:string|null;customer:string
  total:number;shipping:number;discount:number;carrier_name:string|null;tracking_number:string|null;carrier_tracking_url:string|null;matched:boolean
  items:{sku:string;quantity:number;price:number;title:Localized;color:Localized;size:string|null;image:string|null}[]
  events:{status:string;at:string}[]
}

const t={
  byCode:{fr:'Numéro de suivi + téléphone',ar:'رقم التتبع + الهاتف',en:'Tracking number + phone'},
  byPhone:{fr:'Téléphone uniquement',ar:'رقم الهاتف فقط',en:'Phone number only'},
  hint:{fr:'Saisissez votre numéro de suivi (ex. MIPS-2026-000001) ou la référence de commande, et le téléphone utilisé lors de l’achat. Toutes les commandes liées à ce numéro s’afficheront.',
    ar:'أدخل رقم التتبع (مثال MIPS-2026-000001) أو رقم الطلب، ورقم الهاتف المستعمل عند الشراء. ستظهر جميع الطلبات المرتبطة بهذا الرقم.',
    en:'Enter your tracking number (e.g. MIPS-2026-000001) or order reference, and the phone used at checkout. Every order linked to that number will be shown.'},
  code:{fr:'Numéro de suivi ou référence',ar:'رقم التتبع أو رقم الطلب',en:'Tracking number or reference'},
  phone:{fr:'Numéro de téléphone',ar:'رقم الهاتف',en:'Phone number'},
  submit:{fr:'Suivre ma commande',ar:'تتبع طلبي',en:'Track my order'},
  searching:{fr:'Recherche…',ar:'جارٍ البحث…',en:'Searching…'},
  otpTitle:{fr:'Vérification par SMS bientôt disponible',ar:'التحقق عبر رسالة SMS سيتوفر قريباً',en:'SMS verification coming soon'},
  otpText:{fr:'Pour protéger vos données, nous n’affichons pas de commandes avec le téléphone seul tant que la vérification par code SMS n’est pas active. Ajoutez le numéro de suivi reçu après votre commande : toutes vos commandes s’afficheront ensuite.',
    ar:'لحماية بياناتك، لا نعرض الطلبات برقم الهاتف وحده إلى أن يتم تفعيل التحقق برمز SMS. أضف رقم التتبع الذي توصلت به بعد الطلب، وستظهر بعدها جميع طلباتك.',
    en:'To protect your data, orders are not shown from a phone number alone until SMS code verification is active. Add the tracking number you received after ordering and all your orders will then appear.'},
  useCode:{fr:'Continuer avec le numéro de suivi',ar:'المتابعة برقم التتبع',en:'Continue with the tracking number'},
  lost:{fr:'Numéro de suivi perdu ? Contactez-nous sur WhatsApp',ar:'ضاع منك رقم التتبع؟ تواصل معنا عبر واتساب',en:'Lost your tracking number? Message us on WhatsApp'},
  missing:{fr:'Aucune commande ne correspond à ce numéro de suivi et à ce téléphone.',ar:'لا يوجد طلب يطابق رقم التتبع ورقم الهاتف.',en:'No order matches this tracking number and phone.'},
  limited:{fr:'Trop de tentatives. Réessayez dans 10 minutes.',ar:'محاولات كثيرة. حاول مرة أخرى بعد 10 دقائق.',en:'Too many attempts. Try again in 10 minutes.'},
  error:{fr:'Service momentanément indisponible. Réessayez.',ar:'الخدمة غير متاحة حالياً. حاول مرة أخرى.',en:'Service temporarily unavailable. Please try again.'},
  invalid:{fr:'Vérifiez le numéro de suivi et le téléphone.',ar:'تحقق من رقم التتبع ورقم الهاتف.',en:'Check the tracking number and phone.'},
  found:{fr:'commande(s) liée(s) à ce numéro',ar:'طلب(ات) مرتبطة بهذا الرقم',en:'order(s) linked to this number'},
  refresh:{fr:'Actualiser',ar:'تحديث',en:'Refresh'},
  tracking:{fr:'N° de suivi',ar:'رقم التتبع',en:'Tracking no.'},
  order:{fr:'Commande',ar:'الطلب',en:'Order'},
  placed:{fr:'Passée le',ar:'بتاريخ',en:'Placed on'},
  size:{fr:'Pointure',ar:'المقاس',en:'Size'},
  qty:{fr:'Qté',ar:'الكمية',en:'Qty'},
  total:{fr:'Total',ar:'المجموع',en:'Total'},
  delivery:{fr:'Livraison',ar:'التوصيل',en:'Delivery'},
  free:{fr:'Gratuite',ar:'مجاني',en:'Free'},
  cod:{fr:'Paiement à la livraison',ar:'الدفع عند الاستلام',en:'Cash on delivery'},
  carrier:{fr:'Transporteur',ar:'شركة التوصيل',en:'Carrier'},
  shipment:{fr:'N° d’expédition',ar:'رقم الشحنة',en:'Shipment no.'},
  follow:{fr:'Suivre chez le transporteur',ar:'التتبع لدى شركة التوصيل',en:'Track with carrier'},
  copy:{fr:'Copier le n° de suivi',ar:'نسخ رقم التتبع',en:'Copy tracking no.'},
  copied:{fr:'Copié',ar:'تم النسخ',en:'Copied'},
  help:{fr:'Service client WhatsApp',ar:'خدمة العملاء عبر واتساب',en:'WhatsApp customer service'},
  status:{fr:'Statut',ar:'الحالة',en:'Status'},
  updated:{fr:'Mis à jour le',ar:'آخر تحديث',en:'Updated'},
  steps:{fr:'Étapes de la commande',ar:'مراحل الطلب',en:'Order progress'},
}

const mad=(value:number,lang:TrackLang)=>new Intl.NumberFormat(lang==='ar'?'ar-MA':lang==='en'?'en-MA':'fr-MA',{maximumFractionDigits:0}).format(value)+' '+(lang==='ar'?'درهم':'MAD')
const when=(value:string,lang:TrackLang)=>new Date(value).toLocaleString(lang==='ar'?'ar-MA':lang==='en'?'en-GB':'fr-FR',{timeZone:'Africa/Casablanca',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const pick=(value:Localized,lang:TrackLang)=>value?.[lang]||value?.fr||''
const tone=(status:string)=>['cancelled','returned','refused'].includes(status)?{bg:'#fff0ef',fg:'#a33b30'}:status==='delivered'?{bg:'#e9f7ef',fg:'#287447'}:status==='refunded'?{bg:'#f3f4f6',fg:'#4b5563'}:{bg:'#eef4ea',fg:'#34452e'}

function Copy({value,lang}:{value:string;lang:TrackLang}){
  const [done,setDone]=useState(false)
  return <button type="button" className="button secondary" style={{minHeight:40,padding:'8px 14px'}} onClick={async()=>{try{await navigator.clipboard.writeText(value);setDone(true);setTimeout(()=>setDone(false),2000)}catch{setDone(false)}}}>{done?'✓ '+t.copied[lang]:t.copy[lang]}</button>
}

function OrderCard({order,lang,support}:{order:TrackedOrder;lang:TrackLang;support?:string}){
  const steps=timeline(order.status,order.events)
  const colour=tone(order.status)
  const label=stageLabels[stageOf(order.status)][lang]
  return <article data-testid="tracked-order" style={{display:'grid',gap:14,padding:'18px 16px',border:order.matched?'2px solid #59634f':'1px solid #e6dfce',borderRadius:16,background:'#fff',textAlign:'start'}}>
    <header style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'space-between',alignItems:'center'}}>
      <div style={{display:'grid',gap:2}}>
        <small style={{color:'#666b60'}}>{t.tracking[lang]}</small>
        <strong dir="ltr" style={{fontSize:18,letterSpacing:.3}}>{order.tracking_code}</strong>
        <small style={{color:'#666b60'}}>{t.order[lang]} <bdi style={{overflowWrap:'anywhere'}}>#{order.id.slice(0,8).toUpperCase()}</bdi> · {t.placed[lang]} {when(order.created_at,lang)}</small>
      </div>
      <span style={{padding:'6px 12px',borderRadius:999,background:colour.bg,color:colour.fg,fontWeight:700,fontSize:14}} aria-label={t.status[lang]+' : '+label}>{label}</span>
    </header>

    <ul style={{listStyle:'none',padding:0,margin:0,display:'grid',gap:10}}>
      {order.items.map(item=><li key={item.sku} style={{display:'flex',gap:12,alignItems:'center'}}>
        {item.image?<img src={item.image} alt={pick(item.title,lang)} width={64} height={64} style={{width:64,height:64,objectFit:'cover',borderRadius:10,background:'#f5f3ee'}}/>:<span style={{width:64,height:64,borderRadius:10,background:'#f5f3ee'}}/>}
        <span style={{display:'grid',gap:2}}><strong>{pick(item.title,lang)}</strong>
          <small>{[pick(item.color,lang),item.size?t.size[lang]+' '+item.size:'',t.qty[lang]+' '+item.quantity].filter(Boolean).join(' · ')}</small></span>
      </li>)}
    </ul>

    <div style={{display:'flex',flexWrap:'wrap',gap:'4px 16px',padding:'10px 12px',borderRadius:12,background:'#faf8f1'}}>
      <strong>{t.total[lang]} : {mad(order.total,lang)}</strong>
      <span>{t.delivery[lang]} : {order.shipping===0?t.free[lang]:mad(order.shipping,lang)}</span>
      <span>{t.cod[lang]}</span>
    </div>

    {(order.carrier_name||order.tracking_number)&&<div style={{display:'grid',gap:4}}>
      {order.carrier_name&&<span>{t.carrier[lang]} : <strong>{order.carrier_name}</strong></span>}
      {order.tracking_number&&<span>{t.shipment[lang]} : <bdi dir="ltr">{order.tracking_number}</bdi></span>}
      {order.carrier_tracking_url&&<a href={order.carrier_tracking_url} target="_blank" rel="noopener noreferrer nofollow" style={{color:'#34452e',fontWeight:700}}>{t.follow[lang]} ↗</a>}
    </div>}

    <section aria-label={t.steps[lang]}>
      <ol style={{listStyle:'none',padding:0,margin:0,display:'grid',gap:0}}>
        {steps.map((step,index)=>{
          const done=step.state!=='todo',stopped=step.state==='stopped'
          const dot=stopped?'#a33b30':done?'#34452e':'#d6d3cb'
          return <li key={step.key+index} aria-current={step.state==='current'||stopped?'step':undefined} style={{display:'grid',gridTemplateColumns:'28px 1fr',gap:12,minHeight:46}}>
            <span aria-hidden="true" style={{display:'grid',justifyItems:'center',gridTemplateRows:'24px 1fr'}}>
              <span style={{width:24,height:24,borderRadius:'50%',display:'grid',placeItems:'center',background:done?dot:'#fff',border:'2px solid '+dot,color:'#fff',fontSize:13,fontWeight:700}}>{stopped?'!':step.state==='done'?'✓':''}</span>
              {index<steps.length-1&&<span style={{width:2,background:steps[index+1].state==='todo'?'#e7e3d8':dot}}/>}
            </span>
            <span style={{paddingBottom:12,color:done?'#1f2a1c':'#8a8f84'}}>
              <span style={{fontWeight:step.state==='current'||stopped?800:done?600:400}}>{stageLabels[step.key][lang]}</span>
              {step.at&&<small style={{display:'block',color:'#666b60'}}>{when(step.at,lang)}</small>}
            </span>
          </li>})}
      </ol>
    </section>

    <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
      <Copy value={order.tracking_code} lang={lang}/>
      {support&&<a className="button" style={{background:'#15803d',color:'#fff',minHeight:40,padding:'8px 14px'}} target="_blank" rel="noopener noreferrer"
        href={'https://wa.me/'+support+'?text='+encodeURIComponent('MIPS STORE · '+order.tracking_code)}>{t.help[lang]}</a>}
    </div>
  </article>
}

/** Public order tracking: tracking number (or order reference) + phone, then every order of that phone. */
export function OrderTracker({lang,support,initialCode=''}:{lang:TrackLang;support?:string;initialCode?:string}){
  const [mode,setMode]=useState<'code'|'phone'>('code')
  const [code,setCode]=useState(initialCode)
  const [phone,setPhone]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [orders,setOrders]=useState<TrackedOrder[]|null>(null)

  async function search(){
    const value=code.trim()
    if(!isTrackingCode(value)&&!isOrderReference(value)){setMessage(t.invalid[lang]);return}
    setBusy(true);setMessage('')
    try{
      const result=await commerce({action:'track',phone,...(isTrackingCode(value)?{code:value.toUpperCase()}:{id:value.toLowerCase()})})
      setOrders(Array.isArray(result.orders)?result.orders:[])
    }catch(error){
      const reason=error instanceof Error?error.message:''
      setOrders(null)
      setMessage(reason==='missing'?t.missing[lang]:reason==='rate_limited'?t.limited[lang]:reason==='invalid'?t.invalid[lang]:t.error[lang])
    }finally{setBusy(false)}
  }

  const tab=(value:'code'|'phone')=>({role:'tab' as const,'aria-selected':mode===value,type:'button' as const,onClick:()=>setMode(value),
    style:{flex:1,minHeight:44,border:0,borderRadius:10,fontWeight:700,cursor:'pointer',background:mode===value?'#34452e':'transparent',color:mode===value?'#fff':'#34452e'}})

  return <div className="panel stack order-tracking" style={{display:'grid',gap:16}}>
    <div role="tablist" style={{display:'flex',gap:4,padding:4,borderRadius:12,background:'#efece3'}}>
      <button {...tab('code')}>{t.byCode[lang]}</button>
      <button {...tab('phone')}>{t.byPhone[lang]}</button>
    </div>

    {mode==='code'?<form className="stack" style={{display:'grid',gap:12}} onSubmit={event=>{event.preventDefault();void search()}}>
      <p className="tracking-hint">{t.hint[lang]}</p>
      <label>{t.code[lang]}<input name="code" value={code} onChange={event=>setCode(event.target.value)} dir="ltr" maxLength={40} autoComplete="off" autoCapitalize="characters" placeholder="MIPS-2026-000001" required/></label>
      <label>{t.phone[lang]}<input name="phone" type="tel" value={phone} onChange={event=>setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" maxLength={25} placeholder="06 00 00 00 00" required/></label>
      <button className="button tracking-submit" disabled={busy}>{busy?t.searching[lang]:t.submit[lang]}</button>
    </form>:<div style={{display:'grid',gap:12}}>
      <label style={{display:'grid',gap:6,fontWeight:650}}>{t.phone[lang]}<input type="tel" value={phone} onChange={event=>setPhone(event.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" maxLength={25} placeholder="06 00 00 00 00"/></label>
      <div role="note" style={{padding:'12px 14px',borderRadius:12,background:'#fff8e8',border:'1px solid #f0dfb5',display:'grid',gap:6}}>
        <strong>{t.otpTitle[lang]}</strong><span style={{fontSize:14,lineHeight:1.6}}>{t.otpText[lang]}</span>
      </div>
      <button type="button" className="button tracking-submit" onClick={()=>setMode('code')}>{t.useCode[lang]}</button>
      {support&&<a href={'https://wa.me/'+support+'?text='+encodeURIComponent('MIPS STORE · '+t.lost[lang])} target="_blank" rel="noopener noreferrer" style={{textAlign:'center',color:'#166534',fontWeight:600}}>{t.lost[lang]}</a>}
    </div>}

    <div role="status" aria-live="polite" style={{display:'grid',gap:14}}>
      {message&&<strong style={{display:'block',padding:'.9rem 1rem',border:'1px solid #f0c9c4',borderRadius:10,background:'#fff5f4',color:'#8a2f25'}}>{message}</strong>}
      {orders&&<>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
          <strong>{orders.length} {t.found[lang]}</strong>
          <button type="button" className="button secondary" style={{minHeight:36,padding:'6px 12px'}} disabled={busy} onClick={()=>void search()}>↻ {t.refresh[lang]}</button>
        </div>
        {orders.map(order=><OrderCard key={order.id} order={order} lang={lang} support={support}/>)}
      </>}
    </div>
  </div>
}
