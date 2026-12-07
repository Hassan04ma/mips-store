import {tr,words,type Translation} from './content'
export const labels={
  account:tr('Mon compte','حسابي','My account'),wishlist:tr('Favoris','المفضلة','Wishlist'),
  localWishlist:tr('Favoris sur cet appareil','المفضلة على هذا الجهاز','Wishlist on this device'),
  login:tr('Se connecter','تسجيل الدخول','Sign in'),register:tr('Créer un compte','إنشاء حساب','Create an account'),
  recover:tr('Mot de passe oublié','نسيت كلمة المرور','Forgot password'),password:tr('Mot de passe','كلمة المرور','Password'),
  checkMail:tr('Vérifiez votre boîte e-mail si un lien vous a été envoyé.','تحقّق من بريدك إذا وصلك رابط.','Check your inbox if a link was sent.'),
  saved:tr('Modifications enregistrées.','تم حفظ التعديلات.','Changes saved.'),
  logout:tr('Se déconnecter','تسجيل الخروج','Sign out'),profile:tr('Profil','الملف الشخصي','Profile'),
  addresses:tr('Adresses enregistrées','العناوين المحفوظة','Saved addresses'),orders:tr('Mes commandes','طلباتي','My orders'),
  featured:tr('La sélection MIPS','مختارات ميبس','The MIPS edit'),arrivals:tr('Nouveautés','وصل حديثاً','New arrivals'),
  sort:tr('Trier','ترتيب','Sort'),recommended:tr('Recommandés','المقترحة','Recommended'),
  ascending:tr('Prix croissant','السعر تصاعدياً','Price low to high'),descending:tr('Prix décroissant','السعر تنازلياً','Price high to low'),
  inStock:tr('En stock','متوفر','In stock'),pause:tr('Mettre en pause','إيقاف مؤقت','Pause'),
  play:tr('Reprendre','استئناف','Play'),zoom:tr('Agrandir la photo','تكبير الصورة','Zoom image'),
  close:tr('Fermer','إغلاق','Close'),reviews:tr('Avis','التقييمات','Reviews'),review:tr('Votre avis','تقييمك','Your review'),
  rating:tr('Note','النجوم','Rating'),draft:tr('Brouillon à valider avant publication commerciale','مسودة تحتاج إلى مراجعة قبل النشر التجاري','Draft requiring review before commercial publication'),
  policies:tr('Pages et politiques','الصفحات والسياسات','Pages and policies'),seo:tr('Référencement','إعدادات محركات البحث','SEO settings'),
  estimate:tr('Délai estimé','مدة التوصيل التقديرية','Delivery estimate'),freeFrom:tr('Livraison offerte dès','توصيل مجاني ابتداءً من','Free shipping from'),
  noZone:tr('Les zones et tarifs confirmés apparaissent au moment de la commande.','تظهر المناطق والأسعار المؤكدة عند إتمام الطلب.','Confirmed zones and rates are shown at checkout.'),
  apply:tr('Appliquer','تطبيق','Apply'),clear:tr('Effacer','مسح','Clear'),collection:tr('Sabots Signature','صنادل سيغنتشر','Signature clogs'),
  media:tr('Bibliothèque de médias','مكتبة الوسائط','Media library'),
}
export type StorePage={slug:string;title:Translation;body:Translation;approved:boolean}
const page=(slug:string,title:Translation,body:Translation,approved=false):StorePage=>({slug,title,body,approved})
export const pages=[
  page('privacy',tr('Confidentialité','سياسة الخصوصية','Privacy Policy'),tr('Les informations saisies servent à gérer le compte, les commandes et la livraison. Les coordonnées du service client figurent sur la page Contact. Les durées de conservation et le détail des destinataires restent à confirmer.','تُستخدم المعلومات المدخلة لإدارة الحساب والطلبات والتوصيل. بيانات خدمة العملاء في صفحة الاتصال. مدد الاحتفاظ بالبيانات والجهات التي تستلمها بحاجة إلى تأكيد.','Information entered is used to operate accounts, orders and delivery. Customer support details are on the Contact page. Retention periods and recipient details are pending confirmation.')),
  page('terms',tr('Conditions générales','الشروط والأحكام','Terms and Conditions'),tr('La fiche produit indique son prix en MAD et sa disponibilité. Le récapitulatif présente le montant de la commande avant validation. L’identité juridique du vendeur et les clauses commerciales restent à compléter.','تعرض صفحة المنتج ثمنه بالدرهم المغربي وتوفره. يظهر إجمالي الطلب قبل التأكيد. بيانات البائع القانونية والبنود التجارية ما زالت بحاجة إلى استكمال.','Each product page shows its MAD price and availability. The order summary shows the total before submission. The seller’s legal identity and commercial terms need to be completed.')),
  page('shipping',tr('Politique de livraison','سياسة التوصيل','Shipping Policy'),words.unavailableCheckout),
  page('returns',tr('Retours et remboursements','الإرجاع والاسترداد','Return and Refund Policy'),tr('Contactez le service client avec la référence de commande. Les délais, frais et modalités définitives de retour ou de remboursement restent à valider.','تواصل مع خدمة العملاء وأرسل رقم الطلب. آجال الإرجاع والاسترداد والتكاليف والشروط النهائية تحتاج إلى مراجعة.','Contact customer support with the order reference. Final return and refund time limits, fees and terms need approval.')),
  page('payment',tr('Politique de paiement','سياسة الدفع','Payment Policy'),tr('Le paiement se fait à la livraison en dirhams marocains (MAD). Le montant affiché à la commande tient compte des frais disponibles et des remises valides.','يتم الدفع عند الاستلام بالدرهم المغربي. المبلغ الظاهر عند الطلب يشمل رسوم التوصيل المطبقة والخصومات الصالحة.','Pay in Moroccan dirhams (MAD) on delivery. The checkout total includes applicable fees and valid discounts.')),
  page('cookies',tr('Politique de cookies','سياسة ملفات الارتباط','Cookie Policy'),tr('Le site utilise des cookies de session pour la connexion et le stockage du navigateur pour le panier et les favoris locaux. Les paramètres du navigateur permettent de les effacer.','يستخدم الموقع ملفات جلسة لتسجيل الدخول وتخزين المتصفح للسلة والمفضلة المحلية. يمكنك حذفها من إعدادات المتصفح.','The site uses session cookies for sign-in and browser storage for the cart and local wishlist. You can clear this data in browser settings.')),
  page('about',tr('À propos','من نحن','About us'),tr('MIPS STORE présente sa collection de sabots Signature au Maroc. Découvrez les coloris, les détails de finition et les pointures de chaque modèle.','يقدّم MIPS STORE مجموعة صنادل سيغنتشر في المغرب. اكتشف الألوان وتفاصيل التشطيب والمقاسات لكل موديل.','MIPS STORE offers its Signature clog collection in Morocco. Explore the colours, finishes and sizes of each style.'),true),
  page('contact',words.contact,tr('Une question sur un produit ou une commande ? Contactez-nous via les canaux ci-dessous.','عندك سؤال على منتج أو طلب؟ تواصل معنا عبر القنوات أسفله.','Have a question about a product or order? Reach us through the channels below.'),true),
  page('faq',tr('Questions fréquentes','الأسئلة الشائعة','Frequently asked questions'),tr('Comment payer ? À la livraison en MAD.\nOù suivre ma commande ? Utilisez la page de suivi et votre référence.\nFaut-il créer un compte ? Vous pouvez commander en tant qu’invité.','كيف أدفع؟ عند الاستلام بالدرهم المغربي.\nكيف أتتبع طلبي؟ افتح صفحة التتبع وأدخل رقم الطلب.\nهل يجب إنشاء حساب؟ يمكنك الطلب كضيف.','How do I pay? Pay in MAD on delivery.\nWhere can I track my order? Open order tracking and enter your reference.\nDo I need an account? Guest checkout is available.'),true),
  page('size-guide',tr('Guide des pointures','دليل المقاسات','Size guide'),tr('Mesurez les deux pieds debout, du talon jusqu’à l’orteil le plus long. Comparez la pointure que vous portez habituellement aux options du produit. Si vous hésitez entre deux pointures, demandez conseil à notre équipe.','قِس القدمين وأنت واقف من الكعب إلى أطول إصبع. قارن مقاسك المعتاد بالخيارات المعروضة في المنتج. إذا ترددت بين مقاسين فتواصل معنا.','Measure both feet while standing, from heel to longest toe. Compare your usual size with the options shown on the product. If you are between sizes, contact our team.'),true),
]
pages.find(p=>p.slug==='shipping')!.body=labels.noZone
export const defaultSeo={title:tr('MIPS STORE Maroc','ميبس ستور المغرب','MIPS STORE Morocco'),description:words.intro}
