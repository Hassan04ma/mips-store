'use client'
import Link from 'next/link'
import {useState} from 'react'
import {isVideo, money, words, type Lang, type Product, type Variant} from '@/lib/content'

const copy = {
  fr: ['Le sabot Signature', 'Choisissez votre couleur', 'Choisir ma pointure', 'Livraison gratuite au Maroc'],
  ar: ['صابو سيغنتشر', 'اختار اللون ديالك', 'اختار المقاس ديالي', 'التوصيل مجاني فالمغرب'],
  en: ['The Signature clog', 'Choose your colour', 'Choose my size', 'Free delivery in Morocco'],
}

export function SignatureOffer({products,variants,lang}:{products:Product[];variants:Variant[];lang:Lang}) {
  const [selected,setSelected] = useState('')
  const product = products.find(p=>p.slug===selected) ?? products[0]
  if (!product) return null
  const [title,colour,choose,delivery] = copy[lang]
  const options = variants.filter(v=>v.product===product.slug)
  const photo = product.media.find(src=>!isVideo(src))
  const price = options.length ? Math.min(...options.map(v=>v.price)) : null
  return <section className="signature-offer wrap" id="signature">
    {photo && <img src={photo} alt={product.title[lang]} loading="lazy" width="800" height="800"/>}
    <div className="stack"><p className="eyebrow">MIPS STORE</p><h2>{title}</h2>
      <p>{product.description[lang]}</p>
      {price!==null && <strong className="signature-price">{money(price,lang)}</strong>}
      <p>{delivery} · {words.cod[lang]}</p>
      <fieldset><legend>{colour}</legend><div className="swatches">{products.map(p=>
        <button key={p.slug} type="button" aria-pressed={p.slug===product.slug} onClick={()=>setSelected(p.slug)}>
          <span className="swatch-dot" data-color={p.slug}/>{p.title[lang].split(' · ').at(-1)}
        </button>)}</div></fieldset>
      <Link className="button" href={'/'+lang+'/product/'+product.slug}>{choose}</Link>
    </div>
  </section>
}
