'use client'
import {useState} from 'react'

const labels={
  send:{fr:'Envoyer le suivi (WhatsApp)',ar:'إرسال التتبع (واتساب)',en:'Send tracking (WhatsApp)'},
  copy:{fr:'Copier le message',ar:'نسخ الرسالة',en:'Copy message'},
  code:{fr:'Copier le n° de suivi',ar:'نسخ رقم التتبع',en:'Copy tracking no.'},
  done:{fr:'Copié',ar:'تم النسخ',en:'Copied'},
}

/** Admin: ready-made WhatsApp tracking message for the customer, with copy buttons. */
export function OrderShare({lang,phone,message,code}:{lang:'fr'|'ar'|'en';phone:string|null;message:string;code:string}){
  const [copied,setCopied]=useState('')
  const copy=async(key:string,value:string)=>{try{await navigator.clipboard.writeText(value);setCopied(key);setTimeout(()=>setCopied(''),2000)}catch{setCopied('')}}
  return <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBlock:8}}>
    {phone&&<a className="admin-primary-button" style={{background:'#08783e',color:'#fff',textDecoration:'none'}} target="_blank" rel="noopener noreferrer"
      href={'https://wa.me/'+phone+'?text='+encodeURIComponent(message)}>{labels.send[lang]}</a>}
    <button type="button" className="admin-primary-button" onClick={()=>void copy('message',message)}>{copied==='message'?'✓ '+labels.done[lang]:labels.copy[lang]}</button>
    <button type="button" className="admin-primary-button" onClick={()=>void copy('code',code)}>{copied==='code'?'✓ '+labels.done[lang]:labels.code[lang]}</button>
  </div>
}
