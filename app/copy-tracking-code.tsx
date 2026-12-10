'use client'
import {useState} from 'react'

const labels={copy:{fr:'Copier le numéro de suivi',ar:'نسخ رقم التتبع',en:'Copy tracking number'},done:{fr:'Copié',ar:'تم النسخ',en:'Copied'}}

export function CopyTrackingCode({code,lang}:{code:string;lang:'fr'|'ar'|'en'}){
  const [copied,setCopied]=useState(false)
  return <button type="button" className="button secondary" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true)}catch{setCopied(false)}}}>
    {copied?'✓ '+labels.done[lang]:labels.copy[lang]}
  </button>
}
