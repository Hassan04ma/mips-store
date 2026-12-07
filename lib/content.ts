import {catalogMedia,collectionPoster,collectionVideo} from './catalog-media'
export const locales=['fr','ar','en'] as const
export type Lang=(typeof locales)[number]
export type Translation=Record<Lang,string>
export const tr=(fr:string,ar:string,en:string):Translation=>({fr,ar,en})
export const words={
  home:tr('Accueil','الرئيسية','Home'), shop:tr('Collection','المجموعة','Collection'),
  categories:tr('Catégories','التصنيفات','Categories'), offers:tr('Offres','العروض','Offers'),
  cart:tr('Panier','السلة','Cart'), checkout:tr('Commander','إتمام الطلب','Checkout'),
  track:tr('Suivre ma commande','تتبّع طلبي','Track my order'), admin:tr('Administration','الإدارة','Administration'),
  cod:tr('Paiement à la livraison au Maroc','الدفع عند الاستلام في المغرب','Cash on delivery in Morocco'),
  title:tr('L’allure au quotidien.','أناقة كل يوم.','Everyday style.'),
  intro:tr('Les sabots Signature, entre lignes épurées et détails soignés.','صنادل سيغنتشر بتصميم بسيط وتفاصيل مدروسة.','Signature clogs with clean lines and carefully finished details.'),
  discover:tr('Découvrir la collection','اكتشف المجموعة','Explore the collection'),
  finish:tr('Le soin du détail','العناية بالتفاصيل','Care in the details'),
  detail:tr('Couture latérale visible, bride réglable et semelle intérieure souple.','خياطة جانبية بارزة وحزام قابل للتعديل ونعل داخلي طري.','Visible side stitching, an adjustable strap and a soft footbed.'),
  contact:tr('Contact','تواصل معنا','Contact'), size:tr('Pointure','المقاس','Size'),
  color:tr('Couleur','اللون','Colour'), add:tr('Ajouter au panier','أضف إلى السلة','Add to cart'),
  buy:tr('Commander maintenant','اطلب الآن','Order now'), remove:tr('Retirer','حذف','Remove'),
  unavailable:tr('Indisponible','غير متوفر','Unavailable'), qty:tr('Quantité','الكمية','Quantity'),increase:tr('Augmenter la quantité','زيادة الكمية','Increase quantity'),decrease:tr('Diminuer la quantité','نقص الكمية','Decrease quantity'),pending:tr('En attente de confirmation','في انتظار التأكيد','Awaiting confirmation'),
  empty:tr('Aucun article pour le moment.','لا توجد منتجات حالياً.','No items yet.'),
  search:tr('Rechercher','بحث','Search'), name:tr('Nom complet','الاسم الكامل','Full name'),
  phone:tr('Téléphone','الهاتف','Phone'), city:tr('Ville','المدينة','City'),
  address:tr('Adresse','العنوان','Address'), notes:tr('Notes (facultatif)','ملاحظات (اختياري)','Notes (optional)'),
  coupon:tr('Code promo','رمز الخصم','Coupon code'), total:tr('Total','المجموع','Total'),
  chooseCity:tr('Choisissez votre ville','اختار المدينة','Choose your city'), delivery:tr('Livraison','التوصيل','Delivery'), save:tr('Enregistrer','حفظ','Save'),
  sent:tr('Nous avons reçu votre commande.','توصلنا بطلبك.','We received your order.'),
  ref:tr('Référence','رقم الطلب','Reference'), unavailableCheckout:tr('Commande momentanément indisponible.','الطلب غير متاح حالياً.','Checkout is currently unavailable.'),
  error:tr('Vérifiez les données ou réessayez.','راجع البيانات أو حاول مرة أخرى.','Check your details or try again.'),
  colorTitle:tr('Trouvez votre couleur.','اختار اللون ديالك.','Find your colour.'),
  colorText:tr('Des tons naturels à porter toute la saison.','ألوان طبيعية كتلبسها طول الموسم.','Natural tones to wear all season.'),
  new:tr('En attente de confirmation','في انتظار التأكيد','Awaiting confirmation'), confirmed:tr('Confirmée','مؤكد','Confirmed'), shipped:tr('Expédiée','تم الشحن','Shipped'),
  delivered:tr('Livrée','تم التوصيل','Delivered'), cancelled:tr('Annulée','ملغى','Cancelled'), returned:tr('Retournée','مرتجع','Returned')
}
export type Variant={sku:string;product:string;color:Translation;size:number;price:number;old_price:number|null;stock:number;active:boolean}
export type Product={slug:string;category:string;title:Translation;description:Translation;media:string[];active:boolean;featured?:boolean;new_arrival?:boolean}
export type Category={slug:string;title:Translation;active:boolean}
export type Shipping={code:string;city:Translation;fee:number;free_from:number|null;active:boolean;estimate?:Translation|null}
export type Contact={whatsapp:string;email:string;instagram:string;tiktok:string}
export type Slide={title:Translation;text:Translation;image:string;mobileImage?:string;mobilePosition?:'top'|'center'|'bottom';cta?:Translation;href?:string}
export type Home={announcement:Translation;slides:Slide[];video:string;story:Translation;maxQuantity?:number;announcements?:Translation[];faq?:{question:Translation;answer:Translation}[]}
export const defaultContact:Contact={whatsapp:'212624529737',email:'mipsstore.ma@gmail.com',instagram:'https://www.instagram.com/mipsstore/',tiktok:'https://www.tiktok.com/@mipsstore.ma'}
export const defaultHome:Home={announcement:words.cod,announcements:[tr('Collection Signature · Découvrez les coloris','مجموعة سيغنتشر · اكتشف الألوان','Signature collection · Explore the colours')],slides:[
  {title:words.title,text:words.intro,image:collectionPoster,mobilePosition:'center'},
  {title:words.finish,text:words.detail,image:'/assets/real/beige-angle.webp',mobilePosition:'bottom'},
  {title:words.colorTitle,text:words.colorText,image:'/assets/real/noir-angle.webp',mobilePosition:'bottom'}
],video:collectionVideo,story:words.detail,maxQuantity:10}
export function resolveHome(recorded?:Home):Home{
  if(!recorded)return defaultHome
  const bundledImages=[['/assets/hero.jpg','/assets/lifestyle-1.webp'],['/assets/olive-pierre.jpg','/assets/lifestyle-2.webp'],['/assets/marron-pierre.jpg','/assets/lifestyle-3.webp']]
  return {...defaultHome,...recorded,
    video:recorded.video==='/assets/signature.mp4'?collectionVideo:recorded.video,
    slides:recorded.slides.map((slide,i)=>bundledImages[i]?.includes(slide.image)?
      {...defaultHome.slides[i],...slide,image:defaultHome.slides[i].image}:slide)}
}
export const seedCategory:Category={slug:'sabots',title:tr('Sabots','صنادل مغلقة','Clogs'),active:true}
const colors={
  beige:tr('Beige','بيج','Beige'),olive:tr('Olive','زيتوني','Olive'),marron:tr('Marron','بني','Brown'),
  gris:tr('Gris','رمادي','Grey'),noir:tr('Noir','أسود','Black')
}
export const seedProducts:Product[]=Object.entries(colors).map(([slug,color])=>({
  slug,category:'sabots',title:tr('Signature · '+color.fr,'سيغنتشر · '+color.ar,'Signature · '+color.en),
  description:words.detail,media:catalogMedia(slug),active:true
}))
export const seedVariants:Variant[]=Object.entries(colors).flatMap(([product,color])=>[40,41,42,43,44].map(size=>({
  sku:'MIPS-'+product.toUpperCase()+'-'+size,product,color,size,price:220,old_price:null,stock:0,active:true
})))
export const money=(n:number,lang:Lang)=>new Intl.NumberFormat(lang==='ar'?'ar-MA':lang==='fr'?'fr-MA':'en-MA',{style:'currency',currency:'MAD',maximumFractionDigits:0}).format(n)
export const isLang=(v:string):v is Lang=>locales.some(l=>l===v)
export const isVideo=(url:string)=>/\.(mp4|webm)(\?|$)/i.test(url)
