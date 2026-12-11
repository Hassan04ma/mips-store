import Link from 'next/link'
import type {Contact,Lang} from '@/lib/content'
import {words} from '@/lib/content'
import {labels,pages} from '@/lib/experience'
import {refinements, type FaqEntry} from '@/lib/refinement'
import {Icon} from './components'

type Review={id:string;rating:number;body:string;created_at:string;photo_path?:string|null}
export function ReviewSection({items,lang,product}:{items:Review[];lang:Lang;product?:string}){
  return <section className="reviews-section" aria-labelledby="review-heading">
    <div className="section-head"><h2 id="review-heading">{labels.reviews[lang]}</h2>{product&&<Link href={'/'+lang+'/account?review='+product}>{labels.review[lang]}</Link>}</div>
    {!items.length?<div className="review-empty"><Icon name="chat"/><p>{refinements.noReviews[lang]}</p></div>:
      <div className="review-grid">{items.map(row=><article key={row.id} className="review-card">
        <div className="review-meta"><span className="review-stars" aria-label={labels.rating[lang]+' '+row.rating+'/5'}>{'★'.repeat(row.rating)}<span>{'☆'.repeat(5-row.rating)}</span></span>
        <time dateTime={row.created_at}>{new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'Africa/Casablanca'}).format(new Date(row.created_at))}</time></div>
        <p className="verified-purchase">✓ {refinements.verified[lang]}</p>
        <p>{row.body}</p>{row.photo_path&&<a href={'/api/review-photo/'+row.id}><img src={'/api/review-photo/'+row.id} width="110" height="110" loading="lazy" alt={refinements.reviewPhoto[lang]}/></a>}
      </article>)}</div>}
  </section>
}
export function Faq({items,lang,heading=true}:{items:FaqEntry[];lang:Lang;heading?:boolean}){
  return <section className="faq-section" aria-label={pages.find(p=>p.slug==='faq')!.title[lang]}>
    {heading&&<h2>{pages.find(p=>p.slug==='faq')!.title[lang]}</h2>}
    <div>{items.map((item,i)=><details key={i}><summary>{item.question[lang]}<span aria-hidden="true">+</span></summary><p>{item.answer[lang]}</p></details>)}</div>
  </section>
}
export function Benefits({lang}:{lang:Lang}){
  const items=[['bag',words.cod[lang]],['truck',refinements.dispatch[lang]],['chat',refinements.service[lang]]] as const
  return <section className="benefits" aria-label="MIPS STORE">{items.map(([icon,title])=><div key={icon}><Icon name={icon}/><strong>{title}</strong></div>)}</section>
}
export function Footer({lang,contact}:{lang:Lang;contact:Contact}){
  const base='/'+lang
  const p=(slug:string)=>pages.find(page=>page.slug===slug)!
  const links=(slugs:string[])=>slugs.map(slug=><Link key={slug} href={base+'/pages/'+slug}>{p(slug).title[lang]}</Link>)
  const groups=[
    {title:refinements.shopping[lang],items:<><Link href={base+'/shop'}>{words.shop[lang]}</Link><Link href={base+'/categories'}>{words.categories[lang]}</Link><Link href={base+'/offers'}>{words.offers[lang]}</Link>{links(['size-guide','about'])}</>},
    {title:refinements.customer[lang],items:<><Link href={base+'/tracking'}>{words.track[lang]}</Link>{links(['faq','contact'])}<a href={'mailto:'+contact.email}>{contact.email}</a><a href={'https://wa.me/'+contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp · <bdi>+{contact.whatsapp}</bdi></a></>},
    {title:refinements.legal[lang],items:links(['privacy','terms','shipping','returns','payment','cookies'])},
  ]
  return <footer className="store-footer">
    <div className="wrap footer-columns">
      <div className="footer-brand"><Link href={base}><img src="/assets/mips-logo-transparent.png" width="144" height="48" alt="MIPS STORE"/></Link><p>{refinements.brand[lang]}</p>
        <div className="footer-socials">
          <a href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Icon name="instagram"/></a>
          <a href={contact.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok"><Icon name="tiktok"/></a>
          <a href={'https://wa.me/'+contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon name="chat"/></a>
        </div></div>
      {groups.map(group=><div className="footer-group" key={group.title}>
        <div className="footer-desktop"><h2>{group.title}</h2><div className="footer-links">{group.items}</div></div>
        <details className="footer-mobile"><summary>{group.title}<span aria-hidden="true">+</span></summary><div className="footer-links">{group.items}</div></details>
      </div>)}
    </div>
    <div className="wrap footer-bottom"><span>© {new Date().getFullYear()} MIPS STORE · {refinements.rights[lang]}</span><Link href={base+'/admin'}>{words.admin[lang]}</Link></div>
  </footer>
}
