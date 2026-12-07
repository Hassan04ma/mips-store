import {tr,type Translation} from './content'

export type FaqEntry={question:Translation;answer:Translation}
const faq=(question:Translation,answer:Translation):FaqEntry=>({question,answer})
export const defaultFaq=[
  faq(tr('Comment fonctionne la livraison ?','كيف يتم التوصيل؟','How does delivery work?'),tr('Choisissez votre ville à la commande pour voir les options et frais configurés. Un délai estimatif apparaît lorsqu’il est renseigné.','اختر مدينتك عند الطلب للاطلاع على الخيارات والرسوم المتاحة. يظهر الأجل التقديري إذا كان محدداً.','Choose your city at checkout to see the available options and fees. An estimated delivery time appears when one has been configured.')),
  faq(tr('Puis-je payer à la livraison ?','هل يمكن الدفع عند الاستلام؟','Can I pay on delivery?'),tr('Oui. Le paiement se fait à la livraison en dirhams marocains. Le total est affiché avant validation.','نعم، يتم الدفع عند الاستلام بالدرهم المغربي، ويظهر المجموع قبل التأكيد.','Yes. Payment is made on delivery in Moroccan dirhams. Your total appears before you place the order.')),
  faq(tr('Comment choisir ma pointure ?','كيف أختار مقاسي؟','How do I choose a size?'),tr('Consultez notre guide des pointures et les tailles disponibles sur la fiche du modèle.','اطّلع على دليل المقاسات والخيارات المتوفرة في صفحة المنتج.','Check our size guide and the available sizes on the product page.')),
  faq(tr('Comment demander un retour ?','كيف أطلب إرجاع المنتج؟','How do I request a return?'),tr('Contactez le service client avec votre référence de commande. La page Retours et remboursements indique l’état des conditions applicables.','تواصل مع خدمة العملاء وأرسل رقم الطلب. راجع صفحة الإرجاع والاسترداد للاطلاع على حالة الشروط.','Contact customer service with your order reference. The Return and Refund Policy shows the status of the terms.')),
  faq(tr('Puis-je demander un échange ?','هل يمكنني طلب استبدال المنتج؟','Can I request an exchange?'),tr('Contactez le service client avec votre référence et la pointure ou couleur souhaitée pour vérifier les options.','أرسل رقم الطلب والمقاس أو اللون المطلوب إلى خدمة العملاء للتحقق من الخيارات.','Contact customer service with your order reference and desired size or colour so they can check the options.')),
  faq(tr('Comment suivre ma commande ?','كيف أتتبع طلبي؟','How do I track my order?'),tr('Ouvrez la page de suivi et saisissez la référence de votre commande.','افتح صفحة التتبع وأدخل رقم طلبك.','Open order tracking and enter your order reference.')),
  faq(tr('Comment contacter le service client ?','كيف أتواصل مع خدمة العملاء؟','How do I reach customer service?'),tr('Nos coordonnées WhatsApp et e-mail sont disponibles sur la page Contact et dans le pied de page.','تجد رقم واتساب والبريد الإلكتروني في صفحة التواصل وأسفل الموقع.','Our WhatsApp and email details are available on the Contact page and in the footer.')),
]
export const refinements={
  brand:tr('La collection Signature','مجموعة سيغنتشر','The Signature collection'),
  shopping:tr('Boutique','التسوق','Shopping'),
  customer:tr('Service client','خدمة العملاء','Customer service'),
  legal:tr('Informations légales','المعلومات القانونية','Legal'),
  rights:tr('Tous droits réservés.','جميع الحقوق محفوظة.','All rights reserved.'),
  verified:tr('Achat vérifié','عملية شراء مؤكدة','Verified purchase'),
  noReviews:tr('Les avis seront affichés après un achat livré et une modération.','تظهر التقييمات بعد تسليم الطلب ومراجعة التقييم.','Reviews appear after a delivered purchase and moderation.'),
  reviewPhoto:tr('Photo du produit (facultative)','صورة للمنتج (اختيارية)','Product photo (optional)'),
  dispatch:tr('Livraison selon la ville','التوصيل حسب المدينة','Delivery by city'),
  service:tr('Une question ? Contactez-nous','عندك سؤال؟ تواصل معنا','Questions? Get in touch'),
  arrivalsEmpty:tr('Les prochaines nouveautés apparaîtront ici.','ستظهر المنتجات الجديدة هنا عند توفرها.','New arrivals will appear here when available.'),
}
