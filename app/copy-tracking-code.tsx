'use client'
import {useState} from 'react'

const labels={copy:{fr:'Copier le numéro de suivi',ar:'نسخ رقم التتبع',en:'Copy tracking number'},done:{fr:'Copié',ar:'تم النسخ',en:'Copied'}}

export function CopyTrackingCode({code,lang}:{code:string;lang:'fr'|'ar'|'en'}){
  const [copied,setCopied]=useState(false)
  return <button type="button" className="button secondary" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true)}catch{setCopied(false)}}}>
    {copied?'✓ '+labels.done[lang]:labels.copy[lang]}
  </button>
}

const linkLabels={copy:{fr:'Copier le lien de suivi',ar:'نسخ رابط التتبع',en:'Copy tracking link'},done:{fr:'Lien copié',ar:'تم نسخ الرابط',en:'Link copied'}}
export function CopyTrackingLink({path,lang}:{path:string;lang:'fr'|'ar'|'en'}){
  const [copied,setCopied]=useState(false)
  return <button type="button" className="button secondary" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(path,location.origin).toString());setCopied(true)}catch{setCopied(false)}}}>
    {copied?'✓ '+linkLabels.done[lang]:linkLabels.copy[lang]}
  </button>
}
