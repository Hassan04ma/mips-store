import {addStoreExpense,saveDeliveryCompany,settleOrder} from './actions'
import {money,tr,words,type Lang} from '@/lib/content'
import type {staff} from '@/lib/db'

type Client=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
export type Carrier={code:string;name:string;active:boolean}

const copy={
  code:tr('Code','الرمز','Code'),name:tr('Nom','الاسم','Name'),active:tr('Actif','نشط','Active'),
  carrier:tr('Nouvelle société de livraison','شركة توصيل جديدة','New delivery company'),
  manual:tr('Configuration manuelle des transporteurs et références de suivi.','إعداد يدوي لشركات التوصيل وأرقام التتبع.','Manage delivery companies and tracking references manually.'),
  amount:tr('Montant (MAD)','المبلغ (درهم)','Amount (MAD)'),date:tr('Date','التاريخ','Date'),
  expense:tr('Ajouter une dépense','إضافة مصروف','Add expense'),
  settlement:tr('Enregistrer un reversement intégral','تسجيل تحويل كامل','Record full COD settlement'),
  reference:tr('Référence du reversement','مرجع التحويل','Settlement reference'),
  revenue:tr('Ventes livrées','المبيعات المسلّمة','Delivered revenue'),
  expenses:tr('Dépenses enregistrées','المصاريف المسجلة','Recorded expenses'),
  profit:tr('Résultat après dépenses','النتيجة بعد المصاريف','Revenue less recorded expenses'),
  settled:tr('Reversements COD','تحويلات الدفع عند الاستلام','COD remitted'),
  outstanding:tr('COD à recevoir · toutes dates','مستحقات الدفع عند الاستلام · جميع التواريخ','Outstanding COD · all dates'),
  period:tr('30 derniers jours. Ventes groupées par date de commande.','آخر 30 يومًا. المبيعات حسب تاريخ الطلب.','Last 30 days. Sales use the order date.'),
  missingCost:tr('Saisissez aussi les coûts produits et transport pour mesurer le résultat complet.','سجّل تكاليف المنتجات والنقل لقياس النتيجة كاملة.','Record product and delivery costs as expenses to measure the full result.'),
  lowStock:tr('Stock faible','مخزون منخفض','Low stock'),
  lowStockCount:tr('{n} pointure(s) à 5 paires ou moins — afficher','{n} مقاس(ات) فيها 5 أزواج أو أقل — عرض','{n} size(s) at 5 pairs or fewer — show'),
  manageStock:tr('Gérer le stock','إدارة المخزون','Manage stock'),
  stockOk:tr('Toutes les pointures ont plus de 5 paires en stock.','جميع المقاسات فيها أكثر من 5 أزواج.','Every size has more than 5 pairs in stock.'),
  colour:tr('Couleur','اللون','Colour'),size:tr('Pointure','المقاس','Size'),stock:tr('Stock','المخزون','Stock'),out:tr('Épuisé','نفد','Sold out'),
}

export async function CarrierSettings({client,lang}:{client:Client;lang:Lang}){
  const {data,error}=await client.from('delivery_companies').select('code,name,active').order('name').limit(100)
  if(error)return <p role="alert">{words.error[lang]}</p>
  const entries:Carrier[]=[...(data??[]),{code:'',name:'',active:true}]
  return <section className="admin-panel stack">
    <p>{copy.manual[lang]}</p>
    {entries.map(carrier=><form key={carrier.code} className="panel stack" action={saveDeliveryCompany.bind(null,lang)}>
      <h3>{carrier.name||copy.carrier[lang]}</h3>
      <label>{copy.code[lang]}<input name="code" pattern="[a-z0-9-]+" maxLength={80} required readOnly={Boolean(carrier.code)} defaultValue={carrier.code}/></label>
      <label>{copy.name[lang]}<input name="name" maxLength={100} required defaultValue={carrier.name}/></label>
      <label>{copy.active[lang]}<input name="active" type="checkbox" defaultChecked={carrier.active}/></label>
      <button className="admin-primary-button">{words.save[lang]}</button>
    </form>)}
  </section>
}

export async function Finance({client,lang}:{client:Client;lang:Lang}){
  const [stats,expenses,settlements]=await Promise.all([
    client.rpc('mips_finance',{p_days:30}),
    client.from('store_expenses').select('id,incurred_on,description,amount_mad').order('incurred_on',{ascending:false}).limit(30),
    client.from('cod_settlements').select('order_id,amount_mad,reference,settled_at').order('settled_at',{ascending:false}).limit(30),
  ])
  if(stats.error||!stats.data||expenses.error||settlements.error)return <p role="alert">{words.error[lang]}</p>
  return <div className="stack">
    <p>{copy.period[lang]} {copy.missingCost[lang]}</p>
    <section className="admin-stats-grid">{(['revenue','expenses','profit','settled','outstanding'] as const).map(key=><div key={key} className="admin-stat-card">
      <span>{copy[key][lang]}</span><strong>{money(Number(stats.data[key]),lang)}</strong></div>)}</section>
    <section className="admin-panel stack">
      <h2>{copy.expense[lang]}</h2>
      <form className="stack" action={addStoreExpense.bind(null,lang)}>
        <label>{copy.date[lang]}<input name="incurred_on" type="date" required/></label>
        <label>{tr('Description','الوصف','Description')[lang]}<input name="description" maxLength={200} required/></label>
        <label>{copy.amount[lang]}<input name="amount_mad" type="number" min={1} max={100000000} required/></label>
        <button className="admin-primary-button">{words.save[lang]}</button>
      </form>
      <ul>{expenses.data?.map(row=><li key={row.id}><time>{row.incurred_on}</time> · {row.description} · {money(row.amount_mad,lang)}</li>)}</ul>
    </section>
    <section className="admin-panel stack">
      <h2>{copy.settlement[lang]}</h2>
      <form className="stack" action={settleOrder.bind(null,lang)}>
        <label>{words.ref[lang]}<input name="order" maxLength={36} required/></label>
        <label>{copy.amount[lang]}<input name="amount" type="number" min={1} required/></label>
        <label>{copy.reference[lang]}<input name="reference" maxLength={120} required/></label>
        <button className="admin-primary-button">{words.save[lang]}</button>
      </form>
      <ul>{settlements.data?.map(row=><li key={row.order_id}><bdi>{row.order_id}</bdi> · {row.reference} · {money(row.amount_mad,lang)}</li>)}</ul>
    </section>
  </div>
}

export async function Audit({client,lang}:{client:Client;lang:Lang}){
  const {data,error}=await client.from('store_audit').select('id,recorded_at,actor,entity,record_key,action').order('id',{ascending:false}).limit(100)
  if(error)return <p role="alert">{words.error[lang]}</p>
  return <section className="admin-panel"><ol className="stack">{data?.map(row=><li key={row.id}>
    <time>{new Date(row.recorded_at).toLocaleString(lang,{timeZone:'Africa/Casablanca'})}</time> · {row.action} · {row.entity} · <bdi>{row.record_key}</bdi> · <bdi>{row.actor}</bdi>
  </li>)}</ol></section>
}

export async function LowStock({client,lang}:{client:Client;lang:Lang}){
  const {data,error,count}=await client.from('variants').select('sku,stock,color,size,product',{count:'exact'}).eq('active',true).lte('stock',5).order('stock').order('sku').limit(25)
  if(error)return <p role="alert">{words.error[lang]}</p>
  const total=count??data?.length??0
  return <section className="admin-panel admin-low-stock">
    <div className="admin-panel-heading"><h2>{copy.lowStock[lang]}</h2>
      <a className="admin-ghost-button" href={'/'+lang+'/admin?tab=variants'}>{copy.manageStock[lang]} ↗</a></div>
    {total?<details>
      <summary>{copy.lowStockCount[lang].replace('{n}',String(total))}</summary>
      <table className="admin-stock-table"><thead><tr><th>{copy.colour[lang]}</th><th>{copy.size[lang]}</th><th>{copy.stock[lang]}</th></tr></thead>
        <tbody>{data?.map(variant=><tr key={variant.sku}><td>{variant.color?.[lang]??variant.product}</td><td>{variant.size}</td>
          <td><span className={'admin-stock-pill'+(variant.stock<=0?' out':' low')}>{variant.stock<=0?copy.out[lang]:variant.stock}</span></td></tr>)}</tbody></table>
    </details>:<p className="admin-empty-state">{copy.stockOk[lang]}</p>}
  </section>
}
