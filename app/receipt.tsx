import Link from 'next/link'
import {redirect} from 'next/navigation'
import {checkoutCopy} from '@/lib/checkout'
import {CopyOrderReference} from './components'
import {CopyTrackingCode,CopyTrackingLink} from './copy-tracking-code'
import {money,tr,words,type Contact,type Lang} from '@/lib/content'
import {readReceipt} from '@/lib/receipt'
import {PurchaseEvent} from './tracking'
import {orderConfirmationMessage,whatsappLink} from '@/lib/whatsapp-messages'
import {storefront} from '@/lib/db'

export async function Receipt({lang,contact}:{lang:Lang;contact:Contact}){
  const receipt=await readReceipt()
  if(!receipt)redirect('/'+lang)
  // Official links only (never a preview or old store address), built from the configured site URL.
  const site=(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')
  const productOf=new Map((await storefront()).variants.map(variant=>[variant.sku,variant.product]))
  const trackUrl=receipt.tracking_code?site+'/'+lang+'/tracking?code='+encodeURIComponent(receipt.tracking_code):null
  const confirmation=whatsappLink(contact.whatsapp,orderConfirmationMessage(lang,{...receipt,items:receipt.order_items.map(line=>({title:line.product_snapshot.title,color:line.product_snapshot.color,
    size:line.product_snapshot.size,quantity:line.quantity,url:productOf.get(line.sku)?site+'/'+lang+'/product/'+productOf.get(line.sku):null}))},trackUrl))

  return <main style={{minHeight:"100dvh",display:"grid",placeItems:"center",padding:"24px 16px",background:"#FAF8F1",color:"#141413",fontFamily:"system-ui,-apple-system,Segoe UI,Arial,sans-serif"}}><section style={{display:"grid",gap:16,width:"100%",maxWidth:560,boxSizing:"border-box",background:"white",borderRadius:24,padding:"28px 20px",textAlign:"center",border:"1px solid #e7e5e4",boxShadow:"0 12px 40px #00000008"}} aria-labelledby="receipt-title">
    <img style={{margin:"0 auto",maxWidth:"65%",height:"auto"}} className="receipt-logo" src="/assets/mips-logo-transparent.webp" alt="MIPS STORE" width="220"/>
    <div aria-hidden="true" style={{position:"relative",margin:"12px auto",width:150,height:90,display:"grid",placeItems:"center"}}>{Array.from({length:18},(_,i)=><span key={i} style={{position:"absolute",left:75+Math.cos(i*2.4)*(42+i%3*12),top:45+Math.sin(i*2.4)*(28+i%3*7),width:6,height:10,borderRadius:2,background:["#22c55e","#fbbf24","#60a5fa","#f472b6"][i%4],transform:`rotate(${i*37}deg)`}}/>)}<span style={{zIndex:1,background:"#dcfce7",color:"#15803d",borderRadius:"50%",width:64,height:64,display:"grid",placeItems:"center",fontSize:38}}>✓</span></div>
    <h1 id="receipt-title" style={{margin:0,fontFamily:"Georgia,serif",fontWeight:500,fontSize:"clamp(28px,6vw,38px)"}}>{checkoutCopy.receipt[lang]}</h1>
    <p>{checkoutCopy.recorded[lang]}</p>
    <section style={{display:"grid",gap:12,padding:16,border:"1px solid #e7e5e4",borderRadius:16,background:"#fafaf9"}} aria-label={tr('Informations de commande','معلومات الطلب','Order details')[lang]}>
      {receipt.tracking_code&&<div data-testid="receipt-tracking-code" style={{display:"grid",gap:8,justifyItems:"center",padding:"12px",borderRadius:12,background:"#fff",border:"1px dashed #c9bfa6"}}>
        <span>{tr('Numéro de suivi','رقم التتبع','Tracking number')[lang]}</span>
        <strong dir="ltr" style={{fontSize:22,letterSpacing:.5}}>{receipt.tracking_code}</strong>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center"}}><CopyTrackingCode code={receipt.tracking_code} lang={lang}/><CopyTrackingLink path={'/'+lang+'/tracking?code='+encodeURIComponent(receipt.tracking_code)} lang={lang}/></div>
      </div>}
      <p><strong>{words.ref[lang]}</strong><br/><bdi style={{overflowWrap:'anywhere'}}>{receipt.id}</bdi><CopyOrderReference id={receipt.id} lang={lang}/></p>
      <p>{tr('Client','الزبون','Customer')[lang]} : <strong>{receipt.customer}</strong></p>
      <p>{tr('Téléphone','الهاتف','Phone')[lang]} : <bdi>{receipt.phone}</bdi></p>
      <p>{tr('Conservez votre numéro de suivi et votre téléphone pour suivre votre commande.','احتفظ برقم التتبع ورقم الهاتف لتتبع طلبك.','Keep your tracking number and phone number to track your order.')[lang]}</p>
      <Link className="button secondary" href={'/'+lang+'/tracking'+(receipt.tracking_code?'?code='+encodeURIComponent(receipt.tracking_code):'')}>{words.track[lang]}</Link>
    </section>
    <PurchaseEvent orderId={receipt.id} value={receipt.total} items={receipt.order_items.map(line=>({id:line.sku,quantity:line.quantity,price:line.price,name:line.product_snapshot.title.fr}))}/>
    <ul style={{listStyle:"none",padding:0,margin:0,display:"grid",gap:12,textAlign:"start"}}>
      {receipt.order_items.map(({quantity,product_snapshot:item},index)=><li key={index} style={{display:"flex",alignItems:"center",gap:12,padding:12,border:"1px solid #e7e5e4",borderRadius:12}}>
        {item.image&&<img src={item.image} width="88" height="88" alt={item.title[lang]}/>}
        <span><strong>{item.title[lang]}</strong><br/>{item.color[lang]} · {words.size[lang]} {item.size} · {words.qty[lang]} {quantity}</span>
      </li>)}
    </ul>
    <dl data-testid="receipt-totals" style={{display:"grid",gridTemplateColumns:"1fr auto",gap:"6px 16px",margin:0,textAlign:"start",padding:"12px 16px",borderRadius:12,background:"#fafaf9",border:"1px solid #e7e5e4"}}>
      <dt>{tr('Sous-total','المجموع الفرعي','Subtotal')[lang]}</dt><dd style={{margin:0}}>{money(receipt.subtotal??receipt.total,lang)}</dd>
      {receipt.discount>0&&<><dt style={{color:"#2F6B3A"}}>{receipt.offer_code?tr('Remise offre packs','تخفيض عرض الأزواج','Pack offer discount')[lang]:tr('Remise','تخفيض','Discount')[lang]}</dt><dd style={{margin:0,color:"#2F6B3A"}}>−{money(receipt.discount,lang)}</dd></>}
      <dt>{words.delivery[lang]}</dt><dd style={{margin:0}}>{receipt.shipping===0?tr('Gratuite','مجاني','Free')[lang]:money(receipt.shipping,lang)}</dd>
      <dt style={{fontWeight:800}}>{words.total[lang]}</dt><dd style={{margin:0,fontWeight:800}}>{money(receipt.total,lang)}</dd>
    </dl>
    <p>{words.cod[lang]}</p>
    <ol data-testid="receipt-steps" style={{listStyle:"none",margin:0,padding:0,display:"grid",gap:10,textAlign:"start"}} aria-label={tr('Prochaines étapes','الخطوات القادمة','Next steps')[lang]}>
      {[tr('Confirmation : notre équipe vous appelle ou vous écrit sur WhatsApp.','التأكيد: يتصل بك فريقنا أو يراسلك عبر واتساب.','Confirmation: our team calls you or writes on WhatsApp.'),
        tr('Préparation et expédition de votre commande, avec son numéro de suivi.','تحضير طلبك وشحنه مع رقم التتبع.','Your order is prepared and shipped, with its tracking number.'),
        tr('Livraison gratuite : vous payez à la réception.','توصيل مجاني: تدفع عند الاستلام.','Free delivery: you pay on arrival.')].map((step,index)=><li key={index} style={{display:"flex",gap:12,alignItems:"center",padding:"10px 12px",borderRadius:12,background:"#fff",border:"1px solid #E6DFCE"}}>
        <span aria-hidden="true" style={{flex:"0 0 28px",height:28,borderRadius:"50%",background:"#141413",color:"#FAF8F1",display:"grid",placeItems:"center",fontWeight:700,fontSize:13}}>{index+1}</span><span>{step[lang]}</span></li>)}
    </ol>
    <div className="receipt-actions">
      <a className="button" data-testid="receipt-whatsapp" style={{background:"#15803d",color:"white"}} target="_blank" rel="noopener noreferrer" href={confirmation}>{tr('Confirmer ma commande sur WhatsApp','تأكيد طلبي عبر واتساب','Confirm my order on WhatsApp')[lang]}</a>
      <Link className="button secondary" href={'/'+lang}>{tr('Retour à la boutique','العودة إلى المتجر','Back to the shop')[lang]}</Link>
    </div>
  </section></main>
}
