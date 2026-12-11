import {tr,type GalleryItem,type Lang} from '@/lib/content'
import {service,type staff} from '@/lib/db'
import {defaultTemplates,kindLabels,messageKinds,placeholders,type MessageTemplates} from '@/lib/whatsapp-messages'
import {GalleryEditor} from './admin-gallery-editor'
import {deleteOffer,saveGallery,saveOffer,saveWhatsappTemplates,updateReturnRequest} from './store-v4-actions'
import {orderNumber,whatsappLink,whatsappNumber} from '@/lib/whatsapp-messages'

type Client=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
const card={display:'grid',gap:12,padding:16,border:'1px solid #e7e5e4',borderRadius:14,background:'#fff'} as const
const field={display:'grid',gap:4} as const
const row={display:'flex',flexWrap:'wrap',gap:12,alignItems:'end'} as const
const site=(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')

/* ---------- Photos & videos per colour ---------- */
export async function GallerySection({lang,client}:{lang:Lang;client:Client}){
  const {data,error}=await client.from('products').select('slug,title,gallery,media,active').order('slug')
  if(error)return <p className="admin-alert error" role="alert">{error.code==='42703'?tr('Appliquez la migration 20261211100000_store_v4_offers_gallery.sql.','طبّق ملف 20261211100000_store_v4_offers_gallery.sql.','Apply migration 20261211100000_store_v4_offers_gallery.sql.')[lang]:error.message}</p>
  const save=saveGallery.bind(null,lang)
  return <div style={{display:'grid',gap:16}}>
    <p style={{margin:0}}>{tr('Photos et vidéos de chaque couleur : la première image « Principale » s’affiche dans le catalogue, l’image « Survol » au passage de la souris. Glissez-déposez pour réordonner.',
      'صور وفيديوهات كل لون: الصورة «الرئيسية» تظهر في الكتالوج، وصورة «التمرير» عند مرور المؤشر. اسحب وأفلت لإعادة الترتيب.',
      'Photos and videos for each colour: the “Main” image shows in the catalogue, the “Hover” image on mouse-over. Drag and drop to reorder.')[lang]}</p>
    {(data??[]).map(product=>{
      const gallery=(Array.isArray(product.gallery)?product.gallery:[]) as GalleryItem[]
      return <details key={product.slug} id={product.slug} open={gallery.length>0} style={card}>
        <summary style={{cursor:'pointer',fontWeight:800}}>{product.title?.[lang]??product.slug} · {product.slug} · {gallery.length} {tr('média(s)','وسائط','media')[lang]}{!product.active&&' · '+tr('inactif','غير نشط','inactive')[lang]}</summary>
        <GalleryEditor lang={lang} slug={product.slug} initial={gallery} action={save} productUrl={site+'/'+lang+'/product/'+product.slug}/>
      </details>
    })}
  </div>
}

/* ---------- Quantity offers ---------- */
type OfferRow={code:string;title:Record<string,string>;tiers:{qty:number;total:number}[];products:string[];starts_at:string|null;ends_at:string|null;active:boolean;combine_with_coupons:boolean;beyond:'repeat'|'single';priority:number}
const casablanca=(value:string|null)=>{
  if(!value)return ''
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value)).map(part=>[part.type,part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

function OfferForm({lang,value,products,isNew}:{lang:Lang;value:OfferRow;products:{slug:string;label:string}[];isNew?:boolean}){
  return <form action={saveOffer.bind(null,lang)} style={{display:'grid',gap:10}}>
    <div style={row}>
      <label style={field}>{tr('Code','الرمز','Code')[lang]}<input name="code" defaultValue={value.code} readOnly={!isNew} required pattern="[a-z0-9-]{2,40}" dir="ltr"/></label>
      <label style={field}>{tr('Priorité','الأولوية','Priority')[lang]}<input name="priority" type="number" min={-100} max={100} defaultValue={value.priority}/></label>
      <label style={{display:'flex',gap:6,alignItems:'center'}}><input type="checkbox" name="active" defaultChecked={value.active}/>{tr('Active','مفعّل','Active')[lang]}</label>
    </div>
    {(['fr','ar','en'] as const).map(code=><label key={code} style={field}>{tr('Titre','العنوان','Title')[lang]} ({code.toUpperCase()})<input name={'title_'+code} defaultValue={value.title?.[code]??''} maxLength={160} dir={code==='ar'?'rtl':'ltr'}/></label>)}
    <label style={field}>{tr('Paliers (quantité = prix total MAD, un par ligne)','المستويات (الكمية = الثمن الإجمالي بالدرهم، سطر لكل مستوى)','Tiers (quantity = total price in MAD, one per line)')[lang]}
      <textarea name="tiers" rows={3} dir="ltr" required defaultValue={value.tiers.map(tier=>tier.qty+' = '+tier.total).join('\n')} placeholder={'2 = 399\n3 = 499'}/></label>
    <fieldset style={{border:'1px solid #e7e5e4',borderRadius:10,padding:10}}><legend>{tr('Produits inclus (aucun = tous)','المنتجات المشمولة (لا شيء = الكل)','Included products (none = all)')[lang]}</legend>
      <div style={{display:'flex',flexWrap:'wrap',gap:10}}>{products.map(product=><label key={product.slug} style={{display:'flex',gap:4,alignItems:'center'}}><input type="checkbox" name="products" value={product.slug} defaultChecked={value.products.includes(product.slug)}/>{product.label}</label>)}</div>
    </fieldset>
    <div style={row}>
      <label style={field}>{tr('Début (heure du Maroc)','البداية (توقيت المغرب)','Start (Morocco time)')[lang]}<input type="datetime-local" name="starts_at" defaultValue={casablanca(value.starts_at)}/></label>
      <label style={field}>{tr('Fin','النهاية','End')[lang]}<input type="datetime-local" name="ends_at" defaultValue={casablanca(value.ends_at)}/></label>
    </div>
    <label style={field}>{tr('Au-delà du plus grand palier','بعد أكبر مستوى','Beyond the largest tier')[lang]}<select name="beyond" defaultValue={value.beyond}>
      <option value="repeat">{tr('Répéter les packs (ex. 6 paires = 2 × 499)','تكرار العروض (مثال: 6 أزواج = 2 × 499)','Repeat packs (e.g. 6 pairs = 2 × 499)')[lang]}</option>
      <option value="single">{tr('Un seul pack, paires suivantes au prix normal','عرض واحد فقط، والباقي بالثمن العادي','One pack only, extra pairs at the normal price')[lang]}</option>
    </select></label>
    <label style={{display:'flex',gap:6,alignItems:'center'}}><input type="checkbox" name="combine_with_coupons" defaultChecked={value.combine_with_coupons}/>{tr('Autoriser le cumul avec un code promo','السماح بالجمع مع رمز التخفيض','Allow combining with a promo code')[lang]}</label>
    <div><button className="admin-primary-button">{tr('Enregistrer','حفظ','Save')[lang]}</button></div>
  </form>
}

export async function OffersSection({lang,client}:{lang:Lang;client:Client}){
  const [offers,products]=await Promise.all([client.from('offers').select('*').order('priority',{ascending:false}),client.from('products').select('slug,title').order('slug')])
  if(offers.error)return <p className="admin-alert error" role="alert">{['42P01','PGRST205'].includes(offers.error.code??'')?tr('Appliquez la migration 20261211100000_store_v4_offers_gallery.sql.','طبّق ملف 20261211100000_store_v4_offers_gallery.sql.','Apply migration 20261211100000_store_v4_offers_gallery.sql.')[lang]:offers.error.message}</p>
  const choices=(products.data??[]).map(product=>({slug:product.slug as string,label:(product.title?.[lang]??product.slug)+' · '+product.slug}))
  const blank:OfferRow={code:'',title:{fr:'',ar:'',en:''},tiers:[{qty:2,total:399},{qty:3,total:499}],products:[],starts_at:null,ends_at:null,active:false,combine_with_coupons:false,beyond:'repeat',priority:0}
  return <div style={{display:'grid',gap:16}}>
    <p style={{margin:0}}>{tr('Les prix des packs sont recalculés sur le serveur à chaque panier et commande : impossible de les modifier depuis le navigateur. Une seule offre active s’applique (la plus prioritaire).',
      'تُحسب أثمنة العروض على الخادم في كل سلة وطلب، ولا يمكن التلاعب بها من المتصفح. يُطبَّق عرض واحد فقط (الأعلى أولوية).',
      'Pack prices are recomputed on the server for every basket and order, so they cannot be altered from the browser. Only one active offer applies (highest priority).')[lang]}</p>
    {(offers.data as OfferRow[]).map(offer=><details key={offer.code} style={card} open>
      <summary style={{cursor:'pointer',fontWeight:800}}>{offer.title?.[lang]||offer.code} · <span className={'admin-status '+(offer.active?'status-delivered':'status-new')}>{offer.active?tr('Active','مفعّل','Active')[lang]:tr('Désactivée','معطّل','Off')[lang]}</span> · {offer.tiers.map(tier=>tier.qty+'→'+tier.total+' MAD').join(' · ')}</summary>
      <OfferForm lang={lang} value={offer} products={choices}/>
      <form action={deleteOffer.bind(null,lang,offer.code)}><button className="admin-logout">{tr('Supprimer l’offre','حذف العرض','Delete offer')[lang]}</button></form>
    </details>)}
    <details style={card}><summary style={{cursor:'pointer',fontWeight:800}}>+ {tr('Nouvelle offre','عرض جديد','New offer')[lang]}</summary><OfferForm lang={lang} value={blank} products={choices} isNew/></details>
  </div>
}

/* ---------- WhatsApp templates ---------- */
export async function WhatsappSection({lang}:{lang:Lang}){
  const stored=await service()?.from('settings').select('value').eq('key','whatsapp_templates').maybeSingle()
  const templates=(stored?.data?.value??{}) as MessageTemplates
  return <form action={saveWhatsappTemplates.bind(null,lang)} style={{display:'grid',gap:16}}>
    <p style={{margin:0}}>{tr('Messages prêts à envoyer depuis chaque commande (liens WhatsApp gratuits, aucun envoi automatique). Laissez un champ vide pour revenir au texte par défaut. Variables :',
      'رسائل جاهزة للإرسال من كل طلب (روابط واتساب مجانية، دون إرسال تلقائي). اترك الحقل فارغاً للعودة إلى النص الافتراضي. المتغيرات:',
      'Ready-to-send messages from each order (free WhatsApp links, nothing is sent automatically). Leave a field empty to use the default text. Variables:')[lang]} <code dir="ltr">{placeholders.join(' ')}</code></p>
    {messageKinds.map(kind=><details key={kind} style={card}>
      <summary style={{cursor:'pointer',fontWeight:800}}>{kindLabels[kind][lang]}</summary>
      {(['ar','fr','en'] as const).map(code=><label key={code} style={field}>{code.toUpperCase()}
        <textarea name={kind+'_'+code} rows={8} maxLength={1200} dir={code==='ar'?'rtl':'ltr'} defaultValue={templates[kind]?.[code]??''} placeholder={defaultTemplates[kind][code]}/></label>)}
    </details>)}
    <div><button className="admin-primary-button">{tr('Enregistrer les messages','حفظ الرسائل','Save messages')[lang]}</button></div>
  </form>
}

/* ---------- Returns and exchanges ---------- */
const returnText={
  empty:tr('Aucune demande de retour ou d’échange.','لا توجد طلبات إرجاع أو استبدال.','No return or exchange requests.'),
  migration:tr('Cette section sera active après application de la migration 20261211200000 (en attente de votre accord).','سيُفعَّل هذا القسم بعد تطبيق migration 20261211200000 (في انتظار موافقتك).','This section becomes active once migration 20261211200000 is applied (awaiting your approval).'),
  exchange:tr('Échange','استبدال','Exchange'),ret:tr('Retour','إرجاع','Return'),note:tr('Note pour le client','ملاحظة للعميل','Note to customer'),save:tr('Enregistrer','حفظ','Save'),
  status:{requested:tr('Reçue','مستلم','Received'),approved:tr('Acceptée','مقبول','Approved'),rejected:tr('Refusée','مرفوض','Rejected'),completed:tr('Terminée','مكتمل','Completed')},
  reasons:{size:tr('Pointure','المقاس','Size'),defect:tr('Défaut','عيب','Defect'),different:tr('Produit différent','منتج مختلف','Different product'),changed_mind:tr('Changement d’avis','تغيير الرأي','Changed mind'),other:tr('Autre','آخر','Other')},
}
export async function ReturnsSection({lang,client}:{lang:Lang;client:Client}){
  const requests=await client.from('return_requests').select('id,order_id,kind,reason,details,exchange_size,status,staff_note,created_at,orders(customer,phone,city,tracking_code,total)').order('created_at',{ascending:false}).limit(100)
  if(requests.error)return <p className="admin-empty-state">{returnText.migration[lang]}</p>
  if(!requests.data?.length)return <p className="admin-empty-state">{returnText.empty[lang]}</p>
  return <section className="admin-orders-grid">{requests.data.map(entry=>{
    const order=(Array.isArray(entry.orders)?entry.orders[0]:entry.orders) as {customer:string;phone:string;city:string;tracking_code:string|null;total:number}|null
    const reason=returnText.reasons[entry.reason as keyof typeof returnText.reasons]
    const phone=order?whatsappNumber(order.phone):''
    return <form key={entry.id} action={updateReturnRequest.bind(null,lang,entry.id)} className="admin-order-card" style={{display:'grid',gap:8}} data-testid="admin-return">
      <div className="admin-order-heading"><b>{orderNumber(entry.order_id)}</b><span className={'admin-status status-'+(entry.status==='completed'?'delivered':entry.status==='rejected'?'cancelled':'new')}>{returnText.status[entry.status as keyof typeof returnText.status][lang]}</span></div>
      <strong>{(entry.kind==='exchange'?returnText.exchange:returnText.ret)[lang]}{entry.exchange_size?' → '+entry.exchange_size:''} · {reason?.[lang]}</strong>
      {order&&<small>{order.customer} · <bdi dir="ltr">{order.phone}</bdi> · {order.city}{order.tracking_code?' · '+order.tracking_code:''}</small>}
      {entry.details&&<p style={{margin:0}}>{entry.details}</p>}
      <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString(lang)}</time>
      <label style={field}>{tr('Statut','الحالة','Status')[lang]}<select name="status" defaultValue={entry.status}>{(['requested','approved','rejected','completed'] as const).map(key=><option key={key} value={key}>{returnText.status[key][lang]}</option>)}</select></label>
      <label style={field}>{returnText.note[lang]}<textarea name="staff_note" maxLength={400} rows={2} defaultValue={entry.staff_note??''}/></label>
      <div style={row}><button className="admin-primary-button">{returnText.save[lang]}</button>
        {phone&&<a href={whatsappLink(phone,'MIPS STORE — '+orderNumber(entry.order_id))} target="_blank" rel="noopener noreferrer">WhatsApp</a>}</div>
    </form>})}</section>
}
