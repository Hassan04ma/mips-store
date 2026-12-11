import type {CSSProperties,ReactNode} from 'react'
type Lang='fr'|'ar'|'en'
const copy={
  404:{title:{fr:'Page introuvable',ar:'الصفحة غير موجودة',en:'Page not found'},
    text:{fr:'Cette page n’existe pas ou a été déplacée. Nos modèles vous attendent dans la boutique.',ar:'هذه الصفحة غير موجودة أو تم نقلها. موديلاتنا في انتظارك داخل المتجر.',en:'This page does not exist or has moved. Our models are waiting for you in the shop.'}},
  500:{title:{fr:'Un incident est survenu',ar:'حدث خطأ مؤقت',en:'Something went wrong'},
    text:{fr:'Votre panier est conservé. Réessayez dans un instant ou écrivez-nous sur WhatsApp.',ar:'سلتك محفوظة. أعد المحاولة بعد لحظة أو راسلنا عبر واتساب.',en:'Your cart is safe. Try again in a moment or message us on WhatsApp.'}},
  shop:{fr:'Retour à la boutique',ar:'العودة إلى المتجر',en:'Back to the shop'},
  track:{fr:'Suivre ma commande',ar:'تتبع طلبي',en:'Track my order'},
  retry:{fr:'Réessayer',ar:'إعادة المحاولة',en:'Try again'},
}
const button:CSSProperties={display:'inline-flex',alignItems:'center',justifyContent:'center',minHeight:46,padding:'0 22px',borderRadius:999,fontWeight:700,fontSize:14,textDecoration:'none',border:'1px solid #141413',cursor:'pointer'}
export function StatusPage({code,lang,action}:{code:404|500;lang:Lang;action?:ReactNode}){
  const text=copy[code]
  return <main dir={lang==='ar'?'rtl':'ltr'} lang={lang} data-testid={'status-'+code} style={{minHeight:'100dvh',display:'grid',placeItems:'center',padding:'32px 18px',background:'#FAF8F1',color:'#141413',fontFamily:'system-ui,-apple-system,Segoe UI,Arial,sans-serif'}}>
    <section style={{display:'grid',gap:18,justifyItems:'center',textAlign:'center',maxWidth:520}}>
      <a href={'/'+lang} aria-label="MIPS STORE"><img src="/assets/mips-logo-transparent.webp" alt="MIPS STORE" width={160} height={54} style={{height:'auto'}}/></a>
      <p style={{margin:0,fontFamily:'Georgia,serif',fontSize:72,lineHeight:1,color:'#B8892F'}}>{code}</p>
      <h1 style={{margin:0,fontFamily:'Georgia,serif',fontWeight:500,fontSize:'clamp(26px,5vw,36px)'}}>{text.title[lang]}</h1>
      <p style={{margin:0,color:'#5C574F',lineHeight:1.6}}>{text.text[lang]}</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:10,justifyContent:'center'}}>
        {action}
        <a href={'/'+lang} style={{...button,background:'#141413',color:'#FAF8F1'}}>{copy.shop[lang]}</a>
        <a href={'/'+lang+'/tracking'} style={{...button,background:'#fff',color:'#141413'}}>{copy.track[lang]}</a>
        <a href="https://wa.me/212663368805" target="_blank" rel="noopener noreferrer" style={{...button,background:'#25D366',borderColor:'#25D366',color:'#fff'}}>WhatsApp</a>
      </div>
    </section>
  </main>
}
export const retryLabel=copy.retry
