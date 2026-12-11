'use client'
import {useState} from 'react'
import {customerMessage,kindForStatus,kindLabels,messageKinds,whatsappLink,type MessageKind,type MessageOrder,type MessageTemplates,type MsgLang} from '@/lib/whatsapp-messages'

const labels={
  confirm:{fr:'Envoyer la confirmation via WhatsApp',ar:'إرسال تأكيد الطلب عبر WhatsApp',en:'Send order confirmation via WhatsApp'},
  messages:{fr:'Messages prêts',ar:'رسائل جاهزة',en:'Ready messages'},
  language:{fr:'Langue du message',ar:'لغة الرسالة',en:'Message language'},
  preview:{fr:'Aperçu',ar:'معاينة',en:'Preview'},
  copy:{fr:'Copier le message',ar:'نسخ الرسالة',en:'Copy message'},
  code:{fr:'Copier le n° de suivi',ar:'نسخ رقم التتبع',en:'Copy tracking no.'},
  done:{fr:'Copié',ar:'تم النسخ',en:'Copied'},
  invalid:{fr:'Numéro WhatsApp invalide : copiez le message.',ar:'رقم واتساب غير صالح: انسخ الرسالة.',en:'Invalid WhatsApp number: copy the message.'},
  suggested:{fr:'suggéré',ar:'مقترح',en:'suggested'},
}
const langs:{key:MsgLang;label:string}[]=[{key:'ar',label:'العربية'},{key:'fr',label:'Français'},{key:'en',label:'English'}]
const green={background:'#08783e',color:'#fff',textDecoration:'none'} as const

/**
 * Admin: opens WhatsApp (Business app or Web) on the customer's number with a ready message.
 * Free wa.me links only — the admin just presses Send.
 */
export function OrderShare({lang,phone,order,status,site,templates}:{lang:MsgLang;phone:string|null;order:MessageOrder;status:string;site:string;templates?:MessageTemplates|null}){
  const suggested=kindForStatus(status)
  const [kind,setKind]=useState<MessageKind>(suggested)
  const [language,setLanguage]=useState<MsgLang>(lang)
  const [copied,setCopied]=useState('')
  const url=site.replace(/\/$/,'')+'/'+language+'/tracking?code='+encodeURIComponent(order.tracking_code)
  const text=(value:MessageKind)=>customerMessage(value,language,order,url,templates)
  const copy=async(key:string,value:string)=>{try{await navigator.clipboard.writeText(value);setCopied(key);setTimeout(()=>setCopied(''),2000)}catch{setCopied('')}}

  return <div style={{display:'grid',gap:8,marginBlock:8}}>
    {phone?<a className="admin-primary-button" style={{...green,justifySelf:'start'}} target="_blank" rel="noopener noreferrer"
      href={whatsappLink(phone,text('received'))}>✓ {labels.confirm[lang]}</a>
      :<small role="alert" style={{color:'#a33b30'}}>{labels.invalid[lang]}</small>}
    <details>
      <summary style={{cursor:'pointer',fontWeight:700}}>{labels.messages[lang]}</summary>
      <div style={{display:'grid',gap:8,marginTop:8}}>
        <div role="group" aria-label={labels.language[lang]} style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          {langs.map(item=><button key={item.key} type="button" aria-pressed={language===item.key} onClick={()=>setLanguage(item.key)}
            style={{padding:'4px 10px',borderRadius:999,border:'1px solid #c9ccd1',background:language===item.key?'#1f2937':'#fff',color:language===item.key?'#fff':'#1f2937',cursor:'pointer'}}>{item.label}</button>)}
        </div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {messageKinds.map(value=><button key={value} type="button" aria-pressed={kind===value} onClick={()=>setKind(value)}
            className={'admin-status status-'+({received:'new',confirmed:'confirmed',tracking:'confirmed',preparing:'confirmed',shipped:'shipped',delivered:'delivered',cancelled:'cancelled'} as const)[value]}
            style={{border:kind===value?'2px solid currentColor':'1px solid currentColor',padding:'6px 10px',borderRadius:8,cursor:'pointer',fontWeight:kind===value?800:500}}>
            {kindLabels[value][lang]}{value===suggested?' · '+labels.suggested[lang]:''}</button>)}
        </div>
        <label style={{display:'grid',gap:4}}><small>{labels.preview[lang]}</small>
          <textarea readOnly value={text(kind)} rows={9} dir={language==='ar'?'rtl':'ltr'} style={{width:'100%',fontSize:13,resize:'vertical'}}/></label>
        <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
          {phone&&<a className="admin-primary-button" style={green} target="_blank" rel="noopener noreferrer" href={whatsappLink(phone,text(kind))}>WhatsApp · {kindLabels[kind][lang]}</a>}
          <button type="button" className="admin-primary-button" onClick={()=>void copy('message',text(kind))}>{copied==='message'?'✓ '+labels.done[lang]:labels.copy[lang]}</button>
          <button type="button" className="admin-primary-button" onClick={()=>void copy('code',order.tracking_code)}>{copied==='code'?'✓ '+labels.done[lang]:labels.code[lang]}</button>
        </div>
      </div>
    </details>
  </div>
}
