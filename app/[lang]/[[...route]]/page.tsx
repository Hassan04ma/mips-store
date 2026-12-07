import Link from 'next/link'
import {collectionPoster} from '@/lib/catalog-media'
import {notFound} from 'next/navigation'
import type {Metadata} from 'next'
import {isLang,locales,words,money,isVideo,type Lang,type Product,type Variant} from '@/lib/content'
import {storefront,service,session} from '@/lib/db'
import {AddProduct,Basket,CartLink,Gallery,Hero,Tracking} from '@/app/components'
import {Admin} from '@/app/admin'
import {Benefits,Faq,Footer,ReviewSection} from '@/app/store-sections'
import {defaultFaq,refinements} from '@/lib/refinement'
import {Account} from '@/app/account'
import {WishButton,LocalWishlist} from '@/app/wishlist'
import {Announcement,Icon} from '@/app/components'
import {labels,pages,type StorePage} from '@/lib/experience'
type Props={params:Promise<{lang:string;route?:string[]}>;searchParams:Promise<Record<string,string|undefined>>}
const extras={account:labels.account,wishlist:labels.wishlist,pages:labels.policies}
const sectionKeys={shop:'shop',categories:'categories',offers:'offers',cart:'cart',checkout:'checkout',tracking:'track',admin:'admin','thank-you':'checkout'} as const
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {lang,route=[]}=await params
  if(!isLang(lang))return {}
  const path=route.length?'/'+route.join('/'):''
  const key=sectionKeys[route[0] as keyof typeof sectionKeys]??'home'
  const data=await storefront()
  const title=route[0]==='thank-you'?words.ref[lang]:route[0]==='product'?data.products.find(p=>p.slug===route[1])?.title[lang]??words.shop[lang]:
    route[0]==='pages'?pages.find(p=>p.slug===route[1])?.title[lang]??labels.policies[lang]:
    extras[route[0] as keyof typeof extras]?.[lang]??(route.length?words[key][lang]:data.seo.title[lang])
  const canonical='/'+lang+path
  return {title,alternates:{canonical,languages:Object.fromEntries(locales.map(l=>[l,'/'+l+path]))},openGraph:{title,description:data.seo.description[lang],images:[data.products.find(p=>route[0]==='product'&&p.slug===route[1])?.media.find(src=>!isVideo(src))??collectionPoster]}}
}
function List({products,variants,lang}:{products:Product[];variants:Variant[];lang:Lang}){
  if(!products.length)return <p>{words.empty[lang]}</p>
  return <div className="product-grid">{products.map(p=>{
    const variantsForProduct=variants.filter(v=>v.product===p.slug).sort((a,b)=>a.price-b.price)
    const price=variantsForProduct[0]
    const photos=p.media.filter(src=>!isVideo(src)&&!src.endsWith('-pierre.jpg'))
    const primary=photos[0]??p.media.find(src=>!isVideo(src))??'/assets/mips-logo-transparent.png'
    const secondary=photos[1]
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
  if(route.length>2||section&&!['shop','categories','offers','cart','checkout','tracking','admin','product','account','wishlist','pages','thank-you'].includes(section))notFound()
  if(slug&&!['categories','product','pages'].includes(section))notFound()
  const query=await searchParams
  if(section==='admin')return <Admin lang={lang} tab={query.tab} error={query.error} saved={query.saved} filter={query.status}/>
  const data=await storefront(),base='/'+lang
  const product=section==='product'?data.products.find(p=>p.slug===slug):undefined
  const category=section==='categories'&&slug?data.categories.find(c=>c.slug===slug):undefined
  if(section==='product'&&!product||section==='categories'&&slug&&!category)notFound()
  const draft=section==='pages'?pages.find(p=>p.slug===slug):undefined
  if(section==='pages'&&!draft)notFound()
  const db=service()
  const receipt=section==='thank-you'&&db&&typeof query.ref==='string'&&/^[0-9a-f-]{36}$/i.test(query.ref)?await db.from('orders').select('id,total,shipping,status,order_items(sku,quantity,price)').eq('id',query.ref).maybeSingle():null
  const [editable,reviewRows,logged]=await Promise.all([
    draft&&db?db.from('store_pages').select('*').eq('slug',draft.slug).maybeSingle():null,
    db&&(product||!section)?(product?db.from('product_reviews').select('id,rating,body,created_at,photo_path').eq('product',product.slug):db.from('product_reviews').select('id,rating,body,created_at,photo_path').in('product',data.products.map(p=>p.slug))).eq('approved',true).order('created_at',{ascending:false}).limit(product?20:6):null,
    product||section==='checkout'?session():null
  ])
  const identity=logged?await logged.auth.getUser():null
  const wish=product&&identity?.data.user?await logged!.from('customer_wishlist').select('product').eq('product',product.slug).eq('user_id',identity.data.user.id).maybeSingle():null
  const savedAddresses=section==='checkout'&&identity?.data.user?await logged!.from('customer_addresses').select('id,city,address').eq('user_id',identity.data.user.id).limit(50):null
  const storedPage=(editable?.data as StorePage|null)??draft
  const title=section==='thank-you'?(receipt?.data?words.sent[lang]:words.ref[lang]):storedPage?.title[lang]??extras[section as keyof typeof extras]?.[lang]??product?.title[lang]??category?.title[lang]??words[sectionKeys[section as keyof typeof sectionKeys]??'home'][lang]
  const nav=(['shop','categories','offers'] as const).map(k=><Link key={k} href={base+'/'+k}>{words[k][lang]}</Link>)
  const products=category?data.products.filter(p=>p.category===category.slug):section==='offers'?data.products.filter(p=>data.variants.some(v=>v.product===p.slug&&v.old_price)):data.products
  const term=(typeof query.q==='string'?query.q:'').trim().slice(0,100).toLocaleLowerCase(lang)
  const byProduct=(p:Product)=>data.variants.filter(v=>v.product===p.slug)
  const lowest=(p:Product)=>Math.min(...byProduct(p).map(v=>v.price),Number.MAX_SAFE_INTEGER)
  const filtered=products.filter(p=>(p.title[lang]+' '+p.description[lang]).toLocaleLowerCase(lang).includes(term)
    &&(!query.category||p.category===query.category)
    &&(!query.size||byProduct(p).some(v=>v.size===Number(query.size)&&v.stock>0))
    &&(query.stock!=='1'||byProduct(p).some(v=>v.stock>0)))
  if(query.sort==='asc'||query.sort==='desc')filtered.sort((a,b)=>(lowest(a)-lowest(b))*(query.sort==='asc'?1:-1))
  const variants=product?data.variants.filter(v=>v.product===product.slug):[]
  const schema=product?{'@context':'https://schema.org','@type':'Product',name:product.title[lang],description:product.description[lang],image:product.media.filter(m=>!isVideo(m)),
    ...(variants.length?{offers:variants.map(v=>({'@type':'Offer',priceCurrency:'MAD',price:v.price,sku:v.sku,availability:'https://schema.org/'+(v.stock?'InStock':'OutOfStock')}))}:{})}:
    {'@context':'https://schema.org','@type':'Organization',name:'MIPS STORE',logo:'/assets/mips-logo-transparent.png',email:data.contact.email,sameAs:[data.contact.instagram,data.contact.tiktok]}
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replaceAll('<','\\u003c')}}/>
    <a className="skip" href="#main">{title}</a>
    <Announcement messages={[data.home.announcement,...(data.home.announcements??[])].map(a=>a[lang])}/>
    <header className="top"><Link className="brand" href={base} aria-label="MIPS STORE"><img alt="" src="/assets/mips-logo-transparent.png" width="132" height="44"/></Link>
      <nav aria-label={words.shop[lang]}>{nav}</nav><div className="header-actions">
        <div className="languages">{locales.map(l=><a key={l} href={'/'+l+(route.length?'/'+route.join('/'):'')+(section==='thank-you'&&receipt?.data?'?ref='+encodeURIComponent(receipt.data.id):section==='tracking'&&query.id?'?id='+encodeURIComponent(query.id):section==='checkout'&&query.direct==='1'?'?direct=1':'')} hrefLang={l} aria-current={l===lang?'page':undefined}>{l==='ar'?'ع':l.toUpperCase()}</a>)}</div>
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
          {data.home.video?<video controls muted playsInline preload="none" poster={collectionPoster} src={data.home.video} aria-label={words.finish[lang]}/>:<img src={collectionPoster} width="800" height="800" loading="lazy" alt={words.finish[lang]}/>}
        </section>
        <div className="wrap home-extras"><Benefits lang={lang}/><ReviewSection lang={lang} items={reviewRows?.data??[]}/><Faq lang={lang} items={data.home.faq??defaultFaq}/></div>
        </>:<div className="wrap block">
        <p className="breadcrumbs"><Link href={base}>{words.home[lang]}</Link> / {title}</p>
        {product?<section className="product-view"><Gallery key={product.slug} media={product.media} title={title} lang={lang}/><div className="stack">
          <h1>{title}</h1><p>{product.description[lang]}</p>
          <div className="swatches">{data.products.filter(p=>p.category===product.category).map(p=><Link key={p.slug} href={base+'/product/'+p.slug} aria-current={p.slug===product.slug?'page':undefined}><span className="swatch-dot" data-color={p.slug}/>{p.title[lang].split(' · ').at(-1)}</Link>)}</div>
          <div className="product-links"><Link href={base+'/pages/size-guide'}>{pages.find(p=>p.slug==='size-guide')!.title[lang]}</Link><WishButton lang={lang} product={product.slug} saved={wish?Boolean(wish.data):undefined}/></div>
          <AddProduct key={product.slug} variants={variants} lang={lang} maxQuantity={data.home.maxQuantity??10}/>
<p>{words.cod[lang]}</p><a href={'https://wa.me/'+data.contact.whatsapp+'?text='+encodeURIComponent(title)}>WhatsApp</a>
        </div></section>:<>
          <h1>{title}</h1>
          {section==='shop'&&<form className="search filters" action={base+'/shop'}><label>{words.search[lang]}<input type="search" name="q" defaultValue={term}/></label><label>{words.categories[lang]}<select name="category" defaultValue={query.category??''}><option value="">{words.categories[lang]}</option>{data.categories.map(c=><option key={c.slug} value={c.slug}>{c.title[lang]}</option>)}</select></label>
          <label>{words.size[lang]}<select name="size" defaultValue={query.size??''}><option value="">{words.size[lang]}</option>{[...new Set(data.variants.map(v=>v.size))].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
          <label>{labels.sort[lang]}<select name="sort" defaultValue={query.sort??''}><option value="">{labels.recommended[lang]}</option><option value="asc">{labels.ascending[lang]}</option><option value="desc">{labels.descending[lang]}</option></select></label>
          <label className="stock-filter"><input type="checkbox" name="stock" value="1" defaultChecked={query.stock==='1'}/>{labels.inStock[lang]}</label>
          <button className="button">{words.search[lang]}</button><Link href={base+'/shop'}>{labels.clear[lang]}</Link></form>}
          {section==='account'&&<Account lang={lang} query={query} products={data.products}/>}
          {section==='wishlist'&&<><LocalWishlist products={data.products} lang={lang}/><Link href={base+'/account'}>{labels.account[lang]}</Link></>}
          {storedPage&&<article className="legal stack">
            {!storedPage.approved&&<p className="draft">{labels.draft[lang]}</p>}
            {storedPage.slug==='faq'?<Faq lang={lang} items={data.home.faq??defaultFaq} heading={false}/>:<p>{storedPage.body[lang]}</p>}
            {storedPage.slug==='shipping'&&data.shipping.filter(z=>!z.code.startsWith('preview-')).map(z=><p key={z.code}>{z.city[lang]} · {money(z.fee,lang)} {z.estimate?.[lang]&&' · '+z.estimate[lang]} {z.free_from!==null&&' · '+labels.freeFrom[lang]+' '+money(z.free_from,lang)}</p>)}
            {storedPage.slug==='contact'&&<><a href={'mailto:'+data.contact.email}>{data.contact.email}</a><a href={'https://wa.me/'+data.contact.whatsapp}>WhatsApp</a></>}
          </article>}
          {section==='categories'&&!slug?<div className="category-links">{data.categories.map(c=><Link className="button secondary" key={c.slug} href={base+'/categories/'+c.slug}>{c.title[lang]}</Link>)}</div>:['shop','categories','offers'].includes(section)&&<List products={filtered} variants={data.variants} lang={lang}/>}
          {['cart','checkout'].includes(section)&&<Basket lang={lang} variants={data.variants} products={data.products} shipping={data.shipping} checkout={section==='checkout'} direct={section==='checkout'&&query.direct==='1'} maxQuantity={data.home.maxQuantity??10} savedAddresses={savedAddresses?.data??[]}/> }
          {section==='tracking'&&<Tracking lang={lang} initialId={query.id??''}/> }
          {section==='thank-you'&&<section className="panel stack thank-you">
            {receipt?.data?<><p className="eyebrow">MIPS STORE</p><p className="order-status status-new">{words[receipt.data.status as keyof typeof words]?.[lang]??words.pending[lang]}</p><p>{words.ref[lang]} · <bdi>{receipt.data.id}</bdi></p>
              {receipt.data.order_items.map((item:{sku:string;quantity:number;price:number})=>{const variant=data.variants.find(v=>v.sku===item.sku),itemProduct=data.products.find(p=>p.slug===variant?.product);return <div className="basket-row" key={item.sku}>{itemProduct&&<img className="basket-thumb" src={itemProduct.media.find(src=>!isVideo(src))??'/assets/logo.webp'} alt={itemProduct.title[lang]} width="88" height="88"/>}<span>{itemProduct?.title[lang]??item.sku} · {variant?.color[lang]} · {variant?.size} × {item.quantity}</span><strong>{money(item.price*item.quantity,lang)}</strong></div>})}
              <p>{words.delivery[lang]} · {money(receipt.data.shipping,lang)}</p><h2>{words.total[lang]} · {money(receipt.data.total,lang)}</h2>
              <Link className="button" href={base+'/tracking?id='+encodeURIComponent(receipt.data.id)}>{words.track[lang]}</Link><Link href={base}>{words.home[lang]}</Link>
            </>:<><h2>{words.unavailableCheckout[lang]}</h2><Link href={base}>{words.home[lang]}</Link></>}
          </section>}
        </>}
        {product&&<ReviewSection lang={lang} items={reviewRows?.data??[]} product={product.slug}/>}
      </div>}
    </main>
    <Footer lang={lang} contact={data.contact}/>
    <a className="floating-whatsapp" href={'https://wa.me/'+data.contact.whatsapp} aria-label="WhatsApp"><Icon name="chat"/></a>
  </>
}
