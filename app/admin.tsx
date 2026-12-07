import {catalogMedia} from '@/lib/catalog-media'
import Link from 'next/link'
import {staff,supaUrl} from '@/lib/db'
import {defaultContact,defaultHome,resolveHome,money,tr,words,type Lang} from '@/lib/content'
import {changeStatus,setDelivery,signIn,signOut,updateRecord,moderateReview} from '@/app/actions'
import {defaultFaq} from '@/lib/refinement'
import {defaultSeo,labels,pages} from '@/lib/experience'
import {RecordEditor} from '@/app/admin-editor'

const tabs={
 dashboard:tr('Tableau de bord','لوحة المعلومات','Dashboard'),
 products:tr('Produits et médias','المنتجات والوسائط','Products and media'),
 categories:words.categories,variants:tr('Prix, tailles et stock','الثمن والمقاسات والمخزون','Prices, sizes and stock'),
 orders:tr('Commandes','الطلبات','Orders'),customers:tr('Clients','الزبناء','Customers'),
 shipping:words.delivery,coupons:tr('Coupons','الكوبونات','Coupons'),
 home:tr('Accueil et slider','الرئيسية والسلايدر','Home and slider'),contact:words.contact,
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
type Order={carrier_name:string|null;tracking_number:string|null;fulfillment_note:string|null;id:string;created_at:string;customer:string;phone:string;city:string;address:string;notes:string;subtotal:number;shipping:number;discount:number;total:number;status:'new'|'confirmed'|'shipped'|'delivered'|'cancelled'|'returned';order_items:{sku:string;quantity:number;price:number}[]}
const nextStatus={new:['confirmed','cancelled'],confirmed:['shipped','cancelled'],shipped:['delivered'],delivered:['returned'],cancelled:[],returned:[]} as const
export async function Admin({lang,tab,error,saved,filter}:{lang:Lang;tab?:string;error?:string;saved?:string;filter?:string}){
  const user=await staff(),base='/'+lang
  if(!user)return <main className="wrap block">
    <Link href={base}>MIPS STORE</Link><h1>{words.admin[lang]}</h1>
    {!supaUrl()?<p>{words.unavailableCheckout[lang]}</p>:<form className="panel stack" action={signIn.bind(null,lang)}>
      <label>E-mail<input name="email" type="email" autoComplete="username" required/></label>
      <label>{tr('Mot de passe','كلمة المرور','Password')[lang]}<input name="password" type="password" autoComplete="current-password" required minLength={8}/></label>
      {error&&<p role="alert">{words.error[lang]}</p>}<button className="button">{tr('Connexion','تسجيل الدخول','Sign in')[lang]}</button>
    </form>}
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
  return <main className="wrap admin-wrap">
    <header className="admin-nav"><Link href={base}>MIPS STORE</Link>
      {(['fr','ar','en'] as const).map(l=><a key={l} href={'/'+l+'/admin?tab='+section}>{l.toUpperCase()}</a>)}
      <form action={signOut.bind(null,lang)}><button>{tr('Déconnexion','خروج','Sign out')[lang]}</button></form></header>
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <p className="admin-sidebar-label">MIPS STORE · ADMIN</p>
        <nav className="admin-side-links" aria-label={words.admin[lang]}>{allowed.map(key=><Link key={key} aria-current={section===key?'page':undefined} href={base+'/admin?tab='+key}>{tabs[key][lang]}</Link>)}</nav>
      </aside>
      <section className="admin-content">
        <header className="admin-content-head">
          <p className="admin-eyebrow">MIPS STORE / {words.admin[lang]}</p>
          <h1>{tabs[section][lang]}</h1>
          <Link href={base+'/shop'}>{words.shop[lang]}</Link>
        </header>
        {saved&&<p className="admin-notice" role="status">{labels.saved[lang]}</p>}{(error||loadError)&&<p className="admin-notice" role="alert">{words.error[lang]}</p>}
    {section==='dashboard'&&<div className="admin-overview">
      <section className="kpi-grid" aria-label={tabs.dashboard[lang]}>
        {([
          ['new',tr('À confirmer','بانتظار التأكيد','To confirm'),'new'],
          ['confirmed',tr('À expédier','بانتظار الشحن','To dispatch'),'confirmed'],
          ['shipped',tr('Chez le transporteur','عند شركة التوصيل','With carrier'),'shipped'],
          ['delivered',tr('Livrées','تم تسليمها','Delivered'),'delivered'],
          ['returned',tr('Retours','المرتجعات','Returned'),'returned'],
          ['cancelled',tr('Annulées','الملغاة','Cancelled'),'cancelled']
        ] as const).map(([status,label,tone])=><Link href={base+'/admin?tab=orders&status='+status} key={status} className={'kpi-card kpi-'+tone}>
          <span>{label[lang]}</span><strong>{orders.filter(o=>o.status===status).length}</strong><small>{tabs.orders[lang]} ↗</small>
        </Link>)}
      </section>
      <section className="dashboard-secondary">
        <div className="metric"><span>{tr('Total commandes','مجموع الطلبات','Total orders')[lang]}</span><strong>{orders.length}</strong><small>{recent}</small></div>
        <div className="metric"><span>{tr('Ventes livrées','مبيعات تم توصيلها','Delivered sales')[lang]}</span><strong>{money(orders.filter(o=>o.status==='delivered').reduce((a,o)=>a+o.total,0),lang)}</strong><small>{tr('Commandes livrées uniquement','الطلبات المسلمة فقط','Delivered orders only')[lang]}</small></div>
        <div className="metric"><span>{tr('Transporteurs enregistrés','طلبات بشركة توصيل','Orders with carrier')[lang]}</span><strong>{orders.filter(o=>o.carrier_name).length}</strong><small>{tr('Renseignés manuellement','معلومات مدخلة يدوياً','Entered by staff')[lang]}</small></div>
        <div className="metric"><span>{tr('Commandes actives','الطلبات النشيطة','Active orders')[lang]}</span><strong>{orders.filter(o=>['new','confirmed','shipped'].includes(o.status)).length}</strong></div>
      </section>
      <section className="dashboard-quick">
        <div><h2>{tr('Traitement des commandes','معالجة الطلبات','Order processing')[lang]}</h2><p>{tr('Les statistiques reflètent les statuts enregistrés, pas les mises à jour automatiques du transporteur.','الإحصائيات كتتحسب من حالات الطلبات المسجلة، ماشي تحديثات شركة التوصيل أوتوماتيكياً.','Statistics reflect stored statuses, not live carrier updates.')[lang]}</p></div>
        <Link className="button" href={base+'/admin?tab=orders'}>{tr('Gérer les commandes','تسيير الطلبات','Manage orders')[lang]}</Link>
      </section>
      <div className="admin-recent"><h2>{tr('Dernières commandes','آخر الطلبات','Recent orders')[lang]}</h2>
        {orders.slice(0,8).map(o=><Link key={o.id} href={base+'/admin?tab=orders&status='+o.status} className="recent-row">
          <span><b>{o.customer}</b><small>{new Date(o.created_at).toLocaleDateString(lang,{timeZone:'Africa/Casablanca'})}</small></span>
          <span className={'order-status status-'+o.status}>{words[o.status][lang]}</span><strong>{money(o.total,lang)}</strong>
        </Link>)}
        {!orders.length&&<p>{words.empty[lang]}</p>}
      </div>
    </div>}
    {section==='orders'&&<div className="orders-workspace">
      <nav className="order-filters" aria-label={tabs.orders[lang]}>
        {([
          ['',tr('Toutes','الكل','All')],
          ['new',tr('Nouvelles','جديدة','New')],
          ['confirmed',tr('Confirmées','مؤكدة','Confirmed')],
          ['shipped',tr('Expédiées','عند شركة التوصيل','Dispatched')],
          ['delivered',tr('Livrées','تم توصيلها','Delivered')],
          ['cancelled',tr('Annulées','ملغاة','Cancelled')],
          ['returned',tr('Retours','راجعة','Returned')]
        ] as const).map(([status,label])=><Link key={status} className="order-filter" aria-current={(filter??'')===status?'page':undefined} href={base+'/admin?tab=orders'+(status?'&status='+status:'')}>{label[lang]} <b>{status?orders.filter(o=>o.status===status).length:orders.length}</b></Link>)}
      </nav>
      <div className="orders-list">
        {orders.filter(o=>!filter||o.status===filter).map(o=><article className="order-panel" key={o.id}>
          <header className="order-panel-head">
            <div><h3>{o.customer}</h3><small>{new Date(o.created_at).toLocaleString(lang,{timeZone:'Africa/Casablanca'})} · <bdi>{o.id.slice(0,8)}</bdi></small></div>
            <span className={'order-status status-'+o.status}>{words[o.status][lang]}</span>
            <strong>{money(o.total,lang)}</strong>
          </header>
          <div className="order-info-grid">
            <div><small>{words.phone[lang]}</small><a href={'tel:'+o.phone}><bdi>{o.phone}</bdi></a></div>
            <div><small>{words.address[lang]}</small><p>{o.city} · {o.address}</p></div>
            <div><small>{tr('Articles','المنتجات المطلوبة','Items')[lang]}</small><p>{o.order_items.map(item=>item.sku+' × '+item.quantity).join(' · ')}</p></div>
            {o.notes&&<div><small>{words.notes[lang]}</small><p>{o.notes}</p></div>}
          </div>
          <div className="order-actions">
            {nextStatus[o.status].length>0&&<form action={changeStatus.bind(null,lang,o.id)} className="order-action-form">
              <label>{tr('Changer le statut','تغيير حالة الطلب','Change status')[lang]}
                <select name="status" aria-label={words.track[lang]}>{nextStatus[o.status].map(s=><option key={s} value={s}>{words[s][lang]}</option>)}</select>
              </label><button className="button">{words.save[lang]}</button>
            </form>}
            <details className="carrier-details"><summary>{tr('Société de livraison et suivi','شركة التوصيل والتتبع','Carrier and tracking')[lang]} {o.carrier_name?'· '+o.carrier_name:''}</summary>
              <form action={setDelivery.bind(null,lang,o.id)} className="carrier-form">
                <label>{tr('Société de livraison','شركة التوصيل','Carrier')[lang]}<input name="carrier" maxLength={100} defaultValue={o.carrier_name??''} placeholder={tr('Nom du transporteur','اسم شركة التوصيل','Carrier name')[lang]}/></label>
                <label>{tr('Numéro de suivi','رقم التتبع','Tracking number')[lang]}<input name="tracking" maxLength={120} defaultValue={o.tracking_number??''}/></label>
                <label>{tr('Note interne','ملاحظة داخلية','Internal note')[lang]}<textarea name="note" maxLength={500} defaultValue={o.fulfillment_note??''}/></label>
                <button className="button">{words.save[lang]}</button>
              </form>
            </details>
          </div>
        </article>)}
        {!orders.filter(o=>!filter||o.status===filter).length&&<p>{words.empty[lang]}</p>}
      </div>
    </div>}
    {section==='customers'&&<div className="admin-grid">{[...new Set(orders.map(o=>o.phone))].map(phone=>{
      const list=orders.filter(o=>o.phone===phone)
      return <article className="panel" key={phone}><h3>{list[0].customer}</h3><a href={'tel:'+phone}>{phone}</a><p>{tabs.orders[lang]} · {list.length}</p></article>
    })}</div>}
    {!['dashboard','orders','customers'].includes(section)&&<Editor lang={lang} section={section} client={user.client}/>}
      </section>
    </div>
  </main>
}
async function Editor({lang,section,client}:{lang:Lang;section:Tab;client:NonNullable<Awaited<ReturnType<typeof staff>>>['client']}){
  const edit=updateRecord.bind(null,lang,section)
  if(section==='store_pages'){
    const {data,error}=await client.from('store_pages').select('*')
    return <section className="admin-grid">{pages.map(page=><details key={page.slug}><summary>{page.title[lang]}</summary><RecordEditor lang={lang} value={data?.find(r=>r.slug===page.slug)??page} kind={section} action={edit}/></details>)}{error&&<p role="alert">{words.error[lang]}</p>}</section>
  }
  if(section==='reviews'){
    const {data,error}=await client.from('product_reviews').select('id,product,rating,body,approved,photo_path,created_at').order('created_at',{ascending:false}).limit(100)
    return <section className="admin-grid">{data?.map(r=><form className="panel stack" key={r.id} action={moderateReview.bind(null,lang,r.id,!r.approved)}><h3>{r.product} · {r.rating}/5</h3><time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString(lang)}</time><p>{r.body}</p>{r.photo_path&&<a href={'/api/review-photo/'+r.id}><img src={'/api/review-photo/'+r.id} alt={labels.review[lang]} width="100" height="100"/></a>}<button className="button">{r.approved?tr('Masquer','إخفاء','Hide')[lang]:tr('Publier','نشر','Publish')[lang]}</button></form>)}{!data?.length&&!error&&<p>{words.empty[lang]}</p>}{error&&<p role="alert">{words.error[lang]}</p>}</section>
  }
  if(section==='media'){
    const {data,error}=await client.storage.from('mips-media').list('',{limit:100,sortBy:{column:'name',order:'asc'}})
    return <div className="stack"><Link href={'/'+lang+'/admin?tab=home'}>{tabs.home[lang]}</Link><Link href={'/'+lang+'/admin?tab=products'}>{tabs.products[lang]}</Link>{error&&<p role="alert">{words.error[lang]}</p>}{data?.map(item=><a key={item.id??item.name} href={client.storage.from('mips-media').getPublicUrl(item.name).data.publicUrl}>{item.name}</a>)}</div>
  }
  if(section==='contact'||section==='home'||section==='seo'){
    const r=await client.from('settings').select('value').eq('key',section).maybeSingle()
    return <RecordEditor lang={lang} value={JSON.parse(JSON.stringify(section==='home'?{...resolveHome(r.data?.value),faq:r.data?.value.faq??defaultFaq,slides:resolveHome(r.data?.value).slides.map((slide:NonNullable<typeof defaultHome.slides>[number])=>({mobileImage:'',mobilePosition:'bottom',cta:{fr:'',ar:'',en:''},href:'/shop',...slide}))}:r.data?.value??(section==='seo'?defaultSeo:defaultContact)))} kind={section} action={edit}/>
  }
  if(!Object.hasOwn(templates,section))return null
  const key=section as keyof typeof templates
  const r=await client.from(key).select('*').limit(250)
  return <section className="admin-grid">
    <details><summary>{tr('Ajouter','إضافة','Add')[lang]}</summary><RecordEditor lang={lang} value={templates[key]} kind={key} action={edit}/></details>
    {(r.data??[]).filter(row=>key!=='staff'||row.role!=='owner').map((row,index)=><details key={String(row.slug??row.sku??row.code??row.id??index)}>
      <summary>{String(row.title?.[lang]??row.city?.[lang]??row.sku??row.code??row.id)}</summary>
      <RecordEditor lang={lang} value={key==='shipping'?{...row,estimate:row.estimate??blank}:key==='products'?{...row,media:catalogMedia(row.slug,row.media)}:row} kind={key} action={edit}/>
    </details>)}
    {r.error&&<p role="alert">{words.error[lang]}</p>}
  </section>
}
