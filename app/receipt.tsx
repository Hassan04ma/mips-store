import Link from 'next/link'
import {redirect} from 'next/navigation'
import {checkoutCopy} from '@/lib/checkout'
import {money,words,type Contact,type Lang} from '@/lib/content'
import {readReceipt} from '@/lib/receipt'

export async function Receipt({lang,contact}:{lang:Lang;contact:Contact}){
  const receipt=await readReceipt()
  if(!receipt)redirect('/'+lang+'/shop')

  return <section className="panel stack order-thanks" aria-labelledby="receipt-title">
    <img className="receipt-logo" src="/assets/mips-logo-transparent.png" alt="MIPS STORE" width="220"/>
    <span className="thanks-check" aria-hidden="true">✓</span>
    <h1 id="receipt-title">{checkoutCopy.receipt[lang]}</h1>
    <p>{checkoutCopy.recorded[lang]}</p>
    <p>{words.ref[lang]} <bdi>{receipt.id}</bdi></p>
    <ul className="receipt-items">
      {receipt.order_items.map(({quantity,product_snapshot:item},index)=><li key={index}>
        {item.image&&<img src={item.image} width="88" height="88" alt={item.title[lang]}/>}
        <span><strong>{item.title[lang]}</strong><br/>{item.color[lang]} · {words.size[lang]} {item.size} · {words.qty[lang]} {quantity}</span>
      </li>)}
    </ul>
    <strong>{words.total[lang]} · {money(receipt.total,lang)}</strong>
    <p>{checkoutCopy.delivery[lang]}<br/>{words.cod[lang]}</p>
    <div className="receipt-actions">
      <Link className="button" href={'/'+lang+'/shop'}>{checkoutCopy.continue[lang]}</Link>
      <a className="button secondary" href={'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent('MIPS STORE · '+receipt.id)}>WhatsApp</a>
    </div>
  </section>
}
