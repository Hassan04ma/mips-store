'use client'
import {useParams} from 'next/navigation'
import {StatusPage,retryLabel} from '@/app/error-ui/status-page'
export default function Error({reset}:{error:Error&{digest?:string};reset:()=>void}){
  const value=useParams<{lang?:string}>()?.lang
  const lang=value==='ar'||value==='en'?value:'fr'
  return <StatusPage code={500} lang={lang} action={<button type="button" onClick={reset} style={{minHeight:46,padding:'0 22px',borderRadius:999,fontWeight:700,fontSize:14,border:'1px solid #141413',background:'#fff',cursor:'pointer'}}>{retryLabel[lang]}</button>}/>
}
