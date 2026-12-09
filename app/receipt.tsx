import Link from 'next/link'
import {redirect} from 'next/navigation'
import {checkoutCopy} from '@/lib/checkout'
import {Tracking} from './components'
import {orderLabel} from '@/lib/orders'
import {money,tr,words,type Contact,type Lang} from '@/lib/content'
import {readReceipt} from '@/lib/receipt'

export async function Receipt({lang,contact}:{lang:Lang;contact:Contact}){
  const receipt=await readReceipt()
  if(!receipt)redirect('/'+lang+'/shop')

  return <section className="panel stack order-thanks" aria-labelledby="receipt-title">
    <img className="receipt-logo" src="/assets/mips-logo-transparent.png" alt="MIPS STORE" width="220"/>
    <span className="thanks-check" aria-hidden="true">✓</span>
    <h1 id="receipt-title">{checkoutCopy.receipt[lang]}</h1>
    <p>{checkoutCopy.recorded[lang]}</p>
    <section className="panel stack" aria-label={tr('Informations de commande','معلومات الطلب','Order details')[lang]}>
      <p><strong>{words.ref[lang]}</strong><br/><bdi style={{overflowWrap:'anywhere'}}>{receipt.id}</bdi></p>
      <p>{tr('Client','الزبون','Customer')[lang]} : <strong>{receipt.customer}</strong></p>
      <p>{tr('Téléphone','الهاتف','Phone')[lang]} : <bdi>{receipt.phone}</bdi></p>
      <p>{tr('Conservez votre référence et votre téléphone pour suivre votre commande.','احتفظ برقم الطلب ورقم الهاتف لتتبع طلبك.','Keep your order reference and phone number to track your order.')[lang]}</p>
      <Link className="button secondary" href={'/'+lang+'/tracking'}>{words.track[lang]}</Link>
    </section>
    <ul className="receipt-items">
      {receipt.order_items.map(({quantity,product_snapshot:item},index)=><li key={index}>
        {item.image&&<img src={item.image} width="88" height="88" alt={item.title[lang]}/>}
        <span><strong>{item.title[lang]}</strong><br/>{item.color[lang]} · {words.size[lang]} {item.size} · {words.qty[lang]} {quantity}</span>
      </li>)}
    </ul>
    <strong>{words.total[lang]} · {money(receipt.total,lang)}</strong>
    {receipt.discount>0&&<p>{tr('Réduction','الخصم','Discount')[lang]} · {money(receipt.discount,lang)}</p>}
    <p>{words.delivery[lang]} · {money(receipt.shipping,lang)}<br/>{words.cod[lang]}</p>
    <section className="stack" aria-label={words.track[lang]}>
      <h2>{words.track[lang]}</h2>
      <p>{orderLabel(receipt.status)[lang]}</p>
      <Tracking lang={lang} initialId={receipt.id}/>
    </section>
    <div className="receipt-actions">
      <Link className="button" href={'/'+lang}>{checkoutCopy.continue[lang]}</Link>
      <a className="button secondary" href={'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent('MIPS STORE · '+receipt.id)}>WhatsApp</a>
    </div>
  </section>
}
