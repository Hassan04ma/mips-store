import Link from 'next/link'
import {staff,supaUrl} from '@/lib/db'
import {defaultContact,defaultHome,resolveHome,money,tr,words,type Lang} from '@/lib/content'
import {changeStatus,signIn,signOut,updateRecord,moderateReview} from '@/app/actions'
import {defaultFaq} from '@/lib/refinement'
import {defaultSeo,labels,pages} from '@/lib/experience'
import {RecordEditor} from '@/app/admin-editor'

const tabs={
 dashboard:tr('Tableau de bord','لوحة المعلومات','Dashboard'),
 products:tr('Produits','المنتجات','Products'),
 categories:words.categories,variants:tr('Prix, tailles et stock','الثمن والمقاسات والمخزون','Prices, sizes and stock'),
 orders:tr('Commandes','الطلبات','Orders'),customers:tr('Clients','الزبناء','Customers'),
 shipping:words.delivery,coupons:tr('Coupons','كوبونات التخفيض','Discount coupons'),
 home:tr('Accueil et slider','الرئيسية والسلايدر','Homepage and slider'),contact:words.contact,
 store_pages:labels.policies,seo:labels.seo,reviews:labels.reviews,media:labels.media,
 staff:tr('Équipe','الموظفون','Staff')
}
type Tab=keyof typeof tabs
const access:Record<string,Tab[]>={
 owner:Object.keys(tabs) as Tab[],
 catalog:['dashboard','products','categories','variants','coupons','home','reviews','media'],
 fulfillment:['dashboard','orders','customers','shipping']
}
const blank=tr('','','')
const templates={
 products:{slug:'',category:'sabots',title:blank,description:blank,media:[],featured:false,new_arrival:false,active:false},
 categories:{slug:'',title:blank,active:false},
 variants:{sku:'',product:'',color:blank,size:40,price:220,old_price:null,stock:0,active:false},
 shipping:{code:'',city:blank,fee:0,free_from:null,estimate:blank,active:false},
 coupons:{code:'',percent:10,active:false},
 staff:{id:'',role:'catalog'}
}
type Order={id:string;created_at:string;customer:string;phone:string;city:string;address:string;notes:string;subtotal:number;shipping:number;discount:number;total:number;status:'new'|'confirmed'|'shipped'|'delivered'|'cancelled'|'returned';order_items:{sku:string;quantity:number;price:number}[]}
const nextStatus={new:['confirmed','cancelled'],confirmed:['shipped','cancelled'],shipped:['delivered'],delivered:['returned'],cancelled:[],returned:[]} as const
const navGroups:Record<string,Tab[]>={catalog:['dashboard'],sales:['orders','customers','products','categories'],store:['coupons','variants','reviews','home','store_pages','media','shipping','contact','seo'],system:['staff']}
const groupLabels={catalog:tr('Catalogue','الكتالوغ','Catalog'),sales:tr('Ventes','المبيعات','Sales'),store:tr('Boutique','المتجر','Store'),system:tr('Administration','الإدارة','Administration')}
export async function Admin({lang,tab,error,saved}:{lang:Lang;tab?:string;error?:string;saved?:string}){
  const user=await staff(),base='/'+lang
  if(!user)return <main className="admin-login-page">
    <div className="admin-login-brand"><img src="/assets/logo.webp" alt="MIPS STORE" width={48} height={48} style={{objectFit:"contain",borderRadius:8}}/><span>MIPS STORE</span></div>
    <section className="admin-login-card">
      <p className="admin-eyebrow">MIPS STORE · ADMINISTRATION</p><h1>{words.admin[lang]}</h1>
      <p className="admin-login-intro">{tr('Connectez-vous pour gérer votre boutique.','سجّل الدخول لإدارة متجرك.','Sign in to manage your store.')[lang]}</p>
      {!supaUrl()?<p role="alert">{words.unavailableCheckout[lang]}</p>:<form className="stack" action={signIn.bind(null,lang)}>
        <label>E-mail<input name="email" type="email" autoComplete="username" required/></label>
        <label>{tr('Mot de passe','كلمة المرور','Password')[lang]}<input name="password" type="password" autoComplete="current-password" required minLength={8}/></label>
        {error&&<p role="alert">{words.error[lang]}</p>}<button className="admin-primary-button">{tr('Se connecter','تسجيل الدخول','Sign in')[lang]}</button>
      </form>}
      <Link href={base} className="admin-back-store">{tr('Retour à la boutique','العودة إلى المتجر','Back to storefront')[lang]}</Link>
    </section>
  </main>
  const allowed=access[user.role],section=allowed.includes(tab as Tab)?tab as Tab:'dashboard'
  let orders:Order[]=[]
  let loadError=false
  if(['orders','customers','dashboard'].includes(section)&&['owner','fulfillment'].includes(user.role)){
    const r=await user.client.from('orders').select('*,order_items(sku,quantity,price)').order('created_at',{ascending:false}).limit(300)
    orders=(r.data??[]) as Order[]
    loadError=Boolean(r.error)
  }
  const recent=tr('300 dernières commandes','آخر 300 طلب','Latest 300 orders')[lang]
  return <div className="admin-shell" style={{background:"#f1f3f5"}}><div style={{position:"fixed",insetInlineStart:0,top:0,bottom:0,width:54,background:"#124c43",color:"white",display:"flex",flexDirection:"column",alignItems:"center",gap:22,paddingTop:18,zIndex:20}}><img src="/assets/logo.webp" alt="MIPS STORE" width={40} height={40} style={{objectFit:"contain",borderRadius:8,background:"white"}}/>{(["dashboard","orders","customers","products","categories","coupons"] as Tab[]).filter(k=>allowed.includes(k)).map((k,i)=><Link key={k} href={base+"/admin?tab="+k} title={tabs[k][lang]} style={{color:"white",fontSize:22}}>{["▦","▤","♙","□","◇","▥"][i]}</Link>)}</div>
    <aside className="admin-sidebar" style={{paddingInlineStart:66,background:"#fff"}}>
      <Link href={base+'/admin'} className="admin-sidebar-brand"><img src="/assets/logo.webp" alt="MIPS STORE" width={48} height={48} style={{objectFit:"contain",borderRadius:8}}/><span><b>MIPS STORE</b><small>CONTROL PANEL</small></span></Link>
      <div className="admin-sidebar-caption">{tr('ESPACE DE TRAVAIL','مساحة العمل','WORKSPACE')[lang]}</div>
      <nav className="admin-sidebar-nav" aria-label={tr('Navigation administration','قائمة الإدارة','Admin navigation')[lang]}>
        {Object.entries(navGroups).map(([group,keys])=>{
          const visible=keys.filter(key=>allowed.includes(key))
          return visible.length?<section className="admin-nav-group" key={group}><p>{groupLabels[group as keyof typeof groupLabels][lang]}</p>
            {visible.map(key=><Link key={key} href={base+'/admin?tab='+key} aria-current={section===key?'page':undefined} className="admin-side-link"><span className="admin-nav-symbol" aria-hidden="true">{({dashboard:'▦',products:'□',categories:'◇',variants:'◈',coupons:'%',orders:'▤',customers:'♙',reviews:'☆',home:'⌂',store_pages:'▧',media:'▣',shipping:'⇢',contact:'✉',seo:'⌕',staff:'♧'} as Record<string,string>)[key]}</span><span>{tabs[key][lang]}</span></Link>)}
          </section>:null
        })}
      </nav>
      <div className="admin-sidebar-bottom">
        <div className="admin-role-chip"><span className="admin-online-dot"/><span>{user.role==='owner'?'Owner':user.role==='catalog'?'Catalog':'Fulfillment'}</span></div>
        <Link href={base} className="admin-store-link">↗ {tr('Voir la boutique','عرض المتجر','View storefront')[lang]}</Link>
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
        {saved&&<p className="admin-alert success" role="status">{labels.saved[lang]}</p>}{(error||loadError)&&<p className="admin-alert error" role="alert">{words.error[lang]}</p>}
        {section==='dashboard'&&<Dashboard lang={lang} allowed={allowed} orders={orders} published={await user.client.from("products").select("slug",{count:"exact",head:true}).eq("active",true).then(r=>r.count)}/>}
        {section==='orders'&&<div className="admin-orders-grid">{orders.map(o=><article className="admin-order-card" key={o.id}>
          <div className="admin-order-heading"><div><span className="admin-card-kicker">{tr('Commande','طلب','Order')[lang]}</span><small><bdi>#{o.id.slice(0,8)}</bdi></small></div><span className={'admin-status status-'+o.status}>{words[o.status][lang]}</span></div>
          <h3>{o.customer}</h3><p className="admin-order-total">{money(o.total,lang)}</p><small>{new Date(o.created_at).toLocaleString(lang,{timeZone:'Africa/Casablanca'})}</small>
          <a href={'tel:'+o.phone}><bdi>{o.phone}</bdi></a><p>{o.city} · {o.address}</p>{o.notes&&<p>{o.notes}</p>}
          <ul>{o.order_items.map(item=><li key={item.sku}>{item.sku} × {item.quantity}</li>)}</ul>
          {nextStatus[o.status].length>0&&<form className="admin-order-action" action={changeStatus.bind(null,lang,o.id)}>
            <select aria-label={words.track[lang]} name="status">{nextStatus[o.status].map(s=><option key={s} value={s}>{words[s][lang]}</option>)}</select><button className="admin-primary-button">{words.save[lang]}</button></form>}
        </article>)}</div>}
        {section==='customers'&&<div className="admin-customers-grid">{[...new Set(orders.map(o=>o.phone))].map(phone=>{
          const list=orders.filter(o=>o.phone===phone)
          return <article className="admin-customer-card" key={phone}><span className="admin-customer-avatar">{list[0].customer.slice(0,1).toUpperCase()}</span><div><h3>{list[0].customer}</h3><a href={'tel:'+phone}>{phone}</a><p>{tabs.orders[lang]} · {list.length}</p><small>{money(list.reduce((sum,o)=>sum+o.total,0),lang)}</small></div></article>
        })}</div>}
        {!['dashboard','orders','customers'].includes(section)&&<Editor lang={lang} section={section} client={user.client}/>}
      </main>
    </div>
  </div>
}
function Dashboard({lang,allowed,orders,published}:{lang:Lang;allowed:Tab[];orders:Order[];published:number|null}){
  const metric=(title:string,value:string|number,detail:string)=> <article className="admin-stat-card" key={title}><span>{title}</span><strong>{value}</strong><small>{detail}</small></article>
  const total=orders.filter(o=>o.status==='delivered').reduce((sum,o)=>sum+o.total,0)
  return <div className="admin-dashboard">
    <section className="admin-panel" style={{background:"white",padding:22,display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><h2>{tr("Bienvenue dans votre boutique","مرحبا بك في متجرك","Welcome to your store")[lang]}</h2><p>{tr("Suivez vos ventes, vos commandes et votre catalogue au même endroit.","تابع المبيعات والطلبات والمنتجات في مكان واحد.","Track sales, orders and catalog in one place.")[lang]}</p></div>{allowed.includes("products")&&<Link className="admin-primary-button" href={"/"+lang+"/admin?tab=products"}>+ {tr("Ajouter un produit","إضافة منتج","Add product")[lang]}</Link>}</section>
    <section className="admin-stats-grid" style={{gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))"}}>
      {allowed.includes("orders")&&<>{metric(tr("Commandes","الطلبات","Orders")[lang],orders.length,tr("300 dernières","آخر 300","Latest 300")[lang])}{metric(tr("Ventes livrées","المبيعات المسلمة","Delivered sales")[lang],money(total,lang),"")}{metric(tr("À confirmer","للتأكيد","To confirm")[lang],orders.filter(o=>o.status==="new").length,"")}</>}
      {metric(tr("Produits publiés","المنتجات المنشورة","Published products")[lang],published??"—","")}
    </section>
    {allowed.includes("orders")&&<section className="admin-panel" style={{background:"white",padding:20}}><h2>{tr("Suivi de toutes les commandes","تتبع جميع الطلبات","Order tracking")[lang]}</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:12,marginTop:16}}>{(["new","confirmed","shipped","delivered","returned","cancelled"] as const).map((status,i)=><Link key={status} href={"/"+lang+"/admin?tab=orders"} style={{background:["#fcf8e7","#eaf3fc","#edf7fb","#e8faf1","#fff0f2","#eef1f5"][i],border:"1px solid #e0e5e8",borderRadius:12,padding:18,color:["#935000","#16489c","#00627c","#086849","#9d174d","#334155"][i],display:"grid",gap:12}}><b>{words[status][lang]}</b><strong style={{fontSize:26}}>{orders.filter(o=>o.status===status).length}</strong><small>{tr("Voir les commandes","عرض الطلبات","View orders")[lang]} →</small></Link>)}</div></section>}
    {allowed.includes('orders')&&<section className="admin-panel admin-recent-panel"><div className="admin-panel-heading"><div><p className="admin-eyebrow">MIPS STORE</p><h2>{tr('Dernières commandes','أحدث الطلبات','Latest orders')[lang]}</h2></div><Link href={'/'+lang+'/admin?tab=orders'}>{tr('Voir tout','عرض الكل','View all')[lang]} →</Link></div>
      {orders.slice(0,6).length?<div className="admin-table-scroll"><table className="admin-data-table"><thead><tr><th>{tr('Référence','المرجع','Reference')[lang]}</th><th>{tr('Client','الزبون','Customer')[lang]}</th><th>{tr('Date','التاريخ','Date')[lang]}</th><th>{tr('Statut','الحالة','Status')[lang]}</th><th>{tr('Total','المجموع','Total')[lang]}</th></tr></thead><tbody>{orders.slice(0,6).map(o=><tr key={o.id}><td><bdi>#{o.id.slice(0,8)}</bdi></td><td>{o.customer}</td><td>{new Date(o.created_at).toLocaleDateString(lang,{timeZone:'Africa/Casablanca'})}</td><td><span className={'admin-status status-'+o.status}>{words[o.status][lang]}</span></td><td>{money(o.total,lang)}</td></tr>)}</tbody></table></div>:<p className="admin-empty-state">{words.empty[lang]}</p>}
    </section>}
    <section className="admin-quick-links"><h2>{tr('Accès rapides','وصول سريع','Quick access')[lang]}</h2><div>{allowed.filter(k=>!['dashboard','staff'].includes(k)).slice(0,8).map(k=><Link key={k} href={'/'+lang+'/admin?tab='+k}><span>{tabs[k][lang]}</span><b>↗</b></Link>)}</div></section>
  </div>
}
async function Editor({lang,section,client}:{lang:Lang;section:Tab;client:NonNullable<Awaited<ReturnType<typeof staff>>>['client']}) {
  const edit=updateRecord.bind(null,lang,section)
  if(section==='store_pages'){
    const {data,error}=await client.from('store_pages').select('*')
    return <section className="admin-editor-list">{pages.map(page=><details key={page.slug}><summary>{page.title[lang]}</summary><RecordEditor lang={lang} value={data?.find(r=>r.slug===page.slug)??page} kind={section} action={edit}/></details>)}{error&&<p role="alert">{words.error[lang]}</p>}</section>
  }
  if(section==='reviews'){
    const {data,error}=await client.from('product_reviews').select('id,product,rating,body,approved,photo_path,created_at').order('created_at',{ascending:false}).limit(100)
    return <section className="admin-reviews-grid">{data?.map(r=><form className="admin-review-card" key={r.id} action={moderateReview.bind(null,lang,r.id,!r.approved)}><div className="admin-review-top"><b>{r.product}</b><span className={'admin-status '+(r.approved?'status-delivered':'status-new')}>{r.approved?tr('Publié','منشور','Published')[lang]:tr('À modérer','بانتظار المراجعة','Pending review')[lang]}</span></div><h3>{r.rating}/5</h3><time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString(lang)}</time><p>{r.body}</p>{r.photo_path&&<a href={'/api/review-photo/'+r.id}><img src={'/api/review-photo/'+r.id} alt={labels.review[lang]} width="180" height="180"/></a>}<button className="admin-primary-button">{r.approved?tr('Masquer','إخفاء','Hide')[lang]:tr('Approuver','الموافقة','Approve')[lang]}</button></form>)}{!data?.length&&!error&&<p className="admin-empty-state">{words.empty[lang]}</p>}{error&&<p role="alert">{words.error[lang]}</p>}</section>
  }
  if(section==='media'){
    const {data,error}=await client.storage.from('mips-media').list('',{limit:100,sortBy:{column:'name',order:'asc'}})
    return <div className="admin-media-list"><div className="admin-media-shortcuts"><Link href={'/'+lang+'/admin?tab=home'}>{tabs.home[lang]}</Link><Link href={'/'+lang+'/admin?tab=products'}>{tabs.products[lang]}</Link></div>{error&&<p role="alert">{words.error[lang]}</p>}{data?.map(item=><a key={item.id??item.name} href={client.storage.from('mips-media').getPublicUrl(item.name).data.publicUrl}>{item.name}</a>)}</div>
  }
  if(section==='contact'||section==='home'||section==='seo'){
    const r=await client.from('settings').select('value').eq('key',section).maybeSingle()
    return <RecordEditor lang={lang} value={JSON.parse(JSON.stringify(section==='home'?{...resolveHome(r.data?.value),faq:r.data?.value.faq??defaultFaq,slides:resolveHome(r.data?.value).slides.map((slide:NonNullable<typeof defaultHome.slides>[number])=>({mobileImage:'',mobilePosition:'bottom',cta:{fr:'',ar:'',en:''},href:'/shop',...slide}))}:r.data?.value??(section==='seo'?defaultSeo:defaultContact)))} kind={section} action={edit}/>
  }
  if(!Object.hasOwn(templates,section))return null
  const key=section as keyof typeof templates
  const r=await client.from(key).select('*').limit(250)
  return <section className="admin-editor-list">
    <details className="admin-add-record"><summary>{tr('Ajouter un élément','إضافة عنصر','Add new item')[lang]} +</summary><RecordEditor lang={lang} value={templates[key]} kind={key} action={edit}/></details>
    {(r.data??[]).filter(row=>key!=='staff'||row.role!=='owner').map((row,index)=><details key={String(row.slug??row.sku??row.code??row.id??index)}>
      <summary>{String(row.title?.[lang]??row.city?.[lang]??row.sku??row.code??row.id)}</summary>
      <RecordEditor lang={lang} value={key==='shipping'?{...row,estimate:row.estimate??blank}:row} kind={key} action={edit}/>
    </details>)}
    {r.error&&<p role="alert">{words.error[lang]}</p>}
  </section>
}
