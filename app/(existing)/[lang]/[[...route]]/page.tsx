import Link from 'next/link'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,locales,words,money,isVideo,type Lang,type Product,type Variant} from '@/lib/content'
import {storefront,service,session} from '@/lib/db'
import {AddProduct,Basket,CartLink,Gallery,Hero} from '@/app/components'
import {OrderTracker} from '@/app/order-tracking'
import {Admin} from '@/app/admin'
import {Receipt} from '@/app/receipt'
import {checkoutCopy} from '@/lib/checkout'
import {Benefits,Faq,Footer,ReviewSection} from '@/app/store-sections'
import {defaultFaq,refinements} from '@/lib/refinement'
import {Account,favoriteProducts,productThumbs} from '@/app/account'
import {FavoritesView} from '@/app/favorites-view'
import {MinimalShell,V4Shell} from '@/app/v4-shell'
import {Blog,blogMetadata} from '@/app/blog'
import {languages,ogLocale} from '@/lib/seo'
import {WishButton} from '@/app/wishlist'
import {Announcement,Icon} from '@/app/components'
import {labels,pages,type StorePage} from '@/lib/experience'
type Props={params:Promise<{lang:string;route?:string[]}>;searchParams:Promise<Record<string,string|undefined>>}
const extras={account:labels.account,wishlist:labels.wishlist,pages:labels.policies}
const sectionKeys={shop:'shop',categories:'categories',offers:'offers',cart:'cart',checkout:'checkout',tracking:'track',admin:'admin'} as const
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {lang,route=[]}=await params
  if(!isLang(lang))return {}
  const path=route.length?'/'+route.join('/'):''
  const key=sectionKeys[route[0] as keyof typeof sectionKeys]??'home'
  // Private pages are never indexed (account, favourites, cart, checkout, tracking, admin, confirmation).
  if(['admin','thank-you','account','checkout','cart','wishlist','tracking'].includes(route[0]))return {title:route[0]==='thank-you'?checkoutCopy.receipt[lang]:route[0]==='wishlist'?labels.wishlist[lang]:route[0]==='tracking'?words.track[lang]:extras[route[0] as keyof typeof extras]?.[lang]??words[key][lang],robots:{index:false,follow:false}}
  if(route[0]==='blog')return blogMetadata(lang,route[1])
  const data=await storefront()
  const selected=route[0]==='product'?data.products.find(p=>p.slug===route[1]):undefined
  const title=route[0]==='product'?(selected?.seo_title?.[lang]||selected?.title[lang]||words.shop[lang]):
    route[0]==='pages'?pages.find(p=>p.slug===route[1])?.title[lang]??labels.policies[lang]:
    extras[route[0] as keyof typeof extras]?.[lang]??(route.length?words[key][lang]:data.seo.title[lang])
  const canonical='/'+lang+path
  const description=selected?.seo_description?.[lang]||selected?.description[lang]||data.seo.description[lang]
  const images=selected?productThumbs(selected).thumb:'/assets/hero.webp'
  return {title,description,keywords:selected?.tags,alternates:{canonical,languages:languages(path)},
    openGraph:{type:'website',siteName:'MIPS STORE',locale:ogLocale[lang],url:canonical,title,description,images:[images]},twitter:{card:'summary_large_image',title,description,images:[images]}}
}
function List({products,variants,lang}:{products:Product[];variants:Variant[];lang:Lang}){
  if(!products.length)return <p>{words.empty[lang]}</p>
  return <div className="product-grid">{products.map(p=>{
    const variantsForProduct=variants.filter(v=>v.product===p.slug).sort((a,b)=>a.price-b.price)
    const price=variantsForProduct[0]
    // New product photos (gallery) first; legacy media only for products without a gallery.
    const {thumb:primary,hover:secondary}=productThumbs(p)
    const inStock=variantsForProduct.some(v=>v.stock>0)
    return <article key={p.slug} className="product-card"><Link href={'/'+lang+'/product/'+p.slug}>
      <div className="product-picture">
        <img className="primary-photo" src={primary} alt={p.title[lang]} width="500" height="500" loading="lazy"/>
        {secondary&&<img className="secondary-photo" src={secondary} alt="" width="500" height="500" loading="lazy"/>}
      </div>
      <div className="card-caption"><div className="card-name"><h3>{p.title[lang]}</h3>{price&&<span className="swatch-dot" data-color={p.slug} role="img" aria-label={price.color[lang]}/>}</div>
        {price&&<p className="card-price">{money(price.price,lang)} {price.old_price&&<del>{money(price.old_price,lang)}</del>}</p>}
        <span className={'stock-status'+(inStock?' available':'')}>{inStock?labels.inStock[lang]:words.unavailable[lang]}</span>
      </div>
    </Link><WishButton lang={lang} product={p.slug}/></article>
  })}</div>
}
export default async function Page({params,searchParams}:Props){
  const {lang,route=[]}=await params
  if(!isLang(lang))notFound()
  const [section,slug]=route
  if(route.length>2||section&&!['shop','categories','offers','cart','checkout','tracking','admin','product','account','wishlist','pages','thank-you','blog'].includes(section))notFound()
  if(slug&&!['categories','product','pages','blog'].includes(section))notFound()
  const query=await searchParams
  if(section==='admin')return <Admin lang={lang} query={query}/>
  const data=await storefront(),base='/'+lang
  if(section==='blog')return <Blog lang={lang} slug={slug} contact={data.contact}/>
  if(section==='thank-you')return <Receipt lang={lang} contact={data.contact}/>
  if(section==='tracking')return <MinimalShell lang={lang} path={route} contact={data.contact} title={words.track[lang]}>
    <section className="v4m-tracking"><OrderTracker lang={lang} support={data.contact.whatsapp} initialCode={typeof query.code==='string'&&/^MIPS-\d{4}-\d{6,9}$/i.test(query.code)?query.code.toUpperCase():''}/></section>
  </MinimalShell>
  const product=section==='product'?data.products.find(p=>p.slug===slug):undefined
  const category=section==='categories'&&slug?data.categories.find(c=>c.slug===slug):undefined
  if(section==='product'&&!product||section==='categories'&&slug&&!category)notFound()
  const draft=section==='pages'?pages.find(p=>p.slug===slug):undefined
  if(section==='pages'&&!draft)notFound()
  const estimate=data.shipping.find(option=>option.code==='morocco')?.estimate
  const db=service()
  const [editable,reviewRows,logged]=await Promise.all([
    draft&&db?db.from('store_pages').select('*').eq('slug',draft.slug).maybeSingle():null,
    db&&(product||!section)?(product?db.from('product_reviews').select('id,rating,body,created_at,photo_path').eq('product',product.slug):db.from('product_reviews').select('id,rating,body,created_at,photo_path').in('product',data.products.map(p=>p.slug))).eq('approved',true).order('created_at',{ascending:false}).limit(product?20:6):null,
    product||section==='checkout'||section==='wishlist'?session():null
  ])
  const identity=logged?await logged.auth.getUser():null
  const wishUser=section==='wishlist'?identity?.data.user:null
  const wish=product&&identity?.data.user?await logged!.from('customer_wishlist').select('product').eq('product',product.slug).eq('user_id',identity.data.user.id).maybeSingle():null
  const savedAddresses=(product||section==='checkout')&&identity?.data.user?await logged!.from('customer_addresses').select('id,city,address').eq('user_id',identity.data.user.id).order('id').limit(50)
    .then(async result=>{const ranked=await logged!.from('customer_addresses').select('id,is_default').eq('user_id',identity.data.user!.id).eq('is_default',true).maybeSingle();const top=ranked.data?.id;return top&&result.data?{...result,data:[...result.data].sort((a,b)=>Number(b.id===top)-Number(a.id===top))}:result}):null
  const customPage=editable?.data as StorePage|null
  const storedPage=customPage?.approved?customPage:draft
  const title=storedPage?.title[lang]??extras[section as keyof typeof extras]?.[lang]??product?.title[lang]??category?.title[lang]??words[sectionKeys[section as keyof typeof sectionKeys]??'home'][lang]
  const nav=(['shop','categories','offers'] as const).map(k=><Link key={k} href={base+'/'+k}>{words[k][lang]}</Link>)
  const products=category?data.products.filter(p=>p.category===category.slug):section==='offers'?data.products.filter(p=>data.variants.some(v=>v.product===p.slug&&v.old_price)):data.products
  const term=(typeof query.q==='string'?query.q:'').trim().slice(0,100).toLocaleLowerCase(lang)
  const byProduct=(p:Product)=>data.variants.filter(v=>v.product===p.slug)
  const lowest=(p:Product)=>Math.min(...byProduct(p).map(v=>v.price),Number.MAX_SAFE_INTEGER)
  const filtered=products.filter(p=>(p.title[lang]+' '+p.description[lang]+' '+(p.tags??[]).join(' ')).toLocaleLowerCase(lang).includes(term)
    &&(!query.category||p.category===query.category)
    &&(!query.size||byProduct(p).some(v=>v.size===Number(query.size)&&v.stock>0))
    &&(query.stock!=='1'||byProduct(p).some(v=>v.stock>0)))
  if(query.sort==='asc'||query.sort==='desc')filtered.sort((a,b)=>(lowest(a)-lowest(b))*(query.sort==='asc'?1:-1))
  const variants=product?data.variants.filter(v=>v.product===product.slug):[]
  const schema=product?{'@context':'https://schema.org','@type':'Product',name:product.title[lang],description:product.description[lang],image:product.media.filter(m=>!isVideo(m)),
    ...(variants.length?{offers:variants.map(v=>({'@type':'Offer',priceCurrency:'MAD',price:v.price,sku:v.sku,availability:'https://schema.org/'+(v.stock?'InStock':'OutOfStock')}))}:{})}:
    {'@context':'https://schema.org','@type':'Organization',name:'MIPS STORE',logo:'/assets/mips-logo-transparent.png',email:data.contact.email,sameAs:[data.contact.instagram,data.contact.tiktok]}
  // Account, favourites and information pages use the v4 store shell (the old header and footer are gone there).
  if(process.env.STORE_FRONTEND!=='legacy'&&section==='account')return <MinimalShell lang={lang} path={route} contact={data.contact} title={title} wide>
    <Account lang={lang} query={query} products={data.products} variants={data.variants} whatsapp={data.contact.whatsapp}/>
  </MinimalShell>
  if(process.env.STORE_FRONTEND!=='legacy'&&section==='wishlist')return <MinimalShell lang={lang} path={route} contact={data.contact} title={title} wide>
    <FavoritesView lang={lang} products={favoriteProducts(data.products,data.variants)} signedIn={Boolean(wishUser)}/>
    <p className="acct-auth-foot"><Link href={base+'#catalog-section'}>← {words.shop[lang]}</Link> · <Link href={base+'/account?view=favorites'}>{labels.account[lang]}</Link></p>
  </MinimalShell>
  if(process.env.STORE_FRONTEND!=='legacy'&&section==='pages'){
    return <V4Shell lang={lang} path={route} contact={data.contact} title={title}>
      {storedPage&&<article className="legal stack v4-legal">
            {!storedPage.approved&&<p className="draft">{labels.draft[lang]}</p>}
            {storedPage.slug==='faq'?<Faq lang={lang} items={data.home.faq??defaultFaq} heading={false}/>:<p>{storedPage.body[lang]}</p>}
            {storedPage.slug==='shipping'&&estimate?.[lang]&&<p>{labels.estimate[lang]} · {estimate[lang]}</p>}
            {storedPage.slug==='contact'&&<><a href={'mailto:'+data.contact.email}>{data.contact.email}</a><a href={'https://wa.me/'+data.contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
          </article>}
    </V4Shell>
  }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>
    <a className="skip" href="#main">{title}</a>
    <Announcement messages={[data.home.announcement,...(data.home.announcements??[])].map(a=>a[lang])}/>
    <header className="top"><Link className="brand" href={base} aria-label="MIPS STORE"><img alt="" src="/assets/mips-logo-transparent.png" width="132" height="44"/></Link>
      <nav aria-label={words.shop[lang]}>{nav}</nav><div className="header-actions">
        <div className="languages">{locales.map(l=><a key={l} href={'/'+l+(route.length?'/'+route.join('/'):'')} hrefLang={l} aria-current={l===lang?'page':undefined}>{l==='ar'?'ع':l.toUpperCase()}</a>)}</div>
        <Link className="icon-link" href={base+'/shop'} aria-label={words.search[lang]}><Icon name="search"/></Link>
        <Link className="icon-link" href={base+'/account'} aria-label={labels.account[lang]}><Icon name="account"/></Link>
        <Link className="icon-link" href={base+'/wishlist'} aria-label={labels.wishlist[lang]}><Icon name="heart"/></Link><CartLink lang={lang}/></div>
    </header>
    <main id="main">
      {!section?<><Hero lang={lang} slides={data.home.slides}/>
        <section className="wrap category-strip">{data.categories.map(c=><Link key={c.slug} href={base+'/categories/'+c.slug}>{c.title[lang]}</Link>)}<Link href={base+'/shop'}>{words.shop[lang]}</Link></section>
        <section className="wrap arrivals"><div className="section-head"><h2>{labels.arrivals[lang]}</h2><Link href={base+'/shop'}>{words.shop[lang]}</Link></div>{products.some(p=>p.new_arrival)?<List products={products.filter(p=>p.new_arrival)} variants={data.variants} lang={lang}/>:<p>{refinements.arrivalsEmpty[lang]}</p>}</section>
        <section className="wrap block"><div className="section-head"><h2>{labels.featured[lang]}</h2><Link href={base+'/shop'}>{words.discover[lang]}</Link></div><List products={products.some(p=>p.featured)?products.filter(p=>p.featured):products} variants={data.variants} lang={lang}/></section>
        <section className="wrap feature">
          <div><p className="eyebrow">MIPS STORE</p><h2>{words.finish[lang]}</h2><p>{data.home.story[lang]}</p><Link href={base+'/categories'}>{words.categories[lang]}</Link></div>
          {data.home.video?<video controls muted playsInline preload="none" poster={data.home.videoPoster??"/assets/olive-pierre.jpg"} src={data.home.video} aria-label={words.finish[lang]}/>:<img src="/assets/olive-pierre.jpg" width="960" height="640" loading="lazy" alt={words.finish[lang]}/>}
        </section>
        <div className="wrap home-extras"><Benefits lang={lang}/><ReviewSection lang={lang} items={reviewRows?.data??[]}/><Faq lang={lang} items={data.home.faq??defaultFaq}/></div>
        </>:<div className="wrap block">
        <p className="breadcrumbs"><Link href={base}>{words.home[lang]}</Link> / {title}</p>
        {product?<section className="product-view"><Gallery key={product.slug} media={product.media} title={title} lang={lang}/><div className="stack">
          <h1>{title}</h1><p>{product.description[lang]}</p>
          <div className="swatches">{data.products.filter(p=>p.category===product.category).map(p=><Link key={p.slug} href={base+'/product/'+p.slug} aria-current={p.slug===product.slug?'page':undefined}><span className="swatch-dot" data-color={p.slug}/>{(data.variants.find(v=>v.product===p.slug)?.color[lang]??p.title[lang])}</Link>)}</div>
          <div className="product-links"><Link href={base+'/pages/size-guide'}>{pages.find(p=>p.slug==='size-guide')!.title[lang]}</Link><WishButton lang={lang} product={product.slug} saved={wish?Boolean(wish.data):undefined}/></div>
          <AddProduct key={product.slug} variants={variants} lang={lang} configured={data.configured} savedAddresses={savedAddresses?.data??[]} estimate={estimate}/>
        </div></section>:<>
          <h1>{title}</h1>
          {section==='shop'&&<form className="search filters" action={base+'/shop'}><label>{words.search[lang]}<input type="search" name="q" defaultValue={term}/></label><label>{words.categories[lang]}<select name="category" defaultValue={query.category??''}><option value="">{words.categories[lang]}</option>{data.categories.map(c=><option key={c.slug} value={c.slug}>{c.title[lang]}</option>)}</select></label>
          <label>{words.size[lang]}<select name="size" defaultValue={query.size??''}><option value="">{words.size[lang]}</option>{[...new Set(data.variants.map(v=>v.size))].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
          <label>{labels.sort[lang]}<select name="sort" defaultValue={query.sort??''}><option value="">{labels.recommended[lang]}</option><option value="asc">{labels.ascending[lang]}</option><option value="desc">{labels.descending[lang]}</option></select></label>
          <label className="stock-filter"><input type="checkbox" name="stock" value="1" defaultChecked={query.stock==='1'}/>{labels.inStock[lang]}</label>
          <button className="button">{words.search[lang]}</button><Link href={base+'/shop'}>{labels.clear[lang]}</Link></form>}
          {section==='account'&&<Account lang={lang} query={query} products={data.products} variants={data.variants} whatsapp={data.contact.whatsapp}/>}
          {section==='wishlist'&&<><FavoritesView lang={lang} products={favoriteProducts(data.products,data.variants)} signedIn={Boolean(wishUser)}/><Link href={base+'/account?view=favorites'}>{labels.account[lang]}</Link></>}
          {storedPage&&<article className="legal stack">
            {!storedPage.approved&&<p className="draft">{labels.draft[lang]}</p>}
            {storedPage.slug==='faq'?<Faq lang={lang} items={data.home.faq??defaultFaq} heading={false}/>:<p>{storedPage.body[lang]}</p>}
            {storedPage.slug==='shipping'&&estimate?.[lang]&&<p>{labels.estimate[lang]} · {estimate[lang]}</p>}
            {storedPage.slug==='contact'&&<><a href={'mailto:'+data.contact.email}>{data.contact.email}</a><a href={'https://wa.me/'+data.contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
          </article>}
          {section==='categories'&&!slug?<div className="category-links">{data.categories.map(c=><Link className="button secondary category-link" key={c.slug} href={base+'/categories/'+c.slug}>{c.image&&<img src={c.image} alt="" width="56" height="56" loading="lazy"/>}{c.title[lang]}</Link>)}</div>:['shop','categories','offers'].includes(section)&&<List products={filtered} variants={data.variants} lang={lang}/>}
          {['cart','checkout'].includes(section)&&<Basket lang={lang} variants={data.variants} configured={data.configured} checkout={section==='checkout'} direct={section==='checkout'&&query.direct==='1'} savedAddresses={savedAddresses?.data??[]} estimate={estimate}/>}
        </>}
        {product&&<ReviewSection lang={lang} items={reviewRows?.data??[]} product={product.slug}/>}
      </div>}
    </main>
    <Footer lang={lang} contact={data.contact}/>
    <a className="floating-whatsapp" href={'https://wa.me/'+data.contact.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><Icon name="chat"/></a>
  </>
}
