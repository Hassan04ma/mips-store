import Link from 'next/link'
import type {Carrier} from './admin-operations'
import {changeStatus,deleteOrders,setDelivery} from '@/app/actions'
import {OrderBulkBar,OrderDelete} from './admin-moderation'
import {money,tr,words,type Lang,type Translation} from '@/lib/content'
import {orderLabel,orderStatuses,orderTransitions,type Order} from '@/lib/orders'
import type {OrderCustomer,OrderMetrics} from '@/lib/admin-orders'
import {orderNumber,ordersSummaryMessage,whatsappLink,whatsappNumber,type MessageTemplates} from '@/lib/whatsapp-messages'
import {OrderShare} from './admin-order-share'
import {PrintOrders} from './account-client'

const copy={
  carrier:tr('Transporteur','شركة التوصيل','Carrier'),
  tracking:tr('N° de suivi transporteur','رقم تتبع شركة التوصيل','Carrier tracking number'),
  link:tr('Lien de suivi transporteur (https://…)','رابط التتبع لدى شركة التوصيل (https://…)','Carrier tracking link (https://…)'),
  code:tr('N° de suivi client','رقم التتبع للزبون','Customer tracking no.'),
  history:tr('Historique des statuts','سجل تغييرات الحالة','Status history'),
  note:tr('Note interne','ملاحظة داخلية','Internal note'),
  status:tr('Statut','الحالة','Status'),
  all:tr('Tous les statuts','كل الحالات','All statuses'),
  search:tr('N° de suivi (MIPS-…), téléphone, nom, ville ou référence','رقم التتبع (MIPS-…) أو الهاتف أو الاسم أو المدينة أو رقم الطلب','Tracking no. (MIPS-…), phone, name, city or reference'),
  export:tr('Exporter en CSV','تصدير CSV','Export CSV'),
  days:tr('jours','أيام','days'),
  orders:tr('Commandes reçues','الطلبات الواردة','Orders received'),
  revenue:tr('Chiffre d’affaires livré','إيرادات الطلبات المسلّمة','Delivered revenue'),
  daily:tr('Évolution par date de commande','التطور حسب تاريخ الطلب','Performance by order date'),
  recent:tr('Dernières commandes','أحدث الطلبات','Latest orders'),
  view:tr('Voir toutes les commandes','عرض كل الطلبات','View all orders'),
  previous:tr('Précédent','السابق','Previous'),
  next:tr('Suivant','التالي','Next'),
}

export function Pager({url,page,more,lang}:{url:string;page:number;more:boolean;lang:Lang}){
  if(page===1&&!more)return null
  return <nav className="admin-pages" aria-label={tr('Pages de résultats','صفحات النتائج','Result pages')[lang]}>
    {page>1&&<Link href={url+'&page='+(page-1)}>{copy.previous[lang]}</Link>}
    <span>{page}</span>
    {more&&<Link href={url+'&page='+(page+1)}>{copy.next[lang]}</Link>}
  </nav>
}

const site=(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')
const when=(value:string,lang:Lang)=>new Date(value).toLocaleString(lang,{timeZone:'Africa/Casablanca'})

function OrderTracking({order,lang,templates}:{order:Order;lang:Lang;templates?:MessageTemplates|null}){
  if(!order.tracking_code)return null
  const events=[...(order.order_status_events??[])].sort((a,b)=>a.created_at.localeCompare(b.created_at))
  return <section style={{marginBlock:8}}>
    <p style={{margin:0}}>{copy.code[lang]} : <strong dir="ltr" data-testid="admin-tracking-code">{order.tracking_code}</strong> · <bdi>{orderNumber(order.id)}</bdi></p>
    <OrderShare lang={lang} phone={whatsappNumber(order.phone)} status={order.status} site={site} templates={templates}
      order={{id:order.id,customer:order.customer,tracking_code:order.tracking_code,total:order.total,carrier_name:order.carrier_name,tracking_number:order.tracking_number,
        items:order.order_items.map(line=>({title:line.product_snapshot?.title,color:line.product_snapshot?.color,size:line.product_snapshot?.size??null,quantity:line.quantity}))}}/>
    {events.length>0&&<details><summary>{copy.history[lang]} ({events.length})</summary>
      <ol style={{margin:'8px 0',paddingInlineStart:18,display:'grid',gap:4}}>{events.map((event,index)=><li key={index}>
        <span className={'admin-status status-'+event.status}>{orderLabel(event.status)[lang]}</span> <time dateTime={event.created_at}>{when(event.created_at,lang)}</time>
        {event.previous_status&&<small> · {orderLabel(event.previous_status)[lang]} →</small>}
      </li>)}</ol>
    </details>}
  </section>
}

function OrderContact({order,lang}:{order:Order;lang:Lang}){
  const phone=whatsappNumber(order.phone)
  return <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',marginBlock:8}}>
    <bdi>{order.phone}</bdi>
    {phone&&<a className="admin-primary-button" href={'tel:+'+phone} style={{textDecoration:'none'}}>☎ {tr('Appeler','اتصال','Call')[lang]}</a>}
  </div>
}

export function Orders({lang,orders,filter,carriers,page,count,canDelete=false,templates}:{lang:Lang;orders:Order[];filter:{q:string;status:string;city?:string;from?:string;to?:string};page:number;count:number;carriers:Carrier[];canDelete?:boolean;templates?:MessageTemplates|null}){
  const base='/'+lang+'/admin'
  const params=new URLSearchParams({q:filter.q,status:filter.status,...(filter.city?{city:filter.city}:{}),...(filter.from?{from:filter.from}:{}),...(filter.to?{to:filter.to}:{})})
  const back=params.toString()+(page>1?'&page='+page:'')
  const remove=deleteOrders.bind(null,lang)
  return <>
    <form className="admin-panel order-filters" action={base}>
      <input type="hidden" name="tab" value="orders"/>
      <label>{words.search[lang]}<input type="search" name="q" defaultValue={filter.q} maxLength={100} placeholder={copy.search[lang]}/></label>
      <label>{copy.status[lang]}<select name="status" defaultValue={filter.status}>
        <option value="">{copy.all[lang]}</option>{orderStatuses.map(s=><option key={s} value={s}>{orderLabel(s)[lang]}</option>)}
      </select></label>
      <label>{tr('Ville','المدينة','City')[lang]}<input name="city" defaultValue={filter.city} maxLength={60} data-testid="order-filter-city"/></label>
      <label>{tr('Du','من','From')[lang]}<input type="date" name="from" defaultValue={filter.from}/></label>
      <label>{tr('Au','إلى','To')[lang]}<input type="date" name="to" defaultValue={filter.to}/></label>
      <button className="admin-primary-button">{words.search[lang]}</button>
      <PrintOrders label={tr('Imprimer la liste','طباعة القائمة','Print list')[lang]}/>
      <a href={'/api/admin/orders/export?lang='+lang+'&'+params}>{copy.export[lang]}</a>
    </form>
    {(()=>{
      const phone=whatsappNumber(filter.q)
      const own=phone?orders.filter(order=>whatsappNumber(order.phone)===phone&&order.tracking_code):[]
      if(!phone||!own.length)return null
      const text=ordersSummaryMessage(lang,own.map(order=>({id:order.id,tracking_code:order.tracking_code!,total:order.total,statusLabel:orderLabel(order.status)[lang],created_at:order.created_at})),site)
      return <div className="admin-panel" style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center',justifyContent:'space-between'}}>
        <span>{tr('Commandes de ce numéro','طلبات هذا الرقم','Orders of this number')[lang]} : <strong>{own.length}</strong></span>
        <a className="admin-primary-button" data-testid="whatsapp-orders-summary" style={{background:'#08783e',color:'#fff',textDecoration:'none'}} target="_blank" rel="noopener noreferrer"
          href={whatsappLink(phone,text)}>{tr('Envoyer la liste de ses commandes (WhatsApp)','إرسال قائمة طلباته عبر واتساب','Send their order list (WhatsApp)')[lang]}</a>
      </div>
    })()}
    {canDelete&&orders.length>0&&<OrderBulkBar lang={lang} action={remove} back={back}/>}
    {!orders.length&&<p className="admin-empty-state">{words.empty[lang]}</p>}
    <div className="admin-orders-grid">{orders.map(o=><article className="admin-order-card" key={o.id} data-order={o.id}>
      <div className="admin-order-heading">{canDelete&&<input type="checkbox" name="ids" value={o.id} form="orders-bulk" aria-label={'#'+o.id}/>}<small><bdi>#{o.id}</bdi></small><span className={'admin-status status-'+o.status}>{orderLabel(o.status)[lang]}</span><PrintOrders id={o.id} label={tr('Imprimer','طباعة','Print')[lang]}/></div>
      <h3>{o.customer}</h3><p className="admin-order-total">{money(o.total,lang)}</p>
      <time dateTime={o.created_at}>{new Date(o.created_at).toLocaleString(lang,{timeZone:'Africa/Casablanca'})}</time>
      <OrderContact order={o} lang={lang}/><OrderTracking order={o} lang={lang} templates={templates}/><p>{o.city} · {o.address}</p>{o.notes&&<p>{o.notes}</p>}
      <ul>{o.order_items.map(item=>{const snap=(item.product_snapshot??{}) as {title?:Record<string,string>;color?:Record<string,string>;size?:number};return <li key={item.sku}>{snap.title?.[lang]?snap.title[lang]+' · '+(snap.color?.[lang]??'')+' · '+snap.size:item.sku} × {item.quantity} · {money(item.price*item.quantity,lang)}</li>})}</ul>
      {o.tracking_code&&<p className="print-only"><b>{o.tracking_code}</b> · {o.phone}</p>}
      <section aria-label={copy.status[lang]} style={{marginBlock:12}}>
        <strong>{copy.status[lang]}</strong>
        <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBlock:8}}>
          {orderStatuses.map(status=><form key={status} action={changeStatus.bind(null,lang,o.id)} style={{margin:0}}>
            <button type="submit" name="status" value={status} disabled={!orderTransitions[o.status]?.includes(status)} aria-current={o.status===status?'step':undefined} className={'admin-status status-'+status} style={{border:o.status===status?'2px solid currentColor':'1px solid currentColor',padding:'8px 10px',borderRadius:8,opacity:o.status===status||orderTransitions[o.status]?.includes(status)?1:0.45,cursor:orderTransitions[o.status]?.includes(status)?'pointer':'default',fontWeight:o.status===status?700:500}}>{o.status===status?'✓ ':''}{orderLabel(status)[lang]}</button>
          </form>)}
        </div>
      </section>
      <details className="admin-delivery-fields"><summary>{words.delivery[lang]}</summary>
        <form className="stack" action={setDelivery.bind(null,lang,o.id)}>
          <label>{copy.carrier[lang]}<select name="carrier" defaultValue={o.carrier_name??''}>
            <option value="">—</option>
            {o.carrier_name&&!carriers.some(carrier=>carrier.name===o.carrier_name)&&<option value={o.carrier_name}>{o.carrier_name}</option>}
            {carriers.map(carrier=><option key={carrier.code} value={carrier.name}>{carrier.name}</option>)}
          </select></label>
          <label>{copy.tracking[lang]}<input name="tracking" maxLength={120} defaultValue={o.tracking_number??''}/></label>
          <label>{copy.link[lang]}<input name="link" type="url" dir="ltr" maxLength={500} pattern="https://.+" placeholder="https://" defaultValue={o.carrier_tracking_url??''}/></label>
          <label>{copy.note[lang]}<textarea name="note" maxLength={500} defaultValue={o.fulfillment_note??''}/></label>
          <button className="admin-primary-button">{words.save[lang]}</button>
        </form>
      </details>
      {canDelete&&<OrderDelete lang={lang} action={remove} id={o.id} back={back}/>}
    </article>)}</div>
    <Pager url={base+'?tab=orders&'+params} page={page} more={page*30<count} lang={lang}/>
  </>
}

export function Customers({lang,customers,page,count}:{lang:Lang;customers:OrderCustomer[];page:number;count:number}){
  return <>
    {!customers.length&&<p className="admin-empty-state">{words.empty[lang]}</p>}
    <div className="admin-customers-grid">{customers.map(c=><article className="admin-customer-card" key={c.phone}>
      <span className="admin-customer-avatar">{c.customer.charAt(0).toUpperCase()}</span>
      <div><h3>{c.customer}</h3><a href={'tel:'+c.phone}><bdi>{c.phone}</bdi></a><p>{c.city}</p>
        <p>{copy.orders[lang]} · {c.orders}</p><small>{copy.revenue[lang]} · {money(c.delivered_revenue,lang)}</small>
        <p><Link href={'/'+lang+'/admin?tab=orders&q='+encodeURIComponent(c.phone)}>{copy.view[lang]}</Link></p>
      </div>
    </article>)}</div>
    <Pager url={'/'+lang+'/admin?tab=customers'} page={page} more={page*30<count} lang={lang}/>
  </>
}

export function SalesOverview({lang,metrics,orders,days}:{lang:Lang;metrics:OrderMetrics;orders:Order[];days:number}){
  const base='/'+lang+'/admin'
  const sum=(key:'orders'|'revenue')=>metrics.daily.reduce((total,day)=>total+day[key],0)
  return <>
    <section aria-label={copy.status[lang]} className="admin-stats-grid">
      {orderStatuses.map(s=><Link className="admin-stat-card" key={s} href={base+'?tab=orders&status='+s}>
        <span>{orderLabel(s)[lang]}</span><strong>{metrics.statuses[s]??0}</strong>
      </Link>)}
    </section>
    <section className="admin-panel admin-analytics">
      <div className="admin-panel-heading"><h2>{copy.daily[lang]}</h2>
        <nav aria-label={copy.days[lang]} className="admin-pages">{[7,30,90].map(n=><Link key={n} href={base+'?days='+n} aria-current={n===days?'page':undefined}>{n} {copy.days[lang]}</Link>)}</nav>
      </div>
      <div className="admin-chart-grid">
        <Chart lang={lang} daily={metrics.daily} metric="orders" title={copy.orders} total={String(sum('orders'))}/>
        <Chart lang={lang} daily={metrics.daily} metric="revenue" title={copy.revenue} total={money(sum('revenue'),lang)}/>
      </div>
    </section>
    <section className="admin-panel admin-recent-panel">
      <div className="admin-panel-heading"><h2>{copy.recent[lang]}</h2><Link href={base+'?tab=orders'}>{copy.view[lang]}</Link></div>
      {!orders.length?<p className="admin-empty-state">{words.empty[lang]}</p>:<div className="admin-table-scroll"><table className="admin-data-table">
        <thead><tr><th>{words.ref[lang]}</th><th>{words.name[lang]}</th><th>{copy.status[lang]}</th><th>{words.total[lang]}</th></tr></thead>
        <tbody>{orders.map(o=><tr key={o.id}><td><Link href={base+'?tab=orders&q='+o.id}><bdi>#{o.id.slice(0,8)}</bdi></Link></td>
          <td>{o.customer}</td><td><span className={'admin-status status-'+o.status}>{orderLabel(o.status)[lang]}</span></td><td>{money(o.total,lang)}</td></tr>)}</tbody>
      </table></div>}
    </section>
  </>
}

function Chart({lang,daily,metric,title,total}:{lang:Lang;daily:OrderMetrics['daily'];metric:'orders'|'revenue';title:Translation;total:string}){
  const peak=Math.max(1,...daily.map(d=>d[metric]))
  const date=(day:string)=>new Intl.DateTimeFormat(lang,{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day))
  const value=(n:number)=>metric==='revenue'?money(n,lang):String(n)
  return <article>
    <h3>{title[lang]} <strong>{total}</strong></h3>
    <div className="admin-chart" aria-hidden="true">{daily.map(d=><span key={d.day} title={date(d.day)+' · '+value(d[metric])} style={{height:Math.max(2,d[metric]/peak*100)+'%'}}/>)}</div>
    <div className="admin-chart-dates"><span>{daily[0]&&date(daily[0].day)}</span><span>{daily.at(-1)&&date(daily.at(-1)!.day)}</span></div>
    <details><summary>{tr('Données quotidiennes','البيانات اليومية','Daily data')[lang]}</summary><dl>{daily.map(d=><div key={d.day}><dt>{date(d.day)}</dt><dd>{value(d[metric])}</dd></div>)}</dl></details>
  </article>
}
