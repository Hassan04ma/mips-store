import Link from 'next/link'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,locales,words,money,isVideo,type Lang,type Product,type Variant} from '@/lib/content'
import {storefront} from '@/lib/db'
import {AddProduct,Basket,CartLink,Gallery,Hero,Tracking} from '@/app/components'
import {Admin} from '@/app/admin'
type Props={params:Promise<{lang:string;route?:string[]}>;searchParams:Promise<Record<string,string|undefined>>}
const sectionKeys={shop:'shop',categories:'categories',offers:'offers',cart:'cart',checkout:'checkout',tracking:'track',admin:'admin'} as const
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {lang,route=[]}=await params
  if(!isLang(lang))return {}
  const path=route.length?'/'+route.join('/'):''
  const key=sectionKeys[route[0] as keyof typeof sectionKeys]??'home'
  const title=route[0]==='product'?(await storefront()).products.find(p=>p.slug===route[1])?.title[lang]??words.shop[lang]:words[key][lang]
  const canonical='/'+lang+path
  return {title,alternates:{canonical,languages:Object.fromEntries(locales.map(l=>[l,'/'+l+path]))},openGraph:{title,description:words.intro[lang],images:['/assets/hero.jpg']}}
}
function List({products,variants,lang}:{products:Product[];variants:Variant[];lang:Lang}){
  if(!products.length)return <p>{words.empty[lang]}</p>
  return <div className="product-grid">{products.map(p=>{
    const variantsForProduct=variants.filter(v=>v.product===p.slug).sort((a,b)=>a.price-b.price)
    const price=variantsForProduct[0]
    return <Link key={p.slug} className="product-card" href={'/'+lang+'/product/'+p.slug}>
      <div className="product-picture"><img src={p.media.find(src=>!isVideo(src))??'/assets/logo.webp'} alt={p.title[lang]} width="600" height="600" loading="lazy"/></div>
      <div className="card-caption"><h3>{p.title[lang]}</h3>{price&&<p>{money(price.price,lang)} {price.old_price&&<del>{money(price.old_price,lang)}</del>}</p>}</div>
    </Link>
  })}</div>
}
export default async function Page({params,searchParams}:Props){
  const {lang,route=[]}=await params
  if(!isLang(lang))notFound()
  const [section,slug]=route
  if(route.length>2||section&&!['shop','categories','offers','cart','checkout','tracking','admin','product'].includes(section))notFound()
  if(slug&&!['categories','product'].includes(section))notFound()
  const query=await searchParams
  if(section==='admin')return <Admin lang={lang} tab={query.tab} error={query.error}/>
  const data=await storefront(),base='/'+lang
  const product=section==='product'?data.products.find(p=>p.slug===slug):undefined
  const category=section==='categories'&&slug?data.categories.find(c=>c.slug===slug):undefined
  if(section==='product'&&!product||section==='categories'&&slug&&!category)notFound()
  const title=product?.title[lang]??category?.title[lang]??words[sectionKeys[section as keyof typeof sectionKeys]??'home'][lang]
  const nav=(['shop','categories','offers'] as const).map(k=><Link key={k} href={base+'/'+k}>{words[k][lang]}</Link>)
  const products=category?data.products.filter(p=>p.category===category.slug):section==='offers'?data.products.filter(p=>data.variants.some(v=>v.product===p.slug&&v.old_price)):data.products
  const term=(query.q??'').trim().toLocaleLowerCase(lang)
  const filtered=products.filter(p=>p.title[lang].toLocaleLowerCase(lang).includes(term))
  const variants=product?data.variants.filter(v=>v.product===product.slug):[]
  const schema=product?{'@context':'https://schema.org','@type':'Product',name:product.title[lang],description:product.description[lang],image:product.media.filter(m=>!isVideo(m)),
    ...(variants.length?{offers:variants.map(v=>({'@type':'Offer',priceCurrency:'MAD',price:v.price,sku:v.sku,availability:'https://schema.org/'+(v.stock?'InStock':'OutOfStock')}))}:{})}:
    {'@context':'https://schema.org','@type':'Organization',name:'MIPS STORE',logo:'/assets/logo.webp',email:data.contact.email,sameAs:[data.contact.instagram,data.contact.tiktok]}
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>
    <a className="skip" href="#main">{title}</a>
    <div className="announcement">{data.home.announcement[lang]}</div>
    <header className="top"><Link className="brand" href={base} aria-label="MIPS STORE"><img alt="" src="/assets/logo.webp" width="43" height="54"/><span>MIPS STORE</span></Link>
      <nav aria-label={words.shop[lang]}>{nav}</nav><div className="header-actions">
        <div className="languages">{locales.map(l=><a key={l} href={'/'+l+(route.length?'/'+route.join('/'):'')} hrefLang={l} aria-current={l===lang?'page':undefined}>{l==='ar'?'ع':l.toUpperCase()}</a>)}</div>
        <CartLink lang={lang}/></div>
    </header>
    <main id="main">
      {!section?<><Hero lang={lang} slides={data.home.slides}/>
        <section className="wrap block"><div className="section-head"><h2>{words.shop[lang]}</h2><Link href={base+'/shop'}>{words.discover[lang]}</Link></div><List products={products} variants={data.variants} lang={lang}/></section>
        <section className="wrap feature">
          <div><p className="eyebrow">MIPS STORE</p><h2>{words.finish[lang]}</h2><p>{data.home.story[lang]}</p><Link href={base+'/categories'}>{words.categories[lang]}</Link></div>
          {data.home.video?<video controls muted playsInline preload="none" poster="/assets/olive-pierre.jpg" src={data.home.video} aria-label={words.finish[lang]}/>:<img src="/assets/olive-pierre.jpg" width="960" height="640" loading="lazy" alt={words.finish[lang]}/>}
        </section></>:<div className="wrap block">
        <p className="breadcrumbs"><Link href={base}>{words.home[lang]}</Link> / {title}</p>
        {product?<section className="product-view"><Gallery media={product.media} title={title}/><div className="stack">
          <h1>{title}</h1><p>{product.description[lang]}</p>
          <div className="swatches">{data.products.filter(p=>p.category===product.category).map(p=><Link key={p.slug} href={base+'/product/'+p.slug} aria-current={p.slug===product.slug?'page':undefined}>{p.title[lang].split(' · ').at(-1)}</Link>)}</div>
          <AddProduct variants={variants} lang={lang}/><p>{words.cod[lang]}</p><a href={'https://wa.me/'+data.contact.whatsapp+'?text='+encodeURIComponent(title)}>WhatsApp</a>
        </div></section>:<>
          <h1>{title}</h1>
          {section==='shop'&&<form className="search" action={base+'/shop'}><label>{words.search[lang]}<input type="search" name="q" defaultValue={term}/></label><button className="button">{words.search[lang]}</button></form>}
          {section==='categories'&&!slug?<div className="category-links">{data.categories.map(c=><Link className="button secondary" key={c.slug} href={base+'/categories/'+c.slug}>{c.title[lang]}</Link>)}</div>:['shop','categories','offers'].includes(section)&&<List products={filtered} variants={data.variants} lang={lang}/>}
          {['cart','checkout'].includes(section)&&<Basket lang={lang} variants={data.variants} shipping={data.shipping} checkout={section==='checkout'} direct={section==='checkout'&&query.direct==='1'} contact={data.contact}/>}
          {section==='tracking'&&<Tracking lang={lang}/>}
        </>}
      </div>}
    </main>
    <footer><div><Link className="brand" href={base}>MIPS STORE</Link><p>{words.cod[lang]}</p></div><div><strong>{words.contact[lang]}</strong>
      <a href={'mailto:'+data.contact.email}>{data.contact.email}</a><a href={'https://wa.me/'+data.contact.whatsapp}>WhatsApp · <bdi>+{data.contact.whatsapp}</bdi></a>
      <a href={data.contact.instagram}>Instagram</a><a href={data.contact.tiktok}>TikTok</a></div><div><Link href={base+'/tracking'}>{words.track[lang]}</Link><Link href={base+'/admin'}>{words.admin[lang]}</Link></div></footer>
  </>
}
