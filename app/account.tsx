import Link from 'next/link'
import type {ReactNode} from 'react'
import {cookies} from 'next/headers'
import {orderLabel} from '@/lib/orders'
import {accountAuth,accountChange} from './customer-actions'
import {changePassword,deleteAddress,requestReturn,saveAddress,setDefaultAddress} from './account-actions'
import {session} from '@/lib/db'
import {money,tr,words,type Lang,type Product,type Translation,type Variant} from '@/lib/content'
import {labels} from '@/lib/experience'
import {orderNumber,supportMessage,whatsappLink} from '@/lib/whatsapp-messages'
import {FavoritesView,type FavoriteProduct} from './favorites-view'
import {PrintButton,ReorderButton} from './account-client'
import {PasswordField} from './password-field'

export const accountViews=['dashboard','profile','orders','track','favorites','addresses','returns','reviews','security'] as const
type View=typeof accountViews[number]

const T={
  dashboard:tr('Tableau de bord','لوحة التحكم','Dashboard'),profile:tr('Mes informations','معلوماتي','My details'),
  orders:tr('Mes commandes','طلباتي','My orders'),track:tr('Suivre ma commande','تتبع طلبي','Track my order'),
  favorites:tr('Mes favoris','المفضلة','My favourites'),addresses:tr('Mes adresses','عناويني','My addresses'),
  returns:tr('Retours et échanges','الإرجاع والاستبدال','Returns & exchanges'),reviews:tr('Mes avis','تقييماتي','My reviews'),
  security:tr('Sécurité','الأمان','Security'),logout:tr('Déconnexion','تسجيل الخروج','Sign out'),
  hello:tr('Bonjour','مرحباً','Hello'),welcome:tr('Bienvenue dans votre espace MIPS STORE.','مرحباً بك في فضائك على MIPS STORE.','Welcome to your MIPS STORE space.'),
  totalOrders:tr('Commandes','الطلبات','Orders'),inProgress:tr('En cours','قيد التنفيذ','In progress'),
  lastOrder:tr('Dernière commande','آخر طلب','Latest order'),noOrders:tr('Vous n’avez pas encore passé de commande.','لم تقم بأي طلب بعد.','You have not ordered yet.'),
  shop:tr('Découvrir la collection','اكتشف التشكيلة','Discover the collection'),
  details:tr('Détails','التفاصيل','Details'),trackBtn:tr('Suivre','تتبع','Track'),whatsapp:tr('WhatsApp','واتساب','WhatsApp'),
  reorder:tr('Commander à nouveau','أعد الطلب','Order again'),reordered:tr('Ajouté au panier','أُضيف إلى السلة','Added to cart'),
  returnBtn:tr('Retour / échange','إرجاع / استبدال','Return / exchange'),cancel:tr('Annuler la commande','إلغاء الطلب','Cancel order'),
  qty:tr('Qté','الكمية','Qty'),size:tr('Pointure','المقاس','Size'),color:tr('Couleur','اللون','Colour'),
  subtotal:tr('Sous-total','المجموع الفرعي','Subtotal'),delivery:tr('Livraison','التوصيل','Delivery'),free:tr('Gratuite','مجانية','Free'),
  discount:tr('Remise','الخصم','Discount'),total:tr('Total','المجموع','Total'),trackingNo:tr('N° de suivi','رقم التتبع','Tracking no.'),
  print:tr('Imprimer','طباعة','Print'),deliverTo:tr('Livraison à','التوصيل إلى','Deliver to'),
  label:tr('Nom de l’adresse (Maison, Travail…)','اسم العنوان (المنزل، العمل…)','Address name (Home, Work…)'),
  phone:tr('Téléphone','الهاتف','Phone'),makeDefault:tr('Adresse par défaut','العنوان الافتراضي','Default address'),
  setDefault:tr('Définir par défaut','اجعله افتراضياً','Set as default'),edit:tr('Modifier','تعديل','Edit'),
  remove:tr('Supprimer','حذف','Delete'),add:tr('Ajouter une adresse','إضافة عنوان','Add an address'),
  noAddress:tr('Aucune adresse enregistrée. Elle sera proposée automatiquement au paiement.','لا يوجد عنوان محفوظ. سيُقترح تلقائياً عند إتمام الطلب.','No saved address. It will be offered automatically at checkout.'),
  defaultBadge:tr('Par défaut','افتراضي','Default'),
  returnsIntro:tr('Vous pouvez demander un échange ou un retour dans les 7 jours suivant la livraison. Notre équipe vous répond sur WhatsApp.','يمكنك طلب استبدال أو إرجاع خلال 7 أيام من التسليم. سيتواصل معك فريقنا عبر واتساب.','You can request an exchange or a return within 7 days of delivery. Our team replies on WhatsApp.'),
  noEligible:tr('Aucune commande livrée récemment n’est éligible.','لا يوجد طلب مُسلَّم مؤخراً قابل للإرجاع.','No recently delivered order is eligible.'),
  kind:tr('Type de demande','نوع الطلب','Request type'),exchange:tr('Échange (autre pointure)','استبدال (مقاس آخر)','Exchange (other size)'),ret:tr('Retour','إرجاع','Return'),
  reason:tr('Motif','السبب','Reason'),newSize:tr('Nouvelle pointure souhaitée','المقاس الجديد المطلوب','New size wanted'),
  more:tr('Précisions (facultatif)','تفاصيل إضافية (اختياري)','Details (optional)'),send:tr('Envoyer la demande','إرسال الطلب','Send request'),
  order:tr('Commande','الطلب','Order'),myRequests:tr('Mes demandes','طلباتي','My requests'),
  soon:tr('Cette fonction sera activée très bientôt.','ستُفعَّل هذه الخاصية قريباً.','This feature will be enabled very soon.'),
  reviewsIntro:tr('Donnez votre avis sur les produits reçus. Les avis sont publiés après vérification.','قيّم المنتجات التي استلمتها. تُنشر التقييمات بعد المراجعة.','Review the products you received. Reviews are published after moderation.'),
  toReview:tr('À évaluer','في انتظار تقييمك','To review'),write:tr('Écrire un avis','اكتب تقييماً','Write a review'),
  pending:tr('En attente de validation','في انتظار الموافقة','Awaiting approval'),published:tr('Publié','منشور','Published'),
  reply:tr('Réponse de MIPS STORE','رد MIPS STORE','MIPS STORE reply'),noReviews:tr('Aucun avis pour le moment.','لا توجد تقييمات بعد.','No reviews yet.'),
  current:tr('Mot de passe actuel','كلمة المرور الحالية','Current password'),next:tr('Nouveau mot de passe (12 caractères min.)','كلمة المرور الجديدة (12 حرفاً على الأقل)','New password (12+ characters)'),
  change:tr('Changer le mot de passe','تغيير كلمة المرور','Change password'),email:tr('E-mail du compte','البريد الإلكتروني للحساب','Account email'),
  logoutAll:tr('Se déconnecter de cet appareil','تسجيل الخروج من هذا الجهاز','Sign out on this device'),
  trackIntro:tr('Suivez vos commandes en un clic, ou utilisez votre numéro de suivi et votre téléphone.','تتبع طلباتك بنقرة، أو استعمل رقم التتبع ورقم هاتفك.','Track your orders in one click, or use your tracking number and phone.'),
  trackForm:tr('Suivre avec un numéro','التتبع برقم','Track with a number'),menu:tr('Menu du compte','قائمة الحساب','Account menu'),
  saved:tr('Enregistré.','تم الحفظ.','Saved.'),
  fromCheckout:tr('Connectez-vous pour retrouver vos informations, puis terminez votre commande.','سجّل الدخول لاسترجاع معلوماتك، ثم أكمل طلبك.','Sign in to reuse your details, then finish your order.'),
  backShop:tr('Retour à la boutique','العودة إلى المتجر','Back to the shop'),backCheckout:tr('Retour à la commande','العودة إلى الطلب','Back to checkout'),
  benefitsTitle:tr('Votre espace MIPS STORE','فضاؤك في MIPS STORE','Your MIPS STORE space'),
  benefitOrders:tr('Suivez toutes vos commandes en un clic','تتبع جميع طلباتك بنقرة واحدة','Track all your orders in one click'),
  benefitAddresses:tr('Enregistrez vos adresses pour commander plus vite','احفظ عناوينك لتطلب بسرعة أكبر','Save your addresses to order faster'),
  benefitFavorites:tr('Retrouvez vos favoris sur tous vos appareils','اعثر على مفضلتك في كل أجهزتك','Find your favourites on every device'),
  benefitReturns:tr('Demandez un échange ou un retour en ligne','اطلب استبدالاً أو إرجاعاً عبر الإنترنت','Request an exchange or a return online'),deleted:tr('Supprimé.','تم الحذف.','Deleted.'),
}
const errors:Record<string,Translation>={
  validation:tr('Vérifiez les champs saisis.','تحقق من المعلومات المدخلة.','Please check the fields.'),
  password:tr('Mot de passe actuel incorrect.','كلمة المرور الحالية غير صحيحة.','Current password is incorrect.'),
  duplicate:tr('Une demande est déjà en cours pour cette commande.','يوجد طلب قيد المعالجة لهذا الطلب.','A request is already open for this order.'),
  window:tr('Le délai de 7 jours après livraison est dépassé.','انتهت مهلة 7 أيام بعد التسليم.','The 7-day window after delivery has passed.'),
  limit:tr('Nombre maximum d’adresses atteint.','تم بلوغ الحد الأقصى للعناوين.','Address limit reached.'),
}
const reasons={size:tr('Pointure ne convient pas','المقاس غير مناسب','Size does not fit'),defect:tr('Défaut de fabrication','عيب في الصنع','Manufacturing defect'),
  different:tr('Produit différent de la commande','منتج مختلف عن الطلب','Different from what I ordered'),changed_mind:tr('J’ai changé d’avis','غيرت رأيي','Changed my mind'),other:tr('Autre','سبب آخر','Other')}
const requestStatus={requested:tr('Demande reçue','تم استلام الطلب','Received'),approved:tr('Acceptée','مقبول','Approved'),rejected:tr('Refusée','مرفوض','Rejected'),completed:tr('Terminée','مكتمل','Completed')}
const icons:Record<View|'logout',string>={dashboard:'▦',profile:'◉',orders:'▤',track:'➜',favorites:'♡',addresses:'⌂',returns:'⇄',reviews:'★',security:'⚿',logout:'⏻'}
const colourKey:Record<string,string>={noir:'black',marron:'brown',gris:'grey',olive:'olive',beige:'beige'}
const colourHex:Record<string,string>={noir:'#161616',marron:'#7A4928',gris:'#8C8B87',olive:'#596139',beige:'#CBB89D'}
const openStatuses=['new','pending','confirmed','no_answer','preparing','packed','shipped','out_for_delivery']
const returnDays=7
/** Delivered less than 7 days ago (the database checks the same rule). Kept outside render: reads the clock. */
function withinReturnWindow(updatedAt:string|null|undefined){return Boolean(updatedAt)&&Date.now()-Date.parse(updatedAt!)<returnDays*864e5}

type Snapshot={title?:Translation|string;color?:Translation|string;size?:number|string;image?:string}
type OrderRow={id:string;status:string;total:number;subtotal?:number|null;shipping?:number|null;discount?:number|null;created_at:string;tracking_code?:string|null;status_updated_at?:string|null;city?:string|null;address?:string|null;
  order_items?:{sku:string;quantity:number;price:number;product_snapshot:Snapshot|null}[]}
type Address={id:string;city:string;address:string;label?:string|null;phone?:string|null;is_default?:boolean|null}
const text=(value:Translation|string|undefined,lang:Lang)=>typeof value==='string'?value:value?.[lang]??''

/** First gallery image (main → first) and hover image, falling back to legacy media only when no gallery exists. */
export function productThumbs(product:Product){
  const gallery=(product.gallery??[]).filter(item=>item.kind==='image')
  const main=gallery.find(item=>item.main)??gallery[0]
  const hover=gallery.find(item=>item.hover&&item!==main)??gallery.find(item=>item!==main)
  return {thumb:main?.thumb??main?.url??product.media.find(m=>!/\.(mp4|webm)$/i.test(m))??'/assets/mips-logo-transparent.webp',hover:hover?.thumb??hover?.url}
}

export function favoriteProducts(products:Product[],variants:Variant[]):FavoriteProduct[]{
  return products.filter(product=>product.active&&colourKey[product.slug]).map(product=>{
    const own=variants.filter(variant=>variant.product===product.slug&&variant.active).sort((a,b)=>a.size-b.size)
    const price=Math.min(...own.map(variant=>variant.price),Number.MAX_SAFE_INTEGER)
    return {slug:product.slug,colorKey:colourKey[product.slug],title:product.title,name:own[0]?.color??product.title,hex:colourHex[product.slug]??'#999',
      price:price===Number.MAX_SAFE_INTEGER?0:price,compareAt:Math.max(0,...own.map(variant=>variant.old_price??0)),...productThumbs(product),
      sizes:own.map(variant=>({size:String(variant.size),sku:variant.sku,stock:Math.max(0,variant.stock),price:variant.price}))}
  })
}

export async function Account({lang,query,products,variants=[],whatsapp=''}:{lang:Lang;query:Record<string,string|undefined>;products:Product[];variants?:Variant[];whatsapp?:string}){
  const client=await session(), url='/'+lang+'/account'
  const verified=client?await client.auth.getUser():null
  const user=verified?.data.user
  const change=accountChange.bind(null,lang)
  const authMode=query.mode==='register'?'register':query.mode==='recover'?'recover':'login'
  const errorText=query.error?(errors[query.error]??words.error)[lang]:null
  const message=<>{errorText&&<p role="alert" className="acct-alert">{errorText}</p>}{query.sent&&<p role="status" className="acct-ok">{labels.checkMail[lang]}</p>}
    {(query.saved||query.deleted)&&<p role="status" className="acct-ok">✓ {(query.deleted?T.deleted:T.saved)[lang]}</p>}</>
  const next=['checkout','account'].includes(query.next??'')?query.next!:''
  const keep=next?'&next='+next:''
  if(!client||!user)return <div className="acct-auth" data-testid="account-auth-page">
    <form className="acct-card stack" action={accountAuth.bind(null,lang,authMode)} data-testid="account-auth">
      <h2>{labels[authMode][lang]}</h2>
      {next==='checkout'&&<p className="acct-hint">{T.fromCheckout[lang]}</p>}
      {message}
      <input type="hidden" name="next" value={next}/>
      <label>Email<input name="email" type="email" maxLength={254} autoComplete="email" required/></label>
      {authMode!=='recover'&&<PasswordField label={labels.password[lang]} lang={lang} autoComplete={authMode==='register'?'new-password':'current-password'}/>}
      <button className="acct-button acct-wide" disabled={!client}>{labels[authMode][lang]}</button>
      <div className="account-links">{(['login','register','recover'] as const).filter(v=>v!==authMode).map(v=><Link key={v} href={url+'?mode='+v+keep}>{labels[v][lang]}</Link>)}</div>
    </form>
    <p className="acct-auth-foot"><Link href={'/'+lang+(next==='checkout'?'/checkout':'')}>← {(next==='checkout'?T.backCheckout:T.backShop)[lang]}</Link> · <Link href={'/'+lang+'/wishlist'}>♡ {T.favorites[lang]}</Link> · <Link href={'/'+lang+'/tracking'}>{T.track[lang]}</Link></p>
  </div>

  const jar=await cookies()
  if(jar.get('mips-recovery')?.value===user.id)return <form className="acct-card stack" action={change}>
    {message}<input type="hidden" name="action" value="password"/>
    <label>{labels.password[lang]}<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required/></label><button className="acct-button">{words.save[lang]}</button>
  </form>

  const view:View=accountViews.includes(query.view as View)?query.view as View:'dashboard'
  const richOrders='id,status,total,subtotal,shipping,discount,created_at,tracking_code,status_updated_at,city,address,order_items(sku,quantity,price,product_snapshot)'
  const [profile,addressRows,orderRows,wishes]=await Promise.all([
    client.from('customer_profiles').select('name,phone').eq('user_id',user.id).maybeSingle(),
    client.from('customer_addresses').select('id,city,address,label,phone,is_default').eq('user_id',user.id).order('is_default',{ascending:false}).limit(50)
      .then(result=>result.error?client.from('customer_addresses').select('id,city,address').eq('user_id',user.id).limit(50):result),
    client.from('orders').select(richOrders).eq('customer_id',user.id).order('created_at',{ascending:false}).limit(50)
      .then(result=>result.error?client.from('orders').select('id,status,total,created_at').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(50):result),
    client.from('customer_wishlist').select('product').eq('user_id',user.id).limit(100),
  ])
  const orders=(orderRows.data??[]) as OrderRow[]
  const addresses=(addressRows.data??[]) as Address[]
  const name=profile.data?.name?.trim()||user.email?.split('@')[0]||''
  const inProgress=orders.filter(order=>openStatuses.includes(order.status)).length
  const eligible=orders.filter(order=>order.status==='delivered'&&withinReturnWindow(order.status_updated_at))
  const variantBySku=new Map(variants.map(variant=>[variant.sku,variant]))
  const date=(value:string)=>new Date(value).toLocaleDateString(lang==='ar'?'ar-MA':lang==='en'?'en-GB':'fr-FR',{day:'numeric',month:'long',year:'numeric'})
  const nav=<>{accountViews.map(item=><Link key={item} href={url+'?view='+item} aria-current={item===view?'page':undefined} data-testid={'account-nav-'+item}>
    <span aria-hidden="true">{icons[item]}</span>{T[item][lang]}{item==='orders'&&inProgress>0&&<b className="acct-count">{inProgress}</b>}</Link>)}
    <form action={change}><input type="hidden" name="action" value="logout"/><button><span aria-hidden="true">{icons.logout}</span>{T.logout[lang]}</button></form></>

  const orderCard=(order:OrderRow,full:boolean)=>{
    const items=order.order_items??[]
    const first=items[0]?.product_snapshot
    const canReturn=eligible.some(entry=>entry.id===order.id)
    return <article key={order.id} className="acct-order" data-testid="account-order">
      <header><div><strong>{T.order[lang]} <bdi>{orderNumber(order.id)}</bdi></strong><small>{date(order.created_at)}</small></div>
        <span className={'acct-status s-'+order.status}>{orderLabel(order.status)[lang]}</span></header>
      <div className="acct-order-body">
        {first?.image&&<img src={first.image} alt="" width="88" height="88" loading="lazy"/>}
        <ul>{items.map((item,index)=>{const s=item.product_snapshot??{};return <li key={item.sku+index}>
          <b>{text(s.title,lang)}</b> <span>{T.color[lang]} : {text(s.color,lang)} · {T.size[lang]} {s.size} · {T.qty[lang]} {item.quantity}</span> <span>{money(item.price*item.quantity,lang)}</span></li>})}</ul>
        <div className="acct-order-total"><small>{T.total[lang]}</small><strong>{money(order.total,lang)}</strong>
          {order.tracking_code&&<small>{T.trackingNo[lang]} : <bdi>{order.tracking_code}</bdi></small>}</div>
      </div>
      {full&&<details className="acct-order-details"><summary>{T.details[lang]}</summary>
        <dl>{order.subtotal!=null&&<><dt>{T.subtotal[lang]}</dt><dd>{money(order.subtotal,lang)}</dd></>}
          {Boolean(order.discount)&&<><dt>{T.discount[lang]}</dt><dd>−{money(order.discount??0,lang)}</dd></>}
          {order.shipping!=null&&<><dt>{T.delivery[lang]}</dt><dd>{order.shipping?money(order.shipping,lang):T.free[lang]}</dd></>}
          <dt>{T.total[lang]}</dt><dd>{money(order.total,lang)}</dd>
          {order.city&&<><dt>{T.deliverTo[lang]}</dt><dd>{order.address} · {order.city}</dd></>}</dl>
        <PrintButton label={T.print[lang]}/></details>}
      <footer>
        {order.tracking_code&&<Link className="acct-button" href={'/'+lang+'/tracking?code='+encodeURIComponent(order.tracking_code)}>{T.trackBtn[lang]}</Link>}
        {whatsapp&&<a className="acct-button secondary" href={whatsappLink(whatsapp,supportMessage(lang,{id:order.id,tracking_code:order.tracking_code}))} target="_blank" rel="noopener noreferrer">{T.whatsapp[lang]}</a>}
        {items.length>0&&<ReorderButton lang={lang} label={T.reorder[lang]} done={T.reordered[lang]} lines={items.map(item=>({sku:item.sku,qty:item.quantity,available:(variantBySku.get(item.sku)?.stock??0)>0&&Boolean(variantBySku.get(item.sku)?.active)}))}/>}
        {canReturn&&<Link className="acct-link" href={url+'?view=returns&order='+order.id}>{T.returnBtn[lang]}</Link>}
        {order.status==='new'&&<form action={change}><input type="hidden" name="id" value={order.id}/><input type="hidden" name="view" value="orders"/><button className="acct-link danger" name="action" value="cancel-order">{T.cancel[lang]}</button></form>}
      </footer>
    </article>
  }

  let body:ReactNode=null
  if(view==='dashboard')body=<>
    <div className="acct-hero"><h2 className="acct-title" data-testid="account-welcome">{T.hello[lang]} {name} 👋</h2><p>{T.welcome[lang]}</p></div>
    <div className="acct-stats">
      <Link href={url+'?view=orders'}><strong>{orders.length}</strong><span>{T.totalOrders[lang]}</span></Link>
      <Link href={url+'?view=orders'}><strong>{inProgress}</strong><span>{T.inProgress[lang]}</span></Link>
      <Link href={url+'?view=favorites'}><strong data-testid="dashboard-favorites">{wishes.data?.length??0}</strong><span>{T.favorites[lang]}</span></Link>
      <Link href={url+'?view=addresses'}><strong>{addresses.length}</strong><span>{T.addresses[lang]}</span></Link>
    </div>
    <h2>{T.lastOrder[lang]}</h2>
    {orders[0]?orderCard(orders[0],false):<div className="acct-empty"><p>{T.noOrders[lang]}</p><Link className="acct-button" href={'/'+lang+'#catalog-section'}>{T.shop[lang]}</Link></div>}
  </>
  if(view==='profile')body=<form className="acct-card stack" action={change}><input type="hidden" name="view" value="profile"/>
    <p><small>{T.email[lang]}</small><br/><bdi>{user.email}</bdi></p>
    <label>{words.name[lang]}<input name="name" autoComplete="name" defaultValue={profile.data?.name} maxLength={120}/></label>
    <label>{words.phone[lang]}<input name="phone" type="tel" autoComplete="tel" defaultValue={profile.data?.phone} maxLength={25} dir="ltr"/></label>
    <button className="acct-button" name="action" value="profile">{words.save[lang]}</button></form>
  if(view==='orders')body=orders.length?<div className="acct-orders">{orders.map(order=>orderCard(order,true))}</div>
    :<div className="acct-empty"><p>{T.noOrders[lang]}</p><Link className="acct-button" href={'/'+lang+'#catalog-section'}>{T.shop[lang]}</Link></div>
  if(view==='track')body=<div className="stack"><p>{T.trackIntro[lang]}</p>
    <ul className="acct-track">{orders.filter(order=>order.tracking_code).map(order=><li key={order.id}>
      <span><b><bdi>{order.tracking_code}</bdi></b> · {date(order.created_at)}</span><span className={'acct-status s-'+order.status}>{orderLabel(order.status)[lang]}</span>
      <Link className="acct-button" href={'/'+lang+'/tracking?code='+encodeURIComponent(order.tracking_code!)}>{T.trackBtn[lang]}</Link></li>)}</ul>
    <Link className="acct-link" href={'/'+lang+'/tracking'}>{T.trackForm[lang]} →</Link></div>
  const favorites=favoriteProducts(products,variants)
  if(view==='favorites')body=<FavoritesView lang={lang} products={favorites} signedIn initial={(wishes.data??[]).map(row=>row.product as string)}/>
  if(view==='addresses'){
    const editing=addresses.find(entry=>entry.id===query.edit)
    const rich='is_default' in (addresses[0]??{is_default:null})
    body=<div className="stack">
      {addresses.length?<ul className="acct-addresses">{addresses.map(entry=><li key={entry.id} className={entry.is_default?'default':''} data-testid="account-address">
        <div>{entry.label&&<b>{entry.label}</b>}{entry.is_default&&<span className="acct-badge">{T.defaultBadge[lang]}</span>}<p>{entry.address}<br/>{entry.city}{entry.phone&&<><br/><bdi dir="ltr">{entry.phone}</bdi></>}</p></div>
        <div className="acct-row">
          <Link className="acct-link" href={url+'?view=addresses&edit='+entry.id}>{T.edit[lang]}</Link>
          {rich&&!entry.is_default&&<form action={setDefaultAddress.bind(null,lang,entry.id)}><button className="acct-link">{T.setDefault[lang]}</button></form>}
          <form action={deleteAddress.bind(null,lang,entry.id)}><button className="acct-link danger">{T.remove[lang]}</button></form>
        </div></li>)}</ul>:<p className="acct-empty">{T.noAddress[lang]}</p>}
      <form className="acct-card stack" action={saveAddress.bind(null,lang)} key={editing?.id??'new'} data-testid="address-form">
        <h2>{editing?T.edit[lang]:T.add[lang]}</h2>
        {editing&&<input type="hidden" name="id" value={editing.id}/>}
        <label>{T.label[lang]}<input name="label" maxLength={40} defaultValue={editing?.label??''}/></label>
        <label>{words.city[lang]}<input name="city" required minLength={2} maxLength={80} autoComplete="address-level2" defaultValue={editing?.city}/></label>
        <label>{words.address[lang]}<input name="address" required minLength={5} maxLength={240} autoComplete="street-address" defaultValue={editing?.address}/></label>
        <label>{T.phone[lang]}<input name="phone" type="tel" maxLength={25} dir="ltr" autoComplete="tel" defaultValue={editing?.phone??''} placeholder="06 00 00 00 00"/></label>
        <label className="acct-check"><input type="checkbox" name="default" defaultChecked={Boolean(editing?.is_default)||!addresses.length}/>{T.makeDefault[lang]}</label>
        <button className="acct-button">{words.save[lang]}</button>
        {editing&&<Link className="acct-link" href={url+'?view=addresses'}>✕</Link>}
      </form></div>
  }
  if(view==='returns'){
    const requests=await client.from('return_requests').select('id,order_id,kind,reason,status,exchange_size,staff_note,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50)
    const selected=eligible.find(order=>order.id===query.order)??eligible[0]
    body=requests.error?<p className="acct-empty">{T.soon[lang]}</p>:<div className="stack"><p>{T.returnsIntro[lang]}</p>
      {eligible.length?<form className="acct-card stack" action={requestReturn.bind(null,lang)} data-testid="return-form">
        <label>{T.order[lang]}<select name="order_id" defaultValue={selected?.id}>{eligible.map(order=><option key={order.id} value={order.id}>{orderNumber(order.id)} · {date(order.created_at)} · {money(order.total,lang)}</option>)}</select></label>
        <fieldset className="acct-row"><legend>{T.kind[lang]}</legend>
          <label className="acct-check"><input type="radio" name="kind" value="exchange" defaultChecked/>{T.exchange[lang]}</label>
          <label className="acct-check"><input type="radio" name="kind" value="return"/>{T.ret[lang]}</label></fieldset>
        <label>{T.reason[lang]}<select name="reason">{(Object.keys(reasons) as (keyof typeof reasons)[]).map(key=><option key={key} value={key}>{reasons[key][lang]}</option>)}</select></label>
        <label>{T.newSize[lang]}<select name="exchange_size"><option value="">—</option>{Array.from({length:11},(_,i)=>36+i).map(size=><option key={size}>{size}</option>)}</select></label>
        <label>{T.more[lang]}<textarea name="details" maxLength={600} rows={3}/></label>
        <button className="acct-button">{T.send[lang]}</button></form>:<p className="acct-empty">{T.noEligible[lang]}</p>}
      {Boolean(requests.data?.length)&&<><h2>{T.myRequests[lang]}</h2><ul className="acct-track">{requests.data!.map(entry=><li key={entry.id}>
        <span><b>{orderNumber(entry.order_id)}</b> · {(entry.kind==='exchange'?T.exchange:T.ret)[lang]}{entry.exchange_size?' → '+entry.exchange_size:''} · {reasons[entry.reason as keyof typeof reasons]?.[lang]}</span>
        <span className="acct-status">{requestStatus[entry.status as keyof typeof requestStatus]?.[lang]??entry.status}</span>{entry.staff_note&&<small>{entry.staff_note}</small>}</li>)}</ul></>}
    </div>
  }
  if(view==='reviews'){
    let reviews=await client.from('product_reviews').select('id,product,rating,body,approved,created_at,reply').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50)
    if(reviews.error)reviews=await client.from('product_reviews').select('id,product,rating,body,approved,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50) as typeof reviews
    const reviewed=new Set((reviews.data??[]).map(row=>row.product))
    const bought=[...new Set(orders.filter(order=>order.status==='delivered').flatMap(order=>(order.order_items??[]).map(item=>variantBySku.get(item.sku)?.product).filter(Boolean) as string[]))].filter(slug=>!reviewed.has(slug))
    const title=(slug:string)=>products.find(product=>product.slug===slug)?.title[lang]+' · '+(variants.find(variant=>variant.product===slug)?.color[lang]??slug)
    body=<div className="stack"><p>{T.reviewsIntro[lang]}</p>
      {bought.length>0&&<><h2>{T.toReview[lang]}</h2><ul className="acct-track">{bought.map(slug=><li key={slug}><span>{title(slug)}</span><Link className="acct-button" href={'/'+lang+'/product/'+slug+'?review=1#reviews'}>{T.write[lang]}</Link></li>)}</ul></>}
      {reviews.data?.length?<ul className="acct-reviews">{reviews.data.map(review=><li key={review.id}>
        <header><b>{title(review.product)}</b><span aria-label={review.rating+'/5'}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</span><span className="acct-status">{(review.approved?T.published:T.pending)[lang]}</span></header>
        <p>{review.body}</p>{'reply' in review&&review.reply&&<blockquote><small>{T.reply[lang]}</small><p>{String(review.reply)}</p></blockquote>}</li>)}</ul>:<p className="acct-empty">{T.noReviews[lang]}</p>}
    </div>
  }
  if(view==='security')body=<div className="stack">
    <p><small>{T.email[lang]}</small><br/><bdi>{user.email}</bdi></p>
    <form className="acct-card stack" action={changePassword.bind(null,lang)}>
      <label>{T.current[lang]}<input name="current" type="password" autoComplete="current-password" required maxLength={128}/></label>
      <label>{T.next[lang]}<input name="next" type="password" autoComplete="new-password" required minLength={12} maxLength={128}/></label>
      <button className="acct-button">{T.change[lang]}</button></form>
    <form action={change}><input type="hidden" name="action" value="logout"/><button className="acct-button secondary">{T.logoutAll[lang]}</button></form>
  </div>

  return <div className="acct" data-testid="account-shell">
    <details className="acct-mobile-nav"><summary>{icons[view]} {T[view][lang]} <span aria-hidden="true">▾</span></summary><nav aria-label={T.menu[lang]}>{nav}</nav></details>
    <aside className="acct-side"><div className="acct-avatar" aria-hidden="true">{name.slice(0,1).toUpperCase()}</div><p><b>{name}</b><br/><small><bdi>{user.email}</bdi></small></p><nav aria-label={T.menu[lang]}>{nav}</nav></aside>
    <section className="acct-main" aria-labelledby="account-title">
      {view!=='dashboard'&&<h2 id="account-title" className="acct-title">{T[view][lang]}</h2>}{view==='dashboard'&&<span id="account-title" hidden>{T.dashboard[lang]}</span>}
      {message}{[profile,addressRows,orderRows,wishes].some(result=>result.error)&&<p role="alert" className="acct-alert">{words.error[lang]}</p>}
      {body}
    </section>
  </div>
}
