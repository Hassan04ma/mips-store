import Link from 'next/link'
import type {ReactNode} from 'react'
import {tr,type Contact,type Lang} from '@/lib/content'
import {CartLink,Icon} from './components'

const t={
  shop:tr('Boutique','المتجر','Shop'),track:tr('Suivre ma commande','تتبع طلبي','Track my order'),
  favorites:tr('Favoris','المفضلة','Favourites'),account:tr('Mon compte','حسابي','My account'),cart:tr('Panier','السلة','Cart'),
  sizes:tr('Guide des tailles','دليل المقاسات','Size guide'),help:tr('Aide','المساعدة','Help'),legal:tr('Informations','معلومات','Information'),
  faq:tr('FAQ','الأسئلة الشائعة','FAQ'),contact:tr('Contact','اتصل بنا','Contact'),shipping:tr('Livraison','التوصيل','Delivery'),
  returns:tr('Retours et échanges','الإرجاع والاستبدال','Returns & exchanges'),privacy:tr('Confidentialité','الخصوصية','Privacy'),terms:tr('Conditions générales','الشروط العامة','Terms'),
  promise:tr('Livraison gratuite partout au Maroc · Paiement à la livraison','توصيل مجاني لكل المغرب · الدفع عند الاستلام','Free delivery across Morocco · Cash on delivery'),
  rights:tr('Tous droits réservés.','جميع الحقوق محفوظة.','All rights reserved.'),
}

const year=()=>new Date().getFullYear()

/** Header and footer of the v4 store for pages rendered outside the storefront app (account, favourites, information pages). */
export function V4Shell({lang,path,contact,title,children}:{lang:Lang;path:string[];contact:Contact;title:string;children:ReactNode}){
  const base='/'+lang
  const current=path.join('/')
  const link=(href:string,label:string,key:string)=><Link href={base+href} aria-current={current===key?'page':undefined}>{label}</Link>
  return <div className="v4">
    <p className="v4-promise">{t.promise[lang]}</p>
    <header className="v4-header">
      <nav className="v4-nav" aria-label={t.shop[lang]}>
        <Link href={base+'#catalog-section'}>{t.shop[lang]}</Link>
        {link('/tracking',t.track[lang],'tracking')}
        {link('/size-guide',t.sizes[lang],'size-guide')}
      </nav>
      <Link className="v4-logo" href={base} aria-label="MIPS STORE"><img src="/assets/mips-logo-transparent.webp" alt="MIPS STORE" width={132} height={44}/></Link>
      <div className="v4-actions">
        <span className="v4-langs">{(['fr','ar','en'] as const).map(code=><a key={code} href={'/'+code+(current?'/'+current:'')} hrefLang={code} aria-current={code===lang?'page':undefined}>{code==='ar'?'ع':code.toUpperCase()}</a>)}</span>
        <Link className="v4-icon" href={base+'/wishlist'} aria-label={t.favorites[lang]} aria-current={current==='wishlist'?'page':undefined}><Icon name="heart"/></Link>
        <Link className="v4-icon" href={base+'/account'} aria-label={t.account[lang]} aria-current={current==='account'?'page':undefined}><Icon name="account"/></Link>
        <CartLink lang={lang} href={base+'?cart=1'}/>
      </div>
    </header>
    <main id="main" className="v4-main">
      <h1 className="v4-title">{title}</h1>
      {children}
    </main>
    <footer className="v4-footer">
      <div className="v4-footer-grid">
        <div><img src="/assets/mips-logo-transparent.webp" alt="MIPS STORE" width={120} height={40}/><p>{t.promise[lang]}</p></div>
        <div><b>{t.help[lang]}</b>{link('/tracking',t.track[lang],'tracking')}{link('/pages/faq',t.faq[lang],'pages/faq')}{link('/pages/contact',t.contact[lang],'pages/contact')}
          <a href={'https://wa.me/'+contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp · <bdi dir="ltr">+{contact.whatsapp}</bdi></a></div>
        <div><b>{t.legal[lang]}</b>{link('/pages/shipping',t.shipping[lang],'pages/shipping')}{link('/pages/returns',t.returns[lang],'pages/returns')}{link('/pages/privacy',t.privacy[lang],'pages/privacy')}{link('/pages/terms',t.terms[lang],'pages/terms')}</div>
      </div>
      <p className="v4-copy">© {year()} MIPS STORE · {t.rights[lang]}</p>
    </footer>
    <a className="v4-whatsapp" href={'https://wa.me/'+contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon name="chat"/></a>
  </div>
}

const mini={
  back:tr('Retour à la boutique','العودة إلى المتجر','Back to the shop'),
  privacy:tr('Confidentialité','الخصوصية','Privacy'),terms:tr('Conditions','الشروط','Terms'),returns:tr('Retours','الإرجاع','Returns'),
}

/** Minimal page for account, favourites and order tracking: logo centred at the top, no menus, no dark footer. */
export function MinimalShell({lang,path,contact,title,children,wide}:{lang:Lang;path:string[];contact:Contact;title:string;children:ReactNode;wide?:boolean}){
  const base='/'+lang
  const current=path.join('/')
  return <div className="v4m" data-testid="minimal-shell">
    <div className="v4m-top">
      <Link className="v4m-back" href={base}>← {mini.back[lang]}</Link>
      <Link className="v4m-logo" href={base} aria-label="MIPS STORE"><img src="/assets/mips-logo-transparent.webp" alt="MIPS STORE" width={150} height={50}/></Link>
      <span className="v4-langs v4m-langs">{(['fr','ar','en'] as const).map(code=><a key={code} href={'/'+code+(current?'/'+current:'')} hrefLang={code} aria-current={code===lang?'page':undefined}>{code==='ar'?'ع':code.toUpperCase()}</a>)}</span>
    </div>
    <main id="main" className={'v4m-main'+(wide?' wide':'')}>
      <h1 className="v4m-title">{title}</h1>
      {children}
    </main>
    <p className="v4m-foot"><span>© {year()} MIPS STORE</span>
      <Link href={base+'/pages/returns'}>{mini.returns[lang]}</Link><Link href={base+'/pages/privacy'}>{mini.privacy[lang]}</Link><Link href={base+'/pages/terms'}>{mini.terms[lang]}</Link></p>
    <a className="v4-whatsapp" href={'https://wa.me/'+contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon name="chat"/></a>
  </div>
}
