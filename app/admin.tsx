import Link from 'next/link'
import {service,staff,supaUrl} from '@/lib/db'
import type {MessageTemplates} from '@/lib/whatsapp-messages'
import {defaultContact,defaultHome,defaultTrust,isVideo,resolveHome,tr,words,type Lang} from '@/lib/content'
import {signIn,signOut,updateRecord,moderateReviews,removeStaff,updateReview} from '@/app/actions'
import {ReviewModeration} from './admin-moderation'
import {defaultFaq} from '@/lib/refinement'
import {defaultSeo,labels,pages} from '@/lib/experience'
import {MediaUpload,RecordEditor} from '@/app/admin-editor'
import {ProductEditor} from '@/app/product-editor'
import {CategoryEditor} from '@/app/category-editor'
import {Customers,Orders,SalesOverview} from '@/app/admin-orders'
import {orderFilters,searchOrders,type OrderCustomer,type OrderMetrics} from '@/lib/admin-orders'
import type {Order} from '@/lib/orders'
import {Audit,CarrierSettings,Finance,LowStock} from './admin-operations'
import {AdminRefresh} from './admin-refresh'
import {TrackingSettings} from './admin-tracking'
import {BlogSection} from './admin-blog'
import {FinanceV2,GallerySection,OffersSection,ReturnsSection,WhatsappSection} from './admin-v4'
import studioDesign from './studio-ui/design.json'

const tabs={
 dashboard:tr('Tableau de bord','لوحة المعلومات','Dashboard'),
 products:tr('Produits','المنتجات','Products'),
 categories:tr('Catégories et collections','الفئات والمجموعات','Categories and collections'),variants:tr('Prix, tailles et stock','الثمن والمقاسات والمخزون','Prices, sizes and stock'),
 orders:tr('Commandes','الطلبات','Orders'),customers:tr('Clients','الزبناء','Customers'),
 carriers:tr('Transporteurs','شركات التوصيل','Delivery companies'),finance:tr('Finances et COD','المالية والتحويلات','Finance and COD'),audit:tr('Journal d’audit','سجل التدقيق','Audit log'),
 studio_home:tr('Accueil AI Studio','واجهة AI Studio','AI Studio homepage'),shipping:words.delivery,coupons:tr('Coupons','كوبونات التخفيض','Discount coupons'),
 home:tr('Accueil et slider','الرئيسية والسلايدر','Homepage and slider'),contact:tr('WhatsApp et contacts','واتساب وجهات الاتصال','WhatsApp and contact'),
 marketing:tr('Marketing','التسويق','Marketing'),
 tracking:tr('Marketing & Tracking','التسويق والتتبع','Marketing & Tracking'),
 gallery:tr('Photos & vidéos produits','صور وفيديوهات المنتجات','Product photos & videos'),
 offers:tr('Offres packs','عروض الأزواج','Pack offers'),
 whatsapp:tr('Messages WhatsApp','رسائل واتساب','WhatsApp messages'),
 returns:tr('Retours & échanges','الإرجاع والاستبدال','Returns & exchanges'),
 blog:tr('Blog et actualités','المدونة والأخبار','Blog and news'),
 store_pages:labels.policies,seo:labels.seo,reviews:labels.reviews,media:labels.media,
 staff:tr('Équipe','الموظفون','Staff')
}
type Tab=keyof typeof tabs
const access:Record<string,Tab[]>={
 owner:Object.keys(tabs).filter(k=>k!=='coupons') as Tab[],
 catalog:['dashboard','products','gallery','categories','variants','offers','marketing','home','studio_home','reviews','media','blog'],
 fulfillment:['dashboard','orders','returns','customers','shipping','carriers']
}
const blank=tr('','','')
const templates={
 products:{slug:'',category:'sabots',title:blank,description:blank,seo_title:blank,seo_description:blank,tags:[] as string[],media:[],featured:false,new_arrival:false,active:false},
 categories:{slug:'',title:blank,image:'',active:false},
 variants:{sku:'',product:'',color:blank,size:40,price:220,old_price:null,stock:0,active:false},
 shipping:{code:'',city:blank,fee:0,free_from:null,estimate:blank,active:false},
 coupons:{code:'',percent:10,active:false},
 staff:{id:'',role:'catalog'}
}
const navGroups:Record<string,Tab[]>={catalog:['dashboard','products','gallery','categories','variants','offers'],sales:['orders','returns','customers','finance','marketing','reviews','whatsapp'],store:['studio_home','home','blog','store_pages','media','shipping','carriers','contact','seo','tracking'],system:['staff','audit']}
const groupLabels={catalog:tr('Catalogue','الكتالوغ','Catalog'),sales:tr('Ventes','المبيعات','Sales'),store:tr('Paramètres du site','إعدادات المتجر','Website settings'),system:tr('Administration','الإدارة','Administration')}

function deletedText(count:number,lang:Lang){
  return tr(count+' élément(s) supprimé(s).','تم حذف '+count+' عنصر(اً).',count+' item(s) deleted.')[lang]
}
function errorText(error:string|undefined,field:string|undefined,code:string|undefined,lang:Lang){
  const safe=(value:string|undefined)=>(value??'').replace(/[^\w., -]/g,'').slice(0,120)
  switch(error){
    case 'validation':return tr('Enregistrement refusé : vérifiez le champ ','لم يتم الحفظ: راجع الحقل ','Not saved: check the field ')[lang]+safe(field)+tr(' (texte requis en FR, AR et EN, prix et chemins de médias valides).',' (النص مطلوب بالفرنسية والعربية والإنجليزية، وأثمنة وروابط وسائط صحيحة).',' (text is required in FR, AR and EN, with valid prices and media paths).')[lang]
    case 'migration':return tr('Enregistrement impossible : la base de données doit être mise à jour (migration 20261210120000_category_images_review_editing.sql).','تعذر الحفظ: يجب تحديث قاعدة البيانات (migration 20261210120000_category_images_review_editing.sql).','Not saved: the database needs the 20261210120000_category_images_review_editing.sql migration.')[lang]
    case 'forbidden':return tr('Action non autorisée pour votre rôle.','هذا الإجراء غير مسموح لصلاحيتك.','This action is not allowed for your role.')[lang]
    case 'session':return tr('Session expirée. Reconnectez-vous puis réessayez.','انتهت الجلسة. سجّل الدخول من جديد ثم أعد المحاولة.','Session expired. Sign in again and retry.')[lang]
    case 'selection':return tr('Sélectionnez au moins un élément.','اختر عنصراً واحداً على الأقل.','Select at least one item.')[lang]
    case 'confirm':return tr('Suppression annulée : confirmation manquante.','تم إلغاء الحذف: لم يتم التأكيد.','Deletion cancelled: confirmation missing.')[lang]
    case 'tracking_migration':return tr('Enregistrement impossible : appliquez la migration 20261210200000_marketing_tracking.sql dans Supabase.','تعذر الحفظ: طبّق ملف 20261210200000_marketing_tracking.sql في Supabase.','Not saved: apply the 20261210200000_marketing_tracking.sql migration in Supabase.')[lang]
    case 'encryption':return tr('Chiffrement indisponible : la clé secrète du serveur (ORDER_IP_SECRET) est manquante.','التشفير غير متاح: المفتاح السري للخادم (ORDER_IP_SECRET) غير موجود.','Encryption unavailable: the server secret (ORDER_IP_SECRET) is missing.')[lang]
    case 'test_failed':return tr('Le test a échoué. Consultez le détail dans « Dernier test ».','فشل الاختبار. راجع التفاصيل في «آخر اختبار».','The test failed. See details under “Last test”.')[lang]
    case 'database':return tr('La base de données a refusé l’enregistrement','رفضت قاعدة البيانات الحفظ','The database rejected the change')[lang]+(code?' ('+safe(code)+')':'')+tr(' — vérifiez que la catégorie / le produit lié existe.',' — تأكد من وجود التصنيف أو المنتوج المرتبط.',' — check that the linked category / product exists.')[lang]
    default:return words.error[lang]
  }
}
export async function Admin({lang,query}:{lang:Lang;query:Record<string,string|undefined>}){
  const {tab,error,saved,deleted}=query
  const user=await staff(),base='/'+lang,storeUrl=(process.env.NEXT_PUBLIC_SITE_URL??'').replace(/\/$/,'')+ '/'+lang
  if(!user)return <main className="admin-login-page">
    <div className="admin-login-brand"><img className="admin-logo" src="/assets/mips-logo-transparent.png" width="180" alt="MIPS STORE"/></div>
    <section className="admin-login-card">
      <p className="admin-eyebrow">MIPS STORE · ADMINISTRATION</p><h1>{words.admin[lang]}</h1>
      <p className="admin-login-intro">{tr('Connectez-vous pour gérer votre boutique.','سجّل الدخول لإدارة متجرك.','Sign in to manage your store.')[lang]}</p>
      {!supaUrl()?<p role="alert">{words.unavailableCheckout[lang]}</p>:<form className="stack" action={signIn.bind(null,lang)}>
        <label>E-mail<input name="email" type="email" autoComplete="username" required/></label>
        <label>{tr('Mot de passe','كلمة المرور','Password')[lang]}<input name="password" type="password" autoComplete="current-password" required minLength={8}/></label>
        {error&&<p role="alert">{words.error[lang]}</p>}<button className="admin-primary-button">{tr('Se connecter','تسجيل الدخول','Sign in')[lang]}</button>
      </form>}
      <Link href={storeUrl} className="admin-back-store">{tr('Retour à la boutique','العودة إلى المتجر','Back to storefront')[lang]}</Link>
    </section>
  </main>
  const allowed=access[user.role],section=allowed.includes(tab as Tab)?tab as Tab:'dashboard'
  const filter=orderFilters(query)
  const page=/^[1-9][0-9]{0,5}$/.test(query.page??'')?Number(query.page):1
  const days=query.days==='7'?7:query.days==='90'?90:30
  const start=(page-1)*30
  const [orderRows,metrics,customers,carriers,waTemplates,lowStock,openReturns]=await Promise.all([
    section==='orders'?searchOrders(user.client,filter).range(start,start+29):
      section==='dashboard'&&allowed.includes('orders')?searchOrders(user.client,{q:'',status:''}).limit(6):null,
    section==='dashboard'&&allowed.includes('orders')?user.client.rpc('mips_order_metrics',{p_days:days}):null,
    section==='customers'?user.client.rpc('mips_customers',{}, {count:'exact'}).order('last_order',{ascending:false}).order('phone').range(start,start+29):null,
    section==='orders'?user.client.from('delivery_companies').select('code,name,active').eq('active',true).order('name').limit(100):null,
    section==='orders'?service()?.from('settings').select('value').eq('key','whatsapp_templates').maybeSingle():null,
    // Menu badges: sizes with 5 pairs or fewer, and return requests waiting for an answer.
    allowed.includes('variants')?user.client.from('variants').select('sku',{count:'exact',head:true}).eq('active',true).lte('stock',5):null,
    allowed.includes('returns')?user.client.from('return_requests').select('id',{count:'exact',head:true}).eq('status','requested'):null,
  ])
  const badges:Partial<Record<Tab,number>>={variants:lowStock?.count??0,returns:openReturns?.error?0:openReturns?.count??0}
  const orders=(orderRows?.data??[]) as Order[]
  const loadError=orderRows?.error||metrics?.error||customers?.error
  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <Link href={base+'/admin'} className="admin-sidebar-brand"><img className="admin-logo" src="/assets/mips-logo-transparent.png" width="144" alt="MIPS STORE"/></Link>
      <div className="admin-sidebar-caption">{tr('ESPACE DE TRAVAIL','مساحة العمل','WORKSPACE')[lang]}</div>
      <nav className="admin-sidebar-nav" aria-label={tr('Navigation administration','قائمة الإدارة','Admin navigation')[lang]}>
        {Object.entries(navGroups).map(([group,keys])=>{
          const visible=keys.filter(key=>allowed.includes(key))
          return visible.length?<section className="admin-nav-group" key={group}><p>{groupLabels[group as keyof typeof groupLabels][lang]}</p>
            {visible.map(key=><Link key={key} href={base+'/admin?tab='+key} aria-current={section===key?'page':undefined} className="admin-side-link"><span className="admin-nav-symbol" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={({"dashboard":"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z","products":"M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 5 9-5 M12 12v9","orders":"M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5","customers":"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-3a8 8 0 0 1 16 0v3","categories":"M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z","variants":"M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6","finance":"M3 20h18 M5 16v-5 M12 16V4 M19 16V8","marketing":"M3 10v4h4l12 5V5L7 10z M7 14l2 7","reviews":"M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z","studio_home":"M3 10l9-7 9 7v11H3z M9 21v-8h6v8","home":"M3 10l9-7 9 7v11H3z M9 21v-8h6v8","blog":"M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h4","store_pages":"M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8","media":"M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5","shipping":"M2 5h13v12H2z M15 9h4l3 4v4h-7 M6 17v3 M18 17v3","carriers":"M2 5h13v12H2z M15 9h4l3 4v4h-7 M6 17v3 M18 17v3","contact":"M3 5h18v14H3z M3 5l9 8 9-8","seo":"M15 15l6 6 M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0","tracking":"M3 3v18h18 M7 15l4-4 3 3 5-6","gallery":"M4 5h16v14H4z M4 15l4-4 4 4 3-3 5 5","offers":"M20 12l-8 8-8-8V4h8z M8 8h.01","returns":"M4 7h13l-3-3 M20 17H7l3 3","whatsapp":"M20 11.5A8.5 8.5 0 0 1 8.4 19.2L4 20l.8-4.4A8.5 8.5 0 1 1 20 11.5Z","staff":"M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-3a8 8 0 0 1 16 0v3","audit":"M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5","coupons":"M4 4l16 16 M6 17h.01 M18 7h.01"} as Record<string,string>)[key]}/></svg></span><span>{tabs[key][lang]}</span>{Boolean(badges[key])&&<b className="admin-nav-badge" data-testid={'admin-badge-'+key}>{badges[key]}</b>}</Link>)}
          </section>:null
        })}
      </nav>
      <div className="admin-sidebar-bottom">
        <div className="admin-role-chip"><span className="admin-online-dot"/><span>{user.role==='owner'?'Owner':user.role==='catalog'?'Catalog':'Fulfillment'}</span></div>
        <Link href={storeUrl} className="admin-store-link">↗ {tr('Voir la boutique','عرض المتجر','View storefront')[lang]}</Link>
      </div>
    </aside>
    <div className="admin-main-column">
      <header className="admin-topbar">
        <div className="admin-breadcrumb"><span>MIPS STORE</span><i>/</i><b>{tabs[section][lang]}</b></div>
        <div className="admin-topbar-actions">
          <div className="admin-language-switch">{(['fr','ar','en'] as const).map(l=><a key={l} href={'/'+l+'/admin?tab='+section} aria-current={l===lang?'page':undefined}>{l.toUpperCase()}</a>)}</div>
          <span className="admin-user-avatar">{user.role==='owner'?'O':user.role==='catalog'?'C':'F'}</span>
          <form action={signOut.bind(null,lang)}><button className="admin-logout">{tr('Déconnexion','خروج','Log out')[lang]}</button></form>
        </div>
      </header>
      <main className="admin-content">
        <div className="admin-page-heading"><div><p className="admin-eyebrow">MIPS STORE / {user.role.toUpperCase()}</p><h1>{tabs[section][lang]}</h1></div>{section==='dashboard'&&<span className="admin-date-label">{tr('Vue générale de la boutique','نظرة عامة على المتجر','Store overview')[lang]}</span>}</div>
        {saved&&<p className="admin-alert success" role="status">✓ {labels.saved[lang]}</p>}
        {deleted&&/^\d+$/.test(deleted)&&<p className="admin-alert success" role="status">✓ {deletedText(Number(deleted),lang)}</p>}
        {(error||loadError)&&<p className="admin-alert error" role="alert">{errorText(error,query.field,query.code,lang)}</p>}
        {section==='dashboard'&&<div className="admin-dashboard">
          <AdminRefresh/>
          {metrics?.data&&<SalesOverview lang={lang} orders={orders} metrics={metrics.data as OrderMetrics} days={days}/>}
          <section className="admin-quick-links"><h2>{tr('Accès rapides','وصول سريع','Quick access')[lang]}</h2><div>{allowed.filter(k=>!['dashboard','staff'].includes(k)).slice(0,8).map(k=><Link key={k} href={base+'/admin?tab='+k}><span>{tabs[k][lang]}</span><b>↗</b></Link>)}</div></section>
        </div>}
        {section==='dashboard'&&allowed.includes('variants')&&<LowStock lang={lang} client={user.client}/>}
        {section==='orders'&&!loadError&&<Orders lang={lang} orders={orders} filter={filter} carriers={carriers?.data??[]} page={page} count={orderRows?.count??0} canDelete={user.role==='owner'} templates={(waTemplates?.data?.value??null) as MessageTemplates|null}/>}
        {section==='customers'&&!loadError&&<Customers lang={lang} customers={(customers?.data??[]) as OrderCustomer[]} page={page} count={customers?.count??0}/>}
        {!['dashboard','orders','customers'].includes(section)&&<Editor lang={lang} section={section} client={user.client} query={query}/>}
      </main>
    </div>
  </div>
}
async function Editor({lang,section,client,query={}}:{lang:Lang;section:Tab;client:NonNullable<Awaited<ReturnType<typeof staff>>>['client'];query?:Record<string,string|undefined>}) {
  const edit=updateRecord.bind(null,lang,section)
  if(section==='marketing'){
    return <section className="admin-panel stack">
      <p>{tr('Gérez les annonces et les offres publiées sur la boutique.','أدر الإعلانات والعروض المنشورة في المتجر.','Manage announcements and offers published in the store.')[lang]}</p>
      <div className="admin-pages">{(['home','products'] as const).map(k=><Link key={k} href={'/'+lang+'/admin?tab='+k}>{tabs[k][lang]}</Link>)}</div>
    </section>
  }
  if(section==='tracking')return <TrackingSettings lang={lang} client={client}/>
  if(section==='blog')return <BlogSection lang={lang} client={client}/>
  if(section==='gallery')return <GallerySection lang={lang} client={client}/>
  if(section==='offers')return <OffersSection lang={lang} client={client}/>
  if(section==='whatsapp')return <WhatsappSection lang={lang}/>
  if(section==='returns')return <ReturnsSection lang={lang} client={client}/>
  if(section==='carriers')return <CarrierSettings lang={lang} client={client}/>
  if(section==='finance')return <FinanceV2 lang={lang} client={client} query={query} fallback={<Finance lang={lang} client={client}/>}/>
  if(section==='audit')return <Audit lang={lang} client={client}/>
  if(section==='shipping'){
    const result=await client.from('shipping').select('estimate,fee,free_from,active').eq('code','morocco').maybeSingle()
    return <section className="admin-panel stack"><p>{tr('Frais à zéro pour la livraison gratuite dans tout le Maroc.','رسوم بقيمة صفر تعني توصيلًا مجانيًا في جميع أنحاء المغرب.','Set the fee to zero for free nationwide delivery.')[lang]}</p>
      {result.error?<p role="alert">{words.error[lang]}</p>:<RecordEditor key={JSON.stringify(result.data)} lang={lang}
        value={{fee:0,free_from:null,active:true,...result.data,estimate:result.data?.estimate??blank}} kind={section} action={edit}/>}</section>
  }
  if(section==='studio_home'){
    const result=await client.from('settings').select('value').eq('key','studio_home').maybeSingle()
    const defaults={...defaultHome,slides:studioDesign.slides.map(slide=>({
      image:slide.image,title:slide.title,text:slide.subtitle,cta:slide.ctaLabel,href:'/product/'+({black:'noir',brown:'marron',grey:'gris',olive:'olive',beige:'beige'}[slide.targetColor]??'beige'),
    })),video:studioDesign.video.videoUrl,trust:defaultTrust}
    if(result.error)return <p role="alert">{words.error[lang]}</p>
    return <RecordEditor key={JSON.stringify(result.data)} lang={lang} value={result.data?.value?{trust:defaultTrust,...result.data.value}:defaults} kind={section} action={edit}/>
  }
  if(section==='store_pages'){
    const {data,error}=await client.from('store_pages').select('*')
    return <section className="admin-editor-list">{pages.map(page=><details key={page.slug}><summary>{page.title[lang]}</summary><RecordEditor key={JSON.stringify(data?.find(r=>r.slug===page.slug))} lang={lang} value={data?.find(r=>r.slug===page.slug)??page} kind={section} action={edit}/></details>)}{error&&<p role="alert">{words.error[lang]}</p>}</section>
  }
  if(section==='reviews'){
    const {data,error}=await client.from('product_reviews').select('*').order('created_at',{ascending:false}).limit(100)
    if(error)return <p role="alert">{words.error[lang]}</p>
    return <ReviewModeration lang={lang} reviews={data??[]} action={moderateReviews.bind(null,lang)} edit={updateReview.bind(null,lang)}/>
  }
  if(section==='media'){
    const {data,error}=await client.storage.from('mips-media').list('',{limit:100,sortBy:{column:'name',order:'asc'}})
    return <div className="admin-media-list"><MediaUpload lang={lang}/><div className="admin-media-shortcuts"><Link href={'/'+lang+'/admin?tab=home'}>{tabs.home[lang]}</Link><Link href={'/'+lang+'/admin?tab=products'}>{tabs.products[lang]}</Link></div>{error&&<p role="alert">{words.error[lang]}</p>}<div className="admin-media-grid">{data?.filter(item=>item.id).map(item=>{const url=client.storage.from('mips-media').getPublicUrl(item.name).data.publicUrl
      return <a key={item.id??item.name} href={url} target="_blank" rel="noopener noreferrer" title={item.name}>{isVideo(item.name)?<video muted preload="metadata" src={url}/>:<img src={url} alt="" loading="lazy"/>}<span>{item.name}</span></a>})}</div></div>
  }
  if(section==='contact'||section==='home'||section==='seo'){
    const r=await client.from('settings').select('value').eq('key',section).maybeSingle()
    return <RecordEditor key={JSON.stringify(r.data?.value)} lang={lang} value={JSON.parse(JSON.stringify(section==='home'?{...resolveHome(r.data?.value),faq:r.data?.value.faq??defaultFaq,slides:resolveHome(r.data?.value).slides.map((slide:NonNullable<typeof defaultHome.slides>[number])=>({mobileImage:'',mobilePosition:'bottom',cta:{fr:'',ar:'',en:''},href:'/shop',...slide}))}:section==='seo'?(r.data?.value??defaultSeo):{...defaultContact,...r.data?.value,brandName:'MIPS STORE'}))} kind={section} action={edit}/>
  }
  if(!Object.hasOwn(templates,section))return null
  const key=section as keyof typeof templates
  const [r,links]=await Promise.all([
    client.from(key).select('*').limit(250),
    key==='products'?client.from('categories').select('slug,title').order('slug'):key==='variants'?client.from('products').select('slug,title').order('slug'):null,
  ])
  const choices=(links?.data??[]).map(row=>({value:String(row.slug),label:String(row.title?.[lang]||row.slug)+' · '+row.slug}))
  const options:Record<string,{value:string;label:string}[]>|undefined=key==='products'?{category:choices}:key==='variants'?{product:choices}:undefined
  return <section className="admin-editor-list">
    <details className="admin-add-record"><summary>{tr('Ajouter un élément','إضافة عنصر','Add new item')[lang]} +</summary>{key==='products'?<ProductEditor lang={lang} value={templates.products} action={edit} categories={choices}/>:key==='categories'?<CategoryEditor lang={lang} value={templates.categories} action={edit} isNew/>:<RecordEditor lang={lang} value={templates[key]} kind={key} action={edit} options={options}/>}</details>
    {(r.data??[]).filter(row=>key!=='staff'||row.role!=='owner').sort((a,b)=>key==='variants'?String(a.sku).localeCompare(String(b.sku),undefined,{numeric:true}):0).map((row,index)=><details key={String(row.slug??row.sku??row.code??row.id??index)}>
      <summary className="admin-record-summary"><RecordSummary lang={lang} kind={key} row={row}/></summary>
      {key==='products'?<ProductEditor key={JSON.stringify(row)} lang={lang} value={{...templates.products,...row}} action={edit} categories={choices}/>:key==='categories'?<CategoryEditor key={JSON.stringify(row)} lang={lang} value={{slug:row.slug,title:row.title,image:row.image??'',active:row.active}} action={edit}/>:<RecordEditor key={JSON.stringify(row)} lang={lang} value={row} kind={key} action={edit} options={options}/>}
      {key==='staff'&&<form action={removeStaff.bind(null,lang,String(row.id))}><button>{words.remove[lang]}</button></form>}
    </details>)}
    {r.error&&<p role="alert">{words.error[lang]}</p>}
  </section>
}

const hidden=tr('Masqué','مخفي','Hidden'),published=tr('Publié','منشور','Published')
/** One line per record: thumbnail for products and categories, readable labels for variants. */
function RecordSummary({lang,kind,row}:{lang:Lang;kind:string;row:Record<string,any>}){ // eslint-disable-line @typescript-eslint/no-explicit-any
  const title=String(row.title?.[lang]||row.title?.fr||row.city?.[lang]||row.sku||row.code||row.id||row.slug)
  const status=typeof row.active==='boolean'?<span className={'admin-status '+(row.active?'status-delivered':'status-new')}>{(row.active?published:hidden)[lang]}</span>:null
  if(kind==='products'||kind==='categories'){
    const image=kind==='products'?(Array.isArray(row.media)?row.media:[]).find((url:unknown)=>typeof url==='string'&&url&&!isVideo(url)):row.image
    return <span className="admin-summary-row">
      <span className="admin-thumb">{image?<img src={String(image)} alt="" loading="lazy" width={48} height={48}/>:<span aria-hidden="true">—</span>}</span>
      <span className="admin-summary-text"><b>{title}</b><small>{row.slug}{kind==='products'&&Array.isArray(row.media)?' · '+row.media.filter(Boolean).length+' '+tr('média(s)','وسائط','media')[lang]:''}</small></span>
      {status}
    </span>
  }
  if(kind==='variants')return <span className="admin-summary-row">
    <span className="admin-summary-text"><b>{String(row.color?.[lang]??row.product)} · {String(row.size)}</b><small>{String(row.sku)} · {String(row.price)} MAD</small></span>
    <span className={'admin-stock-pill'+(Number(row.stock)<=5?' low':'')}>{tr('Stock','المخزون','Stock')[lang]} : {String(row.stock)}</span>
    {status}
  </span>
  return <span className="admin-summary-row"><span className="admin-summary-text"><b>{title}</b></span>{status}</span>
}
