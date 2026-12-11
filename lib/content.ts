export const locales=['fr','ar','en'] as const
export type Lang=(typeof locales)[number]
export type Translation=Record<Lang,string>
export const tr=(fr:string,ar:string,en:string):Translation=>({fr,ar,en})
export const words={
  home:tr('Accueil','الرئيسية','Home'), shop:tr('Collection','المجموعة','Collection'),
  categories:tr('Catégories','التصنيفات','Categories'), offers:tr('Offres','العروض','Offers'),
  cart:tr('Panier','السلة','Cart'), checkout:tr('Commander','إتمام الطلب','Checkout'),
  track:tr('Suivre ma commande','تتبع طلباتي','Track my orders'), admin:tr('Administration','الإدارة','Administration'),
  cod:tr('Paiement à la livraison au Maroc','الدفع عند الاستلام في المغرب','Cash on delivery in Morocco'),
  title:tr('L’allure au quotidien.','أناقة كل يوم.','Everyday style.'),
  intro:tr('Les sabots Signature, entre lignes épurées et détails soignés.','صنادل سيغنتشر بتصميم بسيط وتفاصيل مدروسة.','Signature clogs with clean lines and carefully finished details.'),
  discover:tr('Découvrir la collection','اكتشف المجموعة','Explore the collection'),
  finish:tr('Le soin du détail','العناية بالتفاصيل','Care in the details'),
  detail:tr('Couture latérale visible, bride réglable et semelle intérieure souple.','خياطة جانبية بارزة وحزام قابل للتعديل ونعل داخلي طري.','Visible side stitching, an adjustable strap and a soft footbed.'),
  contact:tr('Contact','تواصل معنا','Contact'), size:tr('Pointure','المقاس','Size'),
  color:tr('Couleur','اللون','Colour'), add:tr('Ajouter au panier','أضف إلى السلة','Add to cart'),
  buy:tr('Commander maintenant','اطلب الآن','Order now'), remove:tr('Retirer','حذف','Remove'),
  unavailable:tr('Indisponible','غير متوفر','Unavailable'), qty:tr('Quantité','الكمية','Quantity'),
  empty:tr('Aucun article pour le moment.','لا توجد منتجات حالياً.','No items yet.'),
  search:tr('Rechercher','بحث','Search'), name:tr('Nom complet','الاسم الكامل','Full name'),
  phone:tr('Téléphone','الهاتف','Phone'), city:tr('Ville','المدينة','City'),
  address:tr('Adresse','العنوان','Address'), notes:tr('Notes (facultatif)','ملاحظات (اختياري)','Notes (optional)'),
  coupon:tr('Code promo','رمز الخصم','Coupon code'), total:tr('Total','المجموع','Total'),
  delivery:tr('Livraison','التوصيل','Delivery'), save:tr('Enregistrer','حفظ','Save'),
  sent:tr('Commande enregistrée.','تم تسجيل الطلب.','Order received.'),
  ref:tr('Référence','رقم الطلب','Reference'), unavailableCheckout:tr('Commande momentanément indisponible.','الطلب غير متاح حالياً.','Checkout is currently unavailable.'),
  error:tr('Vérifiez les données ou réessayez.','راجع البيانات أو حاول مرة أخرى.','Check your details or try again.'),
  colorTitle:tr('Trouvez votre couleur.','اختار اللون ديالك.','Find your colour.'),
  colorText:tr('Des tons naturels à porter toute la saison.','ألوان طبيعية كتلبسها طول الموسم.','Natural tones to wear all season.'),
  new:tr('Nouvelle commande','طلب جديد','New order'), no_answer:tr('Sans réponse','بدون رد','No answer'),
  preparing:tr('En préparation','قيد التجهيز','Preparing'), collected:tr('Récupérée par transporteur','استلمها الناقل','Collected by carrier'),
  out_for_delivery:tr('En cours de livraison','في طور التوصيل','Out for delivery'), confirmed:tr('Confirmée','مؤكد','Confirmed'), shipped:tr('Expédiée','تم الشحن','Shipped'),
  refused:tr('Refusée','مرفوض','Refused'), refunded:tr('Remboursée','تم استرداد المبلغ','Refunded'),
  delivered:tr('Livrée','تم التوصيل','Delivered'), cancelled:tr('Annulée','ملغى','Cancelled'), returned:tr('Retour','مرتجع','Returned')
}
export type Variant={sku:string;product:string;color:Translation;size:number;price:number;old_price:number|null;stock:number;active:boolean}
export type GalleryItem={id:string;kind:'image'|'video';url:string;thumb?:string;original?:string;alt?:Translation;main?:boolean;hover?:boolean;poster?:string}
export type Product={slug:string;category:string;title:Translation;description:Translation;media:string[];gallery?:GalleryItem[]|null;seo_title?:Translation;seo_description?:Translation;tags?:string[];active:boolean;featured?:boolean;new_arrival?:boolean}
export type Category={slug:string;title:Translation;active:boolean;image?:string|null}
export type Shipping={code:string;city:Translation;fee:number;free_from:number|null;active:boolean;estimate?:Translation|null}
export type Contact={brandName:string;phone:string;whatsapp:string;email:string;instagram:string;tiktok:string}
export type Slide={title:Translation;text:Translation;image:string;mobileImage?:string;mobilePosition?:'top'|'center'|'bottom';cta?:Translation;href?:string}
export type TrustItem={title:Translation;text:Translation}
export type Home={announcement:Translation;slides:Slide[];video:string;videoPoster?:string;story:Translation;announcements?:Translation[];faq?:{question:Translation;answer:Translation}[];trust?:TrustItem[]}
export const defaultContact:Contact={brandName:'MIPS STORE',phone:'+212663368805',whatsapp:'212663368805',email:'mipsstore.ma@gmail.com',instagram:'https://www.instagram.com/mipsstore/',tiktok:'https://www.tiktok.com/@mipsstore.ma'}
export const defaultHome:Home={announcement:words.cod,announcements:[tr('Collection Signature · Découvrez les coloris','مجموعة سيغنتشر · اكتشف الألوان','Signature collection · Explore the colours')],slides:[
  {title:words.title,text:words.intro,image:'/assets/lifestyle-1.webp'},
  {title:words.finish,text:words.detail,image:'/assets/lifestyle-2.webp'},
  {title:words.colorTitle,text:words.colorText,image:'/assets/lifestyle-3.webp'}
],video:'/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.00_52228903.mp4',videoPoster:'/assets/real-studio/beige-sides.webp',story:words.detail}
/** Six trust promises of the storefront (editable in Admin › AI Studio homepage › trust). */
export const defaultTrust:TrustItem[]=[
  {title:tr('Livraison gratuite','توصيل مجاني','Free delivery'),text:tr('Partout au Maroc, sans minimum.','لكل مدن المغرب، دون حد أدنى.','Everywhere in Morocco, no minimum.')},
  {title:tr('Paiement à la livraison','الدفع عند الاستلام','Cash on delivery'),text:tr('Vous payez en recevant votre colis.','تدفع عند استلام طلبك.','You pay when your parcel arrives.')},
  {title:tr('Qualité et finitions soignées','جودة وتشطيب متقن','Quality and careful finish'),text:tr('Coutures, cuir et semelle contrôlés.','خياطة وجلد ونعل تحت المراقبة.','Stitching, leather and footbed checked.')},
  {title:tr('Service client WhatsApp','خدمة الزبناء عبر واتساب','WhatsApp customer service'),text:tr('Une réponse rapide, 7 jours sur 7.','رد سريع طيلة أيام الأسبوع.','A quick answer, 7 days a week.')},
  {title:tr('Commande simple et sécurisée','طلب سهل وآمن','Simple, secure ordering'),text:tr('Quelques champs, aucune carte bancaire.','بضع خانات فقط، دون بطاقة بنكية.','A few fields, no bank card.')},
  {title:tr('Suivi de commande','تتبع الطلب','Order tracking'),text:tr('Un numéro de suivi pour chaque commande.','رقم تتبع لكل طلب.','A tracking number for every order.')},
]
export function resolveHome(recorded?:Home):Home{
  if(!recorded)return defaultHome
  const originals=['/assets/hero.jpg','/assets/olive-pierre.jpg','/assets/marron-pierre.jpg']
  const legacy=recorded.slides.length===originals.length&&recorded.slides.every((slide,i)=>slide.image===originals[i])
  return {...defaultHome,...recorded,videoPoster:recorded.video===defaultHome.video?defaultHome.videoPoster:recorded.videoPoster,slides:legacy?
    recorded.slides.map((slide,i)=>({...slide,image:defaultHome.slides[i].image})):recorded.slides}
}
export const seedCategory:Category={slug:'sabots',title:tr('Sabots','صنادل مغلقة','Clogs'),active:true}
const colors={
  beige:tr('Beige','بيج','Beige'),olive:tr('Vert olive','أخضر زيتوني','Olive green'),marron:tr('Marron','بني','Brown'),
  gris:tr('Gris','رمادي','Grey'),noir:tr('Noir','أسود','Black')
}
export const seedProducts:Product[]=Object.entries(colors).map(([slug,color])=>({
  slug,category:'sabots',title:tr('Signature · '+color.fr,'سيغنتشر · '+color.ar,'Signature · '+color.en),
  description:words.detail,media:[slug==='beige'?'pierre':'main','cote','dessus','dessous'].map(v=>'/assets/'+slug+'-'+v+'.jpg'),active:true
}))
export const seedVariants:Variant[]=Object.entries(colors).flatMap(([product,color])=>[40,41,42,43,44].map(size=>({
  sku:'MIPS-'+product.toUpperCase()+'-'+size,product,color,size,price:220,old_price:280,stock:0,active:true
})))
export const money=(n:number,lang:Lang)=>new Intl.NumberFormat(lang==='ar'?'ar-MA':lang==='fr'?'fr-MA':'en-MA',{style:'currency',currency:'MAD',maximumFractionDigits:0}).format(n)
export const isLang=(v:string):v is Lang=>locales.some(l=>l===v)
export const isVideo=(url:string)=>/\.(mp4|webm)(\?|$)/i.test(url)
