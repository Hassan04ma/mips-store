'use client'
import {useId,useState} from 'react'

/** Password input with a show / hide button (labels in the store language). */
export function PasswordField({label,lang,autoComplete,minLength=12}:{label:string;lang:'fr'|'ar'|'en';autoComplete:string;minLength?:number}){
  const [visible,setVisible]=useState(false)
  const id=useId()
  return <div className="acct-password">
    <label htmlFor={id}>{label}</label>
    <span className="acct-password-box">
      <input id={id} name="password" type={visible?'text':'password'} minLength={minLength} maxLength={128} autoComplete={autoComplete} required/>
      <button type="button" onClick={()=>setVisible(value=>!value)} aria-pressed={visible} aria-controls={id} data-testid="password-toggle">
        {visible?{fr:'Masquer',ar:'إخفاء',en:'Hide'}[lang]:{fr:'Afficher',ar:'إظهار',en:'Show'}[lang]}
      </button>
    </span>
  </div>
}
