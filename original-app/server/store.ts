import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_HOME_SECTION_IDS,
  createMoroccanCityRules,
  mergeMoroccanCities,
  normalizeHomeSections,
  type CategoryItem,
  type ContactInfo,
  type CouponRule,
  type GeneralStoreSettings,
  type HeroSlide,
  type MediaAsset,
  type PolicyPage,
  type ReviewItem,
  type SeoSettings,
  type StoreDesignConfig,
  type StoreState,
} from '../src/shared/commerce.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

export interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

export function createDefaultCategories(): CategoryItem[] {
  return [
    {
      id: 'cat-classic',
      slug: 'classic',
      name: { ar: 'كلاسيكي', fr: 'Classique', en: 'Classic' },
      description: {
        ar: 'ألوان أساسية أنيقة لكل يوم',
        fr: 'Coloris essentiels pour le quotidien',
        en: 'Essential everyday tones',
      },
      enabled: true,
    },
    {
      id: 'cat-earth',
      slug: 'earth',
      name: { ar: 'ترابي', fr: 'Terre', en: 'Earth' },
      description: {
        ar: 'درجات البني والزيتوني الدافئة',
        fr: 'Teintes naturelles marron et olive',
        en: 'Warm chestnut and olive tones',
      },
      enabled: true,
    },
    {
      id: 'cat-neutral',
      slug: 'neutral',
      name: { ar: 'محايد', fr: 'Neutre', en: 'Neutral' },
      description: {
        ar: 'درجات البيج والرمادي الهادئة',
        fr: 'Nuances douces sable et gris',
        en: 'Soft sand and stone shades',
      },
      enabled: true,
    },
  ];
}

export function createDefaultMediaLibrary(): MediaAsset[] {
  return [
    {
      id: 'media-logo-emblem',
      label: 'MIPS Logo — Transparent Emblem',
      url: '/assets/logo-emblem-transparent.png',
    },
    {
      id: 'media-logo-full-light',
      label: 'MIPS Logo — Full Transparent (Light Text)',
      url: '/assets/logo-full-transparent.png',
    },
    {
      id: 'media-logo-full-dark',
      label: 'MIPS Logo — Full Transparent (Dark Text)',
      url: '/assets/logo-full-dark-transparent.png',
    },
    {
      id: 'media-editorial-hero-duo',
      label: 'Hero Banner — Sunlit Stone Duo',
      url: '/assets/editorial/hero-duo-architectural.jpg',
    },
    {
      id: 'media-editorial-wearing-beige',
      label: 'Lookbook — Wearing Beige',
      url: '/assets/editorial/slider-wearing-beige.jpg',
    },
    {
      id: 'media-editorial-wearing-black',
      label: 'Lookbook — Wearing Matte Black',
      url: '/assets/editorial/slider-wearing-black.jpg',
    },
    {
      id: 'media-editorial-wearing-olive',
      label: 'Lookbook — Wearing Olive',
      url: '/assets/editorial/slider-wearing-olive.jpg',
    },
    {
      id: 'media-editorial-stitch-closeup',
      label: 'Craft Macro — 360° Stitching & Stud',
      url: '/assets/editorial/editorial-stitch-closeup.jpg',
    },
    {
      id: 'media-real-studio-beige',
      label: 'Real Product Pair (Left & Right) — Beige',
      url: '/assets/real-studio/beige-sides.jpg',
    },
    {
      id: 'media-real-studio-black',
      label: 'Real Product Pair (Left & Right) — Black',
      url: '/assets/real-studio/black-sides.jpg',
    },
    {
      id: 'media-real-studio-olive',
      label: 'Real Product Pair (Left & Right) — Olive',
      url: '/assets/real-studio/olive-sides.jpg',
    },
    {
      id: 'media-real-studio-grey',
      label: 'Real Product Pair (Left & Right) — Grey',
      url: '/assets/real-studio/grey-sides.jpg',
    },
    {
      id: 'media-real-studio-brown',
      label: 'Real Product Pair (Left & Right) — Brown',
      url: '/assets/real-studio/brown-sides.jpg',
    },
    {
      id: 'media-buckle-macro',
      label: 'Buckle Detail Macro — Sand Beige Suede',
      url: '/assets/aistudio/detail-buckle_d6b3badc.webp',
    },
    {
      id: 'media-real-hand-beige-stud',
      label: 'Real In-Hand Photo — Beige Stud Side',
      url: '/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg',
    },
    {
      id: 'media-real-hand-olive-stud',
      label: 'Real In-Hand Photo — Olive Stud & Footbed',
      url: '/assets/aistudio/h_29e63c1b.jpeg',
    },
    {
      id: 'media-real-hand-beige-buckle',
      label: 'Real In-Hand Photo — Beige Buckle Side',
      url: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.581_189b2c9b.jpeg',
    },
    {
      id: 'media-real-hand-olive-buckle',
      label: 'Real In-Hand Photo — Olive Buckle Side',
      url: '/assets/aistudio/2_b5233ee3.jpeg',
    },
    {
      id: 'media-real-hand-olive-footbed',
      label: 'Real In-Hand Photo — Olive Cork Footbed',
      url: '/assets/aistudio/g_b64ad6c3.jpeg',
    },
    {
      id: 'media-real-hand-brown-buckle',
      label: 'Real In-Hand Photo — Brown Buckle Front',
      url: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.58_c681a336.jpeg',
    },
    {
      id: 'media-real-hand-grey-stud',
      label: 'Real In-Hand Photo — Grey Stud & Cork Side',
      url: '/assets/aistudio/u_603a9db3.jpeg',
    },
    {
      id: 'media-real-hand-grey-buckle',
      label: 'Real In-Hand Photo — Grey Buckle Front',
      url: '/assets/aistudio/i_1d0bc1ac.jpeg',
    },
    {
      id: 'media-real-video-all',
      label: 'Real Product Video — Full Lineup',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.00_52228903.mp4',
    },
    {
      id: 'media-real-video-beige',
      label: 'Real Product Video — Sand Beige 360°',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.02_e61db693.mp4',
    },
    {
      id: 'media-real-video-grey',
      label: 'Real Product Video — Slate Grey 360°',
      url: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.24.50_a268192f.mp4',
    },
    {
      id: 'media-studio-beige',
      label: 'Studio Sunlit — Beige (-5)',
      url: '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png',
    },
    {
      id: 'media-studio-black',
      label: 'Studio Sunlit — Black (-1)',
      url: '/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png',
    },
    {
      id: 'media-studio-brown',
      label: 'Studio Sunlit — Brown (-4)',
      url: '/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png',
    },
    {
      id: 'media-studio-grey',
      label: 'Studio Sunlit — Grey (-3)',
      url: '/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png',
    },
    {
      id: 'media-studio-olive',
      label: 'Studio Sunlit — Olive (-2)',
      url: '/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png',
    },
    {
      id: 'media-real-black-hand',
      label: 'Real Handheld Photo — Matte Black',
      url: '/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.png',
    },
    {
      id: 'media-textured-beige',
      label: 'Textured Detail — Beige Brass Clasp',
      url: '/assets/aistudio/Sabot_mule_en_daim_beige_textur__aa9dc41b.png',
    },
    {
      id: 'media-white-black-buckle',
      label: 'Studio White — Black Buckle Variant',
      url: '/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.png',
    },
    {
      id: 'media-white-brown-buckle',
      label: 'Studio White — Brown Buckle Variant',
      url: '/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.png',
    },
    {
      id: 'media-white-grey-buckle',
      label: 'Studio White — Grey Buckle Variant',
      url: '/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.png',
    },
    {
      id: 'media-white-olive-buckle',
      label: 'Studio White — Olive Buckle Variant',
      url: '/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.png',
    },
  ];
}

export function createDefaultSlides(): HeroSlide[] {
  return [
    {
      id: 'slide-lifestyle-1',
      image: '/assets/editorial/hero-duo-architectural.jpg',
      title: {
        ar: 'راحة الجلد والفلين بتصميم عصري',
        fr: 'L’icône en suède & liège — Collection 2026',
        en: 'Architectural Suede & Cork Icons',
      },
      subtitle: {
        ar: 'صابو MIPS بالجلد الطبيعي ونعل الفلين وخياطة 360° · 220 درهم والدفع عند الاستلام',
        fr: 'Suède véritable, semelle anatomique en liège et couture 360° · 220 MAD à la livraison',
        en: 'Genuine suede, ergonomic natural cork & 360° stitching · 220 MAD COD',
      },
      ctaLabel: {
        ar: 'اكتشف التشكيلة',
        fr: 'Découvrir les couleurs',
        en: 'Shop the Collection',
      },
      targetColor: 'beige',
    },
    {
      id: 'slide-lifestyle-2',
      image: '/assets/editorial/slider-wearing-beige.jpg',
      title: {
        ar: 'إطلالة البيج اليومية بكل خفة',
        fr: 'Beige Sable — Porté avec légèreté',
        en: 'Sand Beige — Effortless Daily Wear',
      },
      subtitle: {
        ar: 'مريح طوال اليوم في المشي والعمل مع زر نحاسي وخياطة بيضاء متقنة',
        fr: 'Confort absolu de marche grâce à la semelle anatomique en liège',
        en: 'Styled with natural linen — brass clasp & breathable suede upper',
      },
      ctaLabel: {
        ar: 'اطلب البيج الآن',
        fr: 'Commander le Beige',
        en: 'Shop Beige',
      },
      targetColor: 'beige',
    },
    {
      id: 'slide-lifestyle-3',
      image: '/assets/editorial/slider-wearing-black.jpg',
      title: {
        ar: 'الكحل الأصلي بإطلالة أنيقة',
        fr: 'Noir Mat — Allure urbaine au quotidien',
        en: 'Matte Black — Sunlit Terrace Style',
      },
      subtitle: {
        ar: 'جلد سويد فاخر بلون أسود عميق ومقاسات من 40 إلى 44 لجميع مدن المغرب',
        fr: 'Suède noir profond, pointures 40 à 44 et livraison partout au Maroc',
        en: 'Rich matte black suede paired with contrast white perimeter stitching',
      },
      ctaLabel: {
        ar: 'اطلب الكحل الآن',
        fr: 'Découvrir le Noir',
        en: 'Shop Matte Black',
      },
      targetColor: 'black',
    },
    {
      id: 'slide-lifestyle-4',
      image: '/assets/editorial/slider-wearing-olive.jpg',
      title: {
        ar: 'الزيتوني الترابي بخفة طبيعية',
        fr: 'Olive — Teinte nature & confort durable',
        en: 'Earthy Olive — Tailored Outdoor Fit',
      },
      subtitle: {
        ar: 'لون مستوحى من الطبيعة مع إبزيم نحاسي ونعل مرن مضاد للانزلاق',
        fr: 'Boucle laiton antique et semelle EVA légère pour chaque pas',
        en: 'Natural olive suede crafted for warm Mediterranean mornings',
      },
      ctaLabel: {
        ar: 'شاهد اللون الزيتوني',
        fr: 'Voir l’Olive',
        en: 'Explore Olive',
      },
      targetColor: 'olive',
    },
    {
      id: 'slide-lifestyle-5',
      image: '/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png',
      title: {
        ar: 'البني الدافئ بجودة عالية',
        fr: 'Marron Tabac — Suède velouté',
        en: 'Tobacco Brown — Warm Suede Finish',
      },
      subtitle: {
        ar: '5 ألوان حقيقية من MIPS STORE متوفرة الآن والدفع عند الاستلام بالدرهم المغربي',
        fr: '5 coloris authentiques MIPS STORE · Paiement à la livraison en MAD',
        en: 'Five authentic MIPS STORE shades · Cash on Delivery in MAD',
      },
      ctaLabel: {
        ar: 'اطلب البني الآن',
        fr: 'Voir le Marron',
        en: 'Shop Brown',
      },
      targetColor: 'brown',
    },
  ];
}

export function createDefaultPolicies(): PolicyPage[] {
  const now = new Date().toISOString();
  return [
    {
      slug: 'privacy',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'سياسة الخصوصية وحماية المعطيات الشخصية',
        fr: 'Politique de confidentialité et protection des données',
        en: 'Privacy Policy & Personal Data Protection',
      },
      content: {
        ar: `تلتزم علامة MIPS STORE (الكائن مقرها بالدار البيضاء، المغرب) بحماية المعطيات الشخصية لزوارها وزبنائها وفق مقتضيات القانون المغربي رقم 09-08 الصادر بظهير شريف رقم 1-09-15 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي وتوجيهات اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP).

1. المسؤول عن المعالجة:
متجر MIPS STORE — الدار البيضاء، المغرب
البريد الإلكتروني: mipsstore.ma@gmail.com | الهاتف وواتساب: +212663368805

2. المعطيات التي يتم جمعها وغاياتها:
لا نجمع سوى المعطيات الضرورية لتنفيذ عقد البيع عن بعد وتوصيل الطلبات، وهي: الاسم الكامل، رقم الهاتف المغربي، المدينة، عنوان التوصيل، والبريد الإلكتروني عند التسجيل أو المتابعة. تُستعمل هذه المعطيات حصرياً لتأكيد الطلب، شحنه عبر الموزعين المعتمدين، معالجة طلبات الاستبدال أو الإرجاع، وإدارة حساب الزبون.

3. عدم التفويت لأغراض إعلانية:
لا يتم بيع معطياتكم أو تأجيرها أو مشاركتها مع أي طرف ثالث لأغراض تسويقية. تقتصر المشاركة على شركة التوصيل داخل المغرب في حدود المعلومات اللازمة لتسليم الطرد.

4. مدة الاحتفاظ والأمان:
نحتفظ بالمعطيات فقط للمدة اللازمة لإتمام الخدمة والالتزامات القانونية والمحاسبية المعمول بها في المغرب، مع اعتماد إجراءات تقنية لحماية الحسابات وكلمات المرور.

5. حقوقكم وفق القانون 09-08:
يحق لكل زبون طبقا للمواد 7 و8 و9 من القانون 09-08 طلب الولوج إلى معطياته الشخصية، تصحيحها، تحيينها، أو التعرض على معالجتها لأسباب مشروعة عبر مراسلتنا على البريد الإلكتروني: mipsstore.ma@gmail.com أو عبر واتساب +212663368805.`,
        fr: `MIPS STORE (basé à Casablanca, Maroc) s’engage à protéger les données personnelles de ses clients conformément à la loi marocaine n° 09-08 promulguée par le Dahir n° 1-09-15 du 18 février 2009 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, et sous le contrôle de la CNDP.

1. Responsable du traitement :
MIPS STORE — Casablanca, Maroc
E-mail : mipsstore.ma@gmail.com | Téléphone & WhatsApp : +212663368805

2. Données collectées et finalités :
Nous collectons uniquement les données indispensables à la préparation, la confirmation et la livraison de vos commandes : nom complet, numéro de téléphone marocain, ville, adresse de livraison et adresse e-mail le cas échéant. Elles sont utilisées exclusivement pour le traitement de votre commande, le service après-vente et la gestion de votre compte client.

3. Partage strictement limité :
Vos données ne sont jamais vendues ni cédées à des tiers à des fins publicitaires. Seules les informations nécessaires à l’acheminement du colis sont transmises au livreur au Maroc.

4. Conservation et sécurité :
Les données sont conservées pendant la durée nécessaire au suivi commercial et aux obligations légales marocaines applicables, avec sécurisation des accès clients.

5. Vos droits (Loi 09-08) :
Conformément aux articles 7, 8 et 9 de la loi 09-08, vous disposez d’un droit d’accès, de rectification et d’opposition pour motifs légitimes en nous écrivant à mipsstore.ma@gmail.com ou sur WhatsApp au +212663368805.`,
        en: `MIPS STORE (Casablanca, Morocco) processes customer personal data in strict compliance with Moroccan Law No. 09-08 enacted by Dahir No. 1-09-15 on the protection of individuals with regard to the processing of personal data, overseen by Morocco's CNDP.

1. Data Controller:
MIPS STORE — Casablanca, Morocco
Email: mipsstore.ma@gmail.com | Phone & WhatsApp: +212663368805

2. Data Collected & Purpose:
We collect only the information strictly necessary to process, confirm, and deliver your orders: full name, Moroccan phone number, city, delivery address, and optional email for account management. Data is used solely for order fulfillment, customer support, and returns handling.

3. Strict Confidentiality:
Personal information is never sold or rented for third-party advertising. Delivery details are shared solely with courier partners inside Morocco to complete your delivery.

4. Your Rights Under Law 09-08:
You hold the statutory right to access, correct, update, or object on legitimate grounds to your personal data by contacting mipsstore.ma@gmail.com or WhatsApp +212663368805.`,
      },
    },
    {
      slug: 'terms',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'الشروط والأحكام العامة للبيع',
        fr: 'Conditions générales de vente',
        en: 'Terms & Conditions of Sale',
      },
      content: {
        ar: `تحكم هذه الشروط والأحكام جميع عمليات الشراء المنجزة عبر متجر MIPS STORE طبقاً لأحكام القانون المغربي رقم 31-08 القاضي بتحديد تدابير لحماية المستهلك، والقانون رقم 53-05 المتعلق بالتبادل الإلكتروني للمعطيات القانونية.

1. هوية التاجر والمقر:
MIPS STORE — الدار البيضاء، المغرب
الهاتف وواتساب: +212663368805 | البريد الإلكتروني: mipsstore.ma@gmail.com
(يمكن لإدارة المتجر إضافة أرقام السجل التجاري RC والـ ICE عند التوفر من لوحة الإدارة).

2. المنتوجات وتوفر المخزون:
تُعرض المنتوجات بالصور والخصائص الحقيقية للجلد والفلين والخياطة مع المقاسات من 40 إلى 44. تخضع جميع الطلبات لتوفر المخزون الفعلي لكل لون ومقاس عند وقت التأكيد.

3. الأثمنة وإتمام العقد الإلكتروني (القانون 53-05 والقانون 31-08):
تُعرض جميع الأثمنة بالدرهم المغربي (MAD) مع توضيح ثمن المنتوج وأي تخفيض ومصاريف التوصيل حسب المدينة قبل التأكيد النهائي. بمجرد مراجعة ملخص الطلب والنقر على تأكيد الطلب، يتوصل الزبون برقم تتبع خاص وتتم مراجعة الطلب قبل الإرسال.

4. حق التراجع وإلغاء الطلب:
وفق المادة 36 من القانون 31-08، يحق للمستهلك التراجع أو طلب التبديل داخل أجل 7 أيام من تاريخ الاستلام الفعلي للمنتج وفق شروط سياسة الإرجاع. كما يمكن إلغاء الطلب قبل الشحن مباشرة عبر صفحة تتبع الطلب.

5. القانون الواجب التطبيق والاختصاص القضائي:
تخضع هذه الشروط للقانون المغربي. في حالة أي نزاع، تُعطى الأولوية للحل الحبي عبر خدمة الزبناء، وفي حالة تعذره يختص القضاء المغربي بالدار البيضاء بالنظر فيه.`,
        fr: `Les présentes conditions générales régissent les ventes conclues via la boutique en ligne MIPS STORE conformément à la loi marocaine n° 31-08 édictant des mesures de protection du consommateur et à la loi n° 53-05 relative à l’échange électronique de données juridiques.

1. Identification du vendeur :
MIPS STORE — Casablanca, Maroc
Téléphone & WhatsApp : +212663368805 | E-mail : mipsstore.ma@gmail.com
(Les identifiants fiscaux RC / ICE peuvent être ajoutés par le gérant depuis l’administration).

2. Produits et disponibilité :
Chaque fiche présente les photos réelles, coloris disponibles, pointures (40 à 44) et matières. Toute commande est acceptée dans la limite des stocks disponibles par couleur et pointure.

3. Prix et conclusion du contrat (Loi 53-05 & Loi 31-08) :
Les prix sont indiqués en Dirhams marocains (MAD). Avant la validation finale, le récapitulatif affiche clairement le sous-total, la remise éventuelle et les frais de livraison configurés par ville. L’acheteur reçoit immédiatement un numéro de suivi.

4. Droit de rétractation et annulation :
Conformément à l’article 36 de la loi 31-08, le client dispose d’un délai légal de 7 jours à compter de la réception pour exercer son droit de rétractation ou d’échange sur produit non porté. Toute commande non encore expédiée peut aussi être annulée via la page de suivi.

5. Droit applicable et litiges :
Les présentes conditions sont soumises au droit marocain. En l’absence d’accord amiable, les tribunaux compétents de Casablanca sont seuls compétents.`,
        en: `These Terms & Conditions govern all purchases on MIPS STORE under Moroccan Consumer Protection Law No. 31-08 and Moroccan Electronic Legal Data Exchange Law No. 53-05.

1. Seller Identification:
MIPS STORE — Casablanca, Morocco
Phone & WhatsApp: +212663368805 | Email: mipsstore.ma@gmail.com

2. Product Availability & Pricing:
All products are priced in Moroccan Dirhams (MAD). Real stock availability per color and EU size (40–44) is enforced, and exact city shipping fees are shown before confirmation.

3. Order Formation & Cancellation (Laws 53-05 & 31-08):
Orders are confirmed after reviewing the complete itemized summary and receive a unique tracking code. Orders not yet dispatched may be cancelled via Order Tracking.

4. Statutory Withdrawal & Jurisdiction:
In accordance with Article 36 of Law 31-08, customers retain a 7-day statutory withdrawal period from receipt of unworn items. Governing law is Moroccan law, with Casablanca courts holding jurisdiction if amicable resolution fails.`,
      },
    },
    {
      slug: 'shipping',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'سياسة الشحن والتوصيل',
        fr: 'Politique de livraison',
        en: 'Shipping & Delivery Policy',
      },
      content: {
        ar: `تنظم هذه السياسة عملية إرسال وتوصيل الطلبات داخل المملكة المغربية وفق مقتضيات القانون المغربي رقم 31-08 لحماية المستهلك:

1. التغطية الجغرافية:
نوصل انطلاقاً من الدار البيضاء إلى مختلف المدن والجهات المغربية المعتمدة في لائحة التوصيل عند إتمام الطلب.

2. مصاريف التوصيل ومهل التسليم:
تُحدد تعريفة الشحن، عتبة التوصيل المجاني، والمدة التقديرية للتسليم بدقة لكل مدينة حسب الإعدادات الظاهرة في صفحة إتمام الطلب (Checkout) قبل تأكيد الشراء، بدون أي مصاريف إضافية غير معلنة.

3. إجراءات التسليم والتواصل:
يتصل الموزع بالزبون هاتفياً لتنسيق ساعة التسليم في العنوان المحدد. يُرجى التأكد من صحة رقم الهاتف والعنوان لتفادي تأخر التسليم.

4. تأخر الشحن أو الإلغاء قبل الإرسال:
طبقا للقانون 31-08، يحق للزبون تتبع حالة طلبه وإلغاؤه قبل شحنه عبر صفحة "تتبع الطلب"، كما يتم إخطاره فوراً في حال أي طارئ يؤثر على موعد التسليم.`,
        fr: `La présente politique régit l’expédition des commandes à travers le Royaume du Maroc conformément à la loi n° 31-08 :

1. Zone de couverture :
Les expéditions sont assurées depuis Casablanca vers toutes les villes et régions du Maroc figurant lors du passage de commande.

2. Frais et délais de livraison :
Les tarifs de livraison, les seuils éventuels de gratuité et les délais estimatifs sont affichés de manière transparente avant la confirmation finale, exclusivement selon la grille configurée pour chaque ville.

3. Modalités de remise du colis :
Le livreur contacte le client par téléphone avant la livraison à l’adresse indiquée. Vérifiez l’exactitude de votre numéro et adresse pour faciliter la remise.

4. Suivi et annulation avant expédition :
Vous pouvez suivre votre commande et l’annuler avant son expédition depuis la page « Suivre une commande ». En cas de retard exceptionnel, le client est informé sans délai.`,
        en: `This policy governs order dispatch across the Kingdom of Morocco in accordance with Moroccan Law No. 31-08:

1. Coverage Across Morocco:
Orders ship from Casablanca across Moroccan cities and regions listed in checkout.

2. Transparent Fees & Timeframes:
Delivery fees, free-shipping thresholds, and estimated windows are displayed explicitly at checkout based on each city's active shipping configuration—with zero hidden charges.

3. Courier Delivery Coordination:
The courier contacts you by phone prior to delivery at your stated address. Orders not yet dispatched can be cancelled directly through the Track Order page.`,
      },
    },
    {
      slug: 'returns',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'سياسة الإرجاع والاستبدال واسترداد المبلغ',
        fr: 'Politique de retour, échange et remboursement',
        en: 'Return, Exchange & Refund Policy',
      },
      content: {
        ar: `طبقاً لأحكام المواد 36 إلى 40 من القانون المغربي رقم 31-08 المتعلق بحماية المستهلك:

1. مهلة التراجع القانونية (7 أيام):
يتمتع المستهلك بحق التراجع أو طلب تبديل المقاس أو اللون داخل أجل 7 أيام كاملة تبتدئ من تاريخ تسلم الطرد الفعلي.

2. شروط قبول الإرجاع أو التبديل:
لضمان النظافة وإعادة العرض، يجب أن يكون الصابو جديداً غير مستعمل خارجياً، ونظيف النعل، ومحفوظاً بحالته الأصلية مع التغليف والبطاقة المرفقة.

3. عيب في التصنيع أو خطأ في الطلب:
إذا وصلكم مقاس أو لون غير المطلوب أو منتج به عيب ظاهر، يتحمل متجر MIPS STORE كامل مصاريف الاستبدال أو الإرجاع دون أي تكلفة على الزبون. أما في حالة التبديل أو التراجع لاختيار شخصي مع سلامة المنتج، فتُطبق تعريفة الإرجاع الاعتيادية المعلنة عند التنسيق.

4. مسطرة الطلب وآجال الاسترداد (المادة 40):
لبدء طلب الإرجاع أو التبديل، يُرجى مراسلتنا عبر واتساب (+212663368805) أو البريد الإلكتروني (mipsstore.ma@gmail.com) مع رقم الطلب (MIPS-...). عند الموافقة واستلام المنتج وفحصه، يتم الاستبدال فوراً أو استرداد المبلغ عبر تحويل بنكي أو وسيلة متفق عليها داخل الأجل القانوني الأقصى المحدد في 15 يوماً.`,
        fr: `Conformément aux articles 36 à 40 de la loi marocaine n° 31-08 relative à la protection du consommateur :

1. Délai légal de rétractation (7 jours) :
Vous disposez d’un délai de 7 jours calendaires à compter de la date de réception effective de votre commande pour demander un échange de pointure/coloris ou un retour avec remboursement.

2. État du produit retourné :
Pour des raisons d’hygiène et de remise en stock, le sabot doit être neuf, non porté à l’extérieur, sans trace d’usure sur la semelle ni sur le suède, dans son emballage d’origine.

3. Défaut ou erreur de préparation :
En cas de défaut de fabrication ou d’erreur de référence/pointure imputable à MIPS STORE, les frais de retour et de réexpédition sont intégralement pris en charge par la boutique.

4. Procédure et délai de remboursement (Article 40) :
Contactez notre service client sur WhatsApp (+212663368805) ou par e-mail (mipsstore.ma@gmail.com) en indiquant votre numéro de commande. Après réception et vérification du produit, l’échange ou le remboursement est effectué dans le délai légal maximum de 15 jours.`,
        en: `In compliance with Articles 36–40 of Moroccan Consumer Protection Law No. 31-08:

1. Statutory 7-Day Withdrawal Right:
You have 7 calendar days from the date of delivery to request a size/color exchange or a return for refund.

2. Item Condition:
Returned clogs must be unworn outdoors, clean on both suede upper and sole, and returned in original packaging condition.

3. Defective or Incorrect Items:
If an item arrives damaged or differs from what you ordered, MIPS STORE covers all return/exchange delivery costs.

4. Refund Timing (Article 40):
Contact WhatsApp (+212663368805) or mipsstore.ma@gmail.com with your order number. Once inspected upon return, exchanges or refunds are completed within the statutory maximum of 15 days.`,
      },
    },
    {
      slug: 'payment',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'سياسة الدفع',
        fr: 'Politique de paiement',
        en: 'Payment Policy',
      },
      content: {
        ar: `1. العملة المعتمدة:
تُعرض وتُؤدى جميع الطلبات بالدرهم المغربي (MAD) طبقاً للأنظمة التجارية المعمول بها في المغرب.

2. وسيلة الدفع: الدفع نقداً عند الاستلام (COD):
يعتمد متجر MIPS STORE نظام الدفع نقداً عند الاستلام مباشرة للموزع عند توصيل طلبكم إلى عنوانكم، دون الحاجة لإدخال أي بيانات بطاقة بنكية عبر الإنترنت.

3. شفافية الفاتورة:
يشمل المبلغ الإجمالي النهائي ثمن المنتوج (بعد خصم أي كود تخفيض مفعل) مضافاً إليه واجب التوصيل الخاص بمدينتكم كما يظهر بوضوح في ملخص الطلب قبل التأكيد النهائي، مع تزويدكم بوصل وتتبع إلكتروني لطلبكم وفق القانون 53-05.`,
        fr: `1. Devise officielle :
Tous les prix et paiements sont libellés en Dirhams marocains (MAD).

2. Paiement à la livraison (Cash on Delivery) :
MIPS STORE applique exclusivement le paiement en espèces à la livraison (COD). Aucune donnée de carte bancaire n’est demandée ni enregistrée sur le site : vous réglez le montant exact directement au livreur lors de la réception du colis.

3. Transparence du montant :
Le total affiché avant validation inclut le prix des articles (après déduction d’un éventuel code promo) et les frais de livraison configurés pour votre ville, sans frais cachés.`,
        en: `1. Official Currency:
All prices and transactions are denominated strictly in Moroccan Dirhams (MAD).

2. Cash on Delivery (COD):
MIPS STORE operates via Cash on Delivery—no online bank card information is required or stored. Customers pay the exact confirmed total directly in cash upon delivery.

3. Complete Cost Transparency:
Your final total (product subtotal minus any valid promo code plus configured city shipping) is displayed clearly prior to confirmation.`,
      },
    },
    {
      slug: 'cookies',
      kind: 'legal',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'سياسة ملفات تعريف الارتباط',
        fr: 'Politique de cookies',
        en: 'Cookie & Local Storage Policy',
      },
      content: {
        ar: `يوضح هذا الإشعار كيفية استخدام متجر MIPS STORE لتقنيات التخزين في المتصفح طبقاً لمقتضيات القانون المغربي رقم 09-08 المتعلق بحماية المعطيات الشخصية:

1. التخزين التقني الضروري فقط:
يستخدم الموقع الحد الأدنى من التخزين الضروري في متصفحكم (Session / Browser State) حصرياً لحفظ سلة المشتريات، قائمة المفضلة، وتفضيل اللغة المختارة (العربية / الفرنسية / الإنجليزية) أثناء تصفحكم.

2. انعدام ملفات التتبع الإعلاني:
لا نستخدم أي ملفات تعريف ارتباط إعلانية أو برامج تتبع لطرف ثالث لبيع أو تحليل بيانات التصفح خارج نطاق المتجر دون موافقتكم الصريحة.

3. التحكم في الإعدادات:
يمكنكم في أي وقت مسح بيانات التصفح أو تعطيل ملفات الارتباط من إعدادات متصفحكم، مع العلم أن ذلك قد يعيد ضبط سلة المشتريات أو اللغة المختارة.`,
        fr: `La présente politique explique l’utilisation des traceurs et du stockage navigateur sur MIPS STORE conformément à la loi marocaine n° 09-08 :

1. Stockage strictement essentiel :
La boutique utilise uniquement des données techniques nécessaires au bon fonctionnement du site : conservation de votre panier, liste d’envies et langue choisie (AR / FR / EN) pendant votre session.

2. Aucun suivi publicitaire tiers :
Aucun cookie publicitaire ni traceur commercial tiers n’est déposé sans votre consentement préalable.

3. Gestion par l’utilisateur :
Vous pouvez à tout moment supprimer ou bloquer les cookies depuis les paramètres de votre navigateur (ce qui peut réinitialiser votre panier en cours).`,
        en: `This notice describes how MIPS STORE uses browser storage under Moroccan Law No. 09-08:

1. Strictly Essential Storage Only:
We use minimal technical browser storage solely to preserve your active shopping bag, wishlist items, and chosen language (AR / FR / EN) during navigation.

2. Zero Third-Party Ad Tracking:
No third-party advertising trackers or cross-site profiling cookies are active without explicit user consent.

3. User Control:
You may clear or restrict browser storage anytime in browser settings, though clearing session data will reset your active bag.`,
      },
    },
    {
      slug: 'about',
      kind: 'info',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'عن متجر MIPS STORE',
        fr: 'À propos de MIPS STORE',
        en: 'About MIPS STORE',
      },
      content: {
        ar: 'MIPS STORE علامة متخصصة في الأحذية والصابو المريح بالمغرب، تجمع بين جلد السويد الطبيعي، نعل الفلين المريح، والخياطة المتقنة على كامل المحيط.',
        fr: 'MIPS STORE est une marque marocaine dédiée aux sabots de confort, alliant cuir suède souple, semelle en liège anatomique et couture périmétrique soignée.',
        en: 'MIPS STORE is a Moroccan footwear brand dedicated to everyday comfort clogs crafted with genuine suede, ergonomic natural cork, and full perimeter stitching.',
      },
    },
    {
      slug: 'faq',
      kind: 'info',
      requiresLegalReview: false,
      updatedAt: now,
      title: {
        ar: 'الأسئلة الشائعة',
        fr: 'Questions fréquentes',
        en: 'Frequently Asked Questions',
      },
      content: {
        ar: '• هل الصابو مخيط أم ملصق فقط؟ الصابو مخيط بالكامل حول النعل.\n• كيف أؤدي ثمن الطلب؟ الدفع عند الاستلام بالدرهم المغربي.\n• كيف أختار المقاس؟ راجع دليل المقاسات أو تواصل معنا عبر واتساب.',
        fr: '• Le sabot est-il cousu ? Oui, la semelle bénéficie d’une couture intégrale sur tout le pourtour.\n• Comment payer ? Paiement en espèces à la livraison en MAD.\n• Comment choisir la pointure ? Consultez notre guide des pointures ou contactez-nous sur WhatsApp.',
        en: '• Is the sole stitched or only glued? Every pair features 360-degree stitched construction.\n• How do I pay? Cash on Delivery in Moroccan Dirhams (MAD).\n• Need help sizing? Check our Size Guide or message us on WhatsApp.',
      },
    },
  ];
}

export function createDefaultCoupons(): CouponRule[] {
  return [
    {
      id: 'coupon-welcome',
      code: 'MIPS10',
      type: 'percent',
      value: 10,
      minOrderMad: 220,
      active: true,
    },
  ];
}

export function createDefaultReviews(): ReviewItem[] {
  return [
    {
      id: 'rev-1',
      colorKey: 'beige',
      authorName: 'سلمى ب.',
      rating: 5,
      comment: 'مريح جداً فاللبسة والخياطة ديالو نقية ومتينة. اللون البيج جا زوين بزاف.',
      approved: true,
      createdAt: '2026-12-01T14:20:00.000Z',
    },
    {
      id: 'rev-2',
      colorKey: 'black',
      authorName: 'Karim M.',
      rating: 5,
      comment: 'Très bonne qualité de suède et semelle en liège confortable pour travailler toute la journée.',
      approved: true,
      createdAt: '2026-12-03T10:15:00.000Z',
    },
    {
      id: 'rev-3',
      colorKey: 'olive',
      authorName: 'Yasmine E.',
      rating: 5,
      comment: 'Love the earthy olive color and stitched sole. Sizing 40 fit accurately.',
      approved: true,
      createdAt: '2026-12-05T16:40:00.000Z',
    },
  ];
}

export function createDefaultContact(): ContactInfo {
  return {
    brandName: 'MIPS STORE',
    phone: '+212 6 63 36 88 05',
    whatsapp: '+212663368805',
    email: 'mipsstore.ma@gmail.com',
    instagram: 'https://www.instagram.com/mipsstore/',
    tiktok: 'https://www.tiktok.com/@mipsstore.ma',
    address: {
      ar: 'الدار البيضاء، المغرب',
      fr: 'Casablanca, Maroc',
      en: 'Casablanca, Morocco',
    },
    hours: {
      ar: 'الإثنين - السبت: 09:30 إلى 20:00',
      fr: 'Lun - Sam : 09h30 - 20h00',
      en: 'Mon - Sat: 09:30 - 20:00',
    },
    announcements: [
      {
        ar: 'الدفع عند الاستلام بالدرهم المغربي · خياطة متقنة 360°',
        fr: 'Paiement à la livraison en MAD · Couture périmétrique 360°',
        en: 'Cash on Delivery in MAD · 360° Perimeter Stitched Suede Clogs',
      },
      {
        ar: 'كود الخصم MIPS10 يمنحك تخفيض 10% · تواصل معنا عبر واتساب +212663368805',
        fr: 'Code promo MIPS10 : -10% sur votre commande · WhatsApp +212663368805',
        en: 'Use code MIPS10 for 10% off · WhatsApp support +212663368805',
      },
    ],
  };
}

export function createDefaultSeo(): SeoSettings {
  return {
    metaTitle: {
      ar: 'MIPS STORE — صابو طبيعي ومريح | الدفع عند الاستلام بالمغرب',
      fr: 'MIPS STORE — Sabots en Suède & Liège au Maroc | Paiement à la livraison',
      en: 'MIPS STORE — Genuine Suede & Cork Clogs in Morocco | Cash on Delivery',
    },
    metaDescription: {
      ar: 'اكتشف تشكيلة صابو MIPS STORE بالجلد الطبيعي والفلين وخياطة 360°. توصيل لجميع مدن المغرب والدفع عند الاستلام بالدرهم المغربي.',
      fr: 'Découvrez les sabots MIPS STORE en suède véritable et liège anatomique. 5 coloris signature, livraison au Maroc et paiement à la livraison en MAD.',
      en: 'Shop MIPS STORE genuine suede & cork clogs with full perimeter stitching. Five signature shades with Cash on Delivery across Morocco.',
    },
    keywords: 'MIPS STORE, sabot maroc, sabot suede, clogs morocco, صابو طبي, صابو جلد',
    ogImage: '/assets/editorial/hero-duo-architectural.jpg',
  };
}

export function createDefaultGeneral(): GeneralStoreSettings {
  return {
    storeName: 'MIPS STORE',
    currency: 'MAD',
    codEnabled: true,
    guestCheckoutEnabled: true,
    reviewsAutoApprove: true,
    floatingWhatsappEnabled: true,
  };
}

export function createDefaultDesign(): StoreDesignConfig {
  return {
    logo: {
      emblemUrl: '/assets/logo-emblem-transparent.png',
      fullLightUrl: '/assets/logo-full-transparent.png',
      fullDarkUrl: '/assets/logo-full-dark-transparent.png',
      headerHeightPx: 40,
      showWordmarkInHeader: true,
      tagline: 'Step Into Your Style',
    },
    theme: {
      presetId: 'sand-editorial',
      canvasBg: '#FAF8F1',
      surfaceBg: '#F3EFE2',
      inkColor: '#141413',
      darkBg: '#141413',
      borderColor: '#E6DFCE',
      accentColor: '#D9C7A8',
      buttonRadius: 'pill',
    },
    sections: ALL_HOME_SECTION_IDS.map((id) => ({ id, enabled: true })),
    copy: {},
  };
}

export function createInitialStoreState(): StoreState {
  return {
    product: {
      id: 'mips-sabo-classic',
      slug: 'mips-suede-cork-clog',
      title: {
        ar: 'صابو MIPS بالجلد الطبيعي والفلين',
        fr: 'Sabot MIPS en Suède & Liège',
        en: 'MIPS Genuine Suede & Cork Clog',
      },
      subtitle: {
        ar: 'مخيط من الجناب بالكامل · راحة طبية يومية',
        fr: 'Cousu tout autour · Confort ergonomique au quotidien',
        en: '360° Perimeter Stitched · Everyday Cork Comfort',
      },
      description: {
        ar: 'صابو MIPS STORE مصنوع من جلد السويد الطبيعي الناعم مع نعل فلين طبيعي يأخذ شكل القدم وإبزيم معدني قابل للتعديل. مخيط بدقة على كامل المحيط لضمان متانة عالية في الاستعمال اليومي.',
        fr: 'Le sabot MIPS STORE associe un cuir suède souple, une semelle anatomique en liège naturel et une boucle métallique réglable. Sa couture intégrale autour de la semelle garantit une tenue durable jour après jour.',
        en: 'The MIPS STORE clog pairs supple genuine suede with an ergonomic natural cork footbed and brushed metal buckle. Finished with full 360-degree perimeter stitching for dependable daily durability.',
      },
      priceMad: 220,
      compareAtMad: 280,
      maxOrderQty: 5,
      sizes: ['40', '41', '42', '43', '44'],
      sizeGuide: [
        { eu: '40', cm: '25.5' },
        { eu: '41', cm: '26.2' },
        { eu: '42', cm: '26.8' },
        { eu: '43', cm: '27.5' },
        { eu: '44', cm: '28.2' },
      ],
      colors: [
        {
          key: 'beige',
          hex: '#CBB89D',
          name: { ar: 'بيج', fr: 'Beige', en: 'Beige' },
          category: 'neutral',
          collectionTag: 'featured',
          enabled: true,
          images: [
            {
              url: '/assets/real-studio/beige-sides.jpg',
              label: {
                ar: 'واجهة الزوج (يمين ويسار)',
                fr: 'Vue paire (Gauche & Droite)',
                en: 'Pair view (Left & Right sides)',
              },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png',
              label: { ar: 'الجانب الأيمن — الزر النحاسي', fr: 'Côté droit — Bouton laiton', en: 'Right side — Brass stud' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/detail-buckle_d6b3badc.webp',
              label: { ar: 'تفاصيل الإبزيم والجلد', fr: 'Détail boucle & suède', en: 'Buckle & suede macro' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png',
              label: { ar: 'الجانب الأيسر (معكوس)', fr: 'Profil gauche (miroir)', en: 'Left facing profile (mirrored)' },
              cropPreset: 'mirror',
            },
            {
              url: '/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg',
              label: { ar: 'صورة حقيقية باليد', fr: 'Photo réelle en main', en: 'Authentic in-hand photo' },
              cropPreset: 'full',
            },
          ],
          stockBySize: { '40': 8, '41': 12, '42': 9, '43': 7, '44': 5 },
        },
        {
          key: 'black',
          hex: '#161616',
          name: { ar: 'كحل', fr: 'Noir', en: 'Black' },
          category: 'classic',
          collectionTag: 'new-arrival',
          enabled: true,
          images: [
            {
              url: '/assets/real-studio/black-sides.jpg',
              label: {
                ar: 'واجهة الزوج (يمين ويسار)',
                fr: 'Vue paire (Gauche & Droite)',
                en: 'Pair view (Left & Right sides)',
              },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png',
              label: { ar: 'الجانب الأيمن — الزر النحاسي', fr: 'Côté droit — Stud & couture', en: 'Right side — Brass stud' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.png',
              label: { ar: 'الجانب الأيسر — الإبزيم', fr: 'Côté gauche — Boucle métal', en: 'Left side — Metal buckle' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png',
              label: { ar: 'الجانب الأيسر (معكوس)', fr: 'Profil gauche (miroir)', en: 'Left facing profile (mirrored)' },
              cropPreset: 'mirror',
            },
            {
              url: '/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.png',
              label: { ar: 'صورة حقيقية باليد', fr: 'Photo réelle en main', en: 'Authentic in-hand photo' },
              cropPreset: 'full',
            },
          ],
          stockBySize: { '40': 7, '41': 10, '42': 9, '43': 6, '44': 4 },
        },
        {
          key: 'brown',
          hex: '#7A4928',
          name: { ar: 'بني', fr: 'Marron', en: 'Brown' },
          category: 'earth',
          collectionTag: 'signature',
          enabled: true,
          images: [
            {
              url: '/assets/real-studio/brown-sides.jpg',
              label: {
                ar: 'واجهة الزوج (يمين ويسار)',
                fr: 'Vue paire (Gauche & Droite)',
                en: 'Pair view (Left & Right sides)',
              },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png',
              label: { ar: 'الجانب الأيمن — الستوديو', fr: 'Côté droit — Vue studio', en: 'Right side — Studio view' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.png',
              label: { ar: 'الجانب الأيسر — الإبزيم', fr: 'Côté gauche — Boucle', en: 'Left side — Buckle detail' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png',
              label: { ar: 'الجانب الأيسر (معكوس)', fr: 'Profil gauche (miroir)', en: 'Left facing profile (mirrored)' },
              cropPreset: 'mirror',
            },
            {
              url: '/assets/aistudio/WhatsApp_Image_2026-12-06_at_15.29.58_c681a336.jpeg',
              label: { ar: 'صورة حقيقية باليد', fr: 'Photo réelle en main', en: 'Authentic in-hand photo' },
              cropPreset: 'full',
            },
          ],
          stockBySize: { '40': 5, '41': 8, '42': 7, '43': 4, '44': 0 },
        },
        {
          key: 'grey',
          hex: '#8C8B87',
          name: { ar: 'رمادي', fr: 'Gris', en: 'Grey' },
          category: 'neutral',
          collectionTag: 'signature',
          enabled: true,
          images: [
            {
              url: '/assets/real-studio/grey-sides.jpg',
              label: {
                ar: 'واجهة الزوج (يمين ويسار)',
                fr: 'Vue paire (Gauche & Droite)',
                en: 'Pair view (Left & Right sides)',
              },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png',
              label: { ar: 'الجانب الأيمن — الستوديو', fr: 'Côté droit — Vue studio', en: 'Right side — Studio view' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.png',
              label: { ar: 'الجانب الأيسر — الإبزيم', fr: 'Côté gauche — Boucle', en: 'Left side — Buckle detail' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png',
              label: { ar: 'الجانب الأيسر (معكوس)', fr: 'Profil gauche (miroir)', en: 'Left facing profile (mirrored)' },
              cropPreset: 'mirror',
            },
            {
              url: '/assets/aistudio/u_603a9db3.jpeg',
              label: { ar: 'صورة حقيقية باليد', fr: 'Photo réelle en main', en: 'Authentic in-hand photo' },
              cropPreset: 'full',
            },
          ],
          stockBySize: { '40': 0, '41': 6, '42': 8, '43': 5, '44': 3 },
        },
        {
          key: 'olive',
          hex: '#596139',
          name: { ar: 'زيتوني', fr: 'Olive', en: 'Olive' },
          category: 'earth',
          collectionTag: 'new-arrival',
          enabled: true,
          images: [
            {
              url: '/assets/real-studio/olive-sides.jpg',
              label: {
                ar: 'واجهة الزوج (يمين ويسار)',
                fr: 'Vue paire (Gauche & Droite)',
                en: 'Pair view (Left & Right sides)',
              },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png',
              label: { ar: 'الجانب الأيمن — الستوديو', fr: 'Côté droit — Vue studio', en: 'Right side — Studio view' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.png',
              label: { ar: 'الجانب الأيسر — الإبزيم', fr: 'Côté gauche — Boucle laiton', en: 'Left side — Brass buckle' },
              cropPreset: 'full',
            },
            {
              url: '/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png',
              label: { ar: 'الجانب الأيسر (معكوس)', fr: 'Profil gauche (miroir)', en: 'Left facing profile (mirrored)' },
              cropPreset: 'mirror',
            },
            {
              url: '/assets/aistudio/2_b5233ee3.jpeg',
              label: { ar: 'صورة حقيقية باليد', fr: 'Photo réelle en main', en: 'Authentic in-hand photo' },
              cropPreset: 'full',
            },
          ],
          stockBySize: { '40': 3, '41': 7, '42': 5, '43': 0, '44': 4 },
        },
      ],
    },
    categories: createDefaultCategories(),
    slides: createDefaultSlides(),
    video: {
      enabled: true,
      title: {
        ar: 'شاهد الصابو الحقيقي وتفاصيل الخياطة في الفيديو',
        fr: 'Découvrez nos vrais sabots filmés sous tous les angles',
        en: 'Watch Our Real Clogs & 360° Stitching Up Close',
      },
      subtitle: {
        ar: 'مقاطع حقيقية باليد تظهر مرونة جلد السويد، الإبزيم المعدني، نعل الفلين، والخياطة المتينة للألوان الخمسة.',
        fr: 'Vidéos réelles en main montrant la souplesse du suède, la boucle, la semelle en liège et la couture des 5 coloris.',
        en: 'Real handheld inspection clips highlighting genuine suede grain, brass hardware, natural cork, and 360-degree stitching.',
      },
      videoUrl: '/assets/aistudio/WhatsApp_Video_2026-12-06_at_16.25.00_52228903.mp4',
      posterUrl: '/assets/real-studio/beige-sides.jpg',
    },
    mediaLibrary: createDefaultMediaLibrary(),
    delivery: {
      defaultFeeMad: 0,
      freeThresholdMad: 0,
      cities: createMoroccanCityRules(0),
    },
    contact: createDefaultContact(),
    coupons: createDefaultCoupons(),
    reviews: createDefaultReviews(),
    policies: createDefaultPolicies(),
    seo: createDefaultSeo(),
    general: createDefaultGeneral(),
    design: createDefaultDesign(),
    orders: [],
    customers: [],
    staff: [],
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

export function createBackupSnapshot(reason = 'manual'): string {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    return '';
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `backup-${reason}-${stamp}.json`;
  const target = path.join(BACKUP_DIR, filename);
  fs.copyFileSync(STORE_FILE, target);
  return filename;
}

export function listBackupSnapshots(): Array<{ filename: string; createdAt: string; bytes: number }> {
  ensureDataDir();
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((filename) => {
      const stat = fs.statSync(path.join(BACKUP_DIR, filename));
      return {
        filename,
        createdAt: stat.mtime.toISOString(),
        bytes: stat.size,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function restoreBackupSnapshot(rawFilename: string): StoreState | null {
  ensureDataDir();
  const safeBase = path.basename(rawFilename);
  if (!safeBase.endsWith('.json')) return null;
  const resolved = path.resolve(BACKUP_DIR, safeBase);
  if (!resolved.startsWith(BACKUP_DIR + path.sep) || !fs.existsSync(resolved)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(resolved, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const { state } = migrateLegacyStore(parsed);
    createBackupSnapshot('pre-restore');
    writeStoreState(state);
    return state;
  } catch {
    return null;
  }
}

function migrateLegacyStore(rawState: Partial<StoreState>): { state: StoreState; migrated: boolean } {
  const defaults = createInitialStoreState();
  let migrated = false;

  const isLegacyImg = (url?: string): boolean =>
    Boolean(url && url.startsWith('/src/assets/images/'));

  const product = rawState.product ? { ...defaults.product, ...rawState.product } : defaults.product;
  if (!product.sizeGuide || product.sizeGuide.length === 0) {
    product.sizeGuide = defaults.product.sizeGuide;
    migrated = true;
  }
  product.colors = (product.colors || defaults.product.colors).map((c, idx) => {
    const def =
      defaults.product.colors.find((d) => d.key === c.key) ||
      defaults.product.colors[idx] ||
      defaults.product.colors[0];
    const hasCustomUpload = Boolean(c.images?.some((img) => img.url.startsWith('/uploads/')));
    const hasWrongBeigeHandPhoto =
      c.key === 'beige' &&
      Boolean(c.images?.some((img) => img.url === '/assets/aistudio/h_29e63c1b.jpeg'));
    const needsRealStudioUpgrade =
      !hasCustomUpload &&
      (!c.images?.length ||
        c.images.some((img) => isLegacyImg(img.url)) ||
        !c.images.some((img) => img.url.startsWith('/assets/real-studio/')) ||
        hasWrongBeigeHandPhoto);
    if (needsRealStudioUpgrade) {
      migrated = true;
    }
    return {
      ...def,
      ...c,
      images: needsRealStudioUpgrade ? def.images : c.images,
      collectionTag: c.collectionTag || def.collectionTag,
    };
  });

  if (!rawState.categories || !rawState.policies || !rawState.seo || !rawState.coupons) {
    migrated = true;
  }

  const hasUntouchedSquareSlides = Boolean(
    rawState.slides?.length &&
      rawState.slides.every(
        (s) => s.id.startsWith('slide-lifestyle') && s.image.startsWith('/assets/aistudio/'),
      ),
  );
  const hasLegacySlides =
    !rawState.slides?.length ||
    !rawState.slides.some((s) => s.id.startsWith('slide-lifestyle')) ||
    rawState.slides.some((s) => isLegacyImg(s.image)) ||
    hasUntouchedSquareSlides;
  if (hasLegacySlides) migrated = true;

  const hasLegacyDelivery =
    !rawState.delivery ||
    rawState.delivery.cities.some((c) => c.estimatedDays === '24h' || c.estimatedDays === '24-48h');
  if (hasLegacyDelivery) migrated = true;

  const needsMoroccoCityExpansion =
    !hasLegacyDelivery &&
    Boolean(rawState.delivery) &&
    (!rawState.delivery!.cities?.length ||
      (!rawState.delivery!.cities.some((c) => c.id === 'dakhla') &&
        rawState.delivery!.cities.length < 20));

  let mergedDelivery = hasLegacyDelivery ? defaults.delivery : rawState.delivery!;
  if (needsMoroccoCityExpansion) {
    const expansion = mergeMoroccanCities(mergedDelivery.cities, mergedDelivery.defaultFeeMad);
    if (expansion.changed) {
      mergedDelivery = {
        ...mergedDelivery,
        cities: expansion.cities,
      };
      migrated = true;
    }
  }

  const rawContact = rawState.contact as Partial<ContactInfo> | undefined;
  const hasPlaceholderContact =
    !rawContact ||
    rawContact.whatsapp === '+212600000000' ||
    rawContact.email === 'contact@mipsstore.ma';
  if (hasPlaceholderContact) migrated = true;

  const mergedContact: ContactInfo = hasPlaceholderContact
    ? defaults.contact
    : {
        ...defaults.contact,
        ...rawContact,
        announcements: rawContact?.announcements?.length
          ? rawContact.announcements
          : defaults.contact.announcements,
      };

  const rawDesign = rawState.design;
  if (!rawDesign) migrated = true;
  const rawCopy = { ...(rawDesign?.copy || {}) };
  if (isLegacyImg(rawCopy.midBannerImage)) {
    delete rawCopy.midBannerImage;
    migrated = true;
  }
  const mergedDesign: StoreDesignConfig = {
    logo: {
      ...defaults.design.logo,
      ...(rawDesign?.logo || {}),
    },
    theme: {
      ...defaults.design.theme,
      ...(rawDesign?.theme || {}),
    },
    sections: normalizeHomeSections(rawDesign?.sections),
    copy: rawCopy,
  };

  const rawVideo = rawState.video;
  const hasLegacyVideo =
    !rawVideo ||
    !rawVideo.posterUrl ||
    isLegacyImg(rawVideo.posterUrl) ||
    !rawVideo.videoUrl;
  if (hasLegacyVideo) migrated = true;
  const mergedVideo = rawVideo
    ? {
        ...defaults.video,
        ...rawVideo,
        videoUrl: rawVideo.videoUrl || defaults.video.videoUrl,
        posterUrl:
          !rawVideo.posterUrl ||
          isLegacyImg(rawVideo.posterUrl) ||
          rawVideo.posterUrl === '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png'
            ? defaults.video.posterUrl
            : rawVideo.posterUrl,
      }
    : defaults.video;

  const hasLegacyMedia =
    !rawState.mediaLibrary?.length ||
    rawState.mediaLibrary.some((m) => isLegacyImg(m.url));
  const missingEditorialOrRealMedia = defaults.mediaLibrary.filter(
    (def) =>
      (def.url.startsWith('/assets/editorial/') ||
        def.url.startsWith('/assets/real-studio/') ||
        def.url === '/assets/aistudio/WhatsApp_Image_45-12-06_at_15.29.59_4cf3770e.jpeg') &&
      !(rawState.mediaLibrary || []).some((m) => m.url === def.url),
  );
  if (hasLegacyMedia || missingEditorialOrRealMedia.length > 0) migrated = true;
  const customUploads = (rawState.mediaLibrary || []).filter(
    (m) => m.url && !isLegacyImg(m.url) && m.url.startsWith('/uploads/'),
  );
  const mergedMediaLibrary = hasLegacyMedia
    ? [...customUploads, ...defaults.mediaLibrary]
    : missingEditorialOrRealMedia.length > 0
      ? [
          ...customUploads,
          ...defaults.mediaLibrary,
          ...(rawState.mediaLibrary || []).filter(
            (m) =>
              m.url &&
              !m.url.startsWith('/uploads/') &&
              !defaults.mediaLibrary.some((d) => d.url === m.url),
          ),
        ]
      : rawState.mediaLibrary!;

  const rawSeo = rawState.seo;
  const hasLegacyOg =
    !rawSeo ||
    !rawSeo.ogImage ||
    isLegacyImg(rawSeo.ogImage) ||
    rawSeo.ogImage === '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png';
  if (hasLegacyOg) migrated = true;
  const mergedSeo = rawSeo
    ? {
        ...rawSeo,
        ogImage: hasLegacyOg ? defaults.seo.ogImage : rawSeo.ogImage,
      }
    : defaults.seo;

  const legalStubSlugs = new Set(['privacy', 'terms', 'shipping', 'returns', 'payment', 'cookies']);
  const mergedPolicies: PolicyPage[] = !rawState.policies?.length
    ? defaults.policies
    : rawState.policies.map((p) => {
        const isOldStub =
          legalStubSlugs.has(p.slug) &&
          (p.title?.ar?.includes('(مسودة)') ||
            p.content?.ar?.includes('مسودة قابلة للتعديل') ||
            p.content?.fr?.includes('Brouillon modifiable'));
        if (isOldStub) {
          migrated = true;
          return defaults.policies.find((d) => d.slug === p.slug) || p;
        }
        return p;
      });

  const state: StoreState = {
    product,
    categories: rawState.categories?.length ? rawState.categories : defaults.categories,
    slides: hasLegacySlides ? defaults.slides : rawState.slides!,
    video: mergedVideo,
    mediaLibrary: mergedMediaLibrary,
    delivery: mergedDelivery,
    contact: mergedContact,
    coupons: rawState.coupons || defaults.coupons,
    reviews: rawState.reviews || defaults.reviews,
    policies: mergedPolicies,
    seo: mergedSeo,
    general: rawState.general || defaults.general,
    design: mergedDesign,
    orders: (rawState.orders || []).map((o) => ({
      ...o,
      discountMad: typeof o.discountMad === 'number' ? o.discountMad : 0,
    })),
    customers: rawState.customers || [],
    staff: rawState.staff || [],
  };

  return { state, migrated };
}

export function readStoreState(): StoreState {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = createInitialStoreState();
    writeStoreState(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const { state, migrated } = migrateLegacyStore(parsed);
    if (migrated) {
      createBackupSnapshot('pre-upgrade');
      writeStoreState(state);
    }
    return state;
  } catch {
    createBackupSnapshot('recovery');
    const fallback = createInitialStoreState();
    writeStoreState(fallback);
    return fallback;
  }
}

export function writeStoreState(state: StoreState): void {
  ensureDataDir();
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function readAdminAuth(): AdminAuthRecord | null {
  ensureDataDir();
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    return JSON.parse(raw) as AdminAuthRecord;
  } catch {
    return null;
  }
}

export function writeAdminAuth(record: AdminAuthRecord): void {
  ensureDataDir();
  const tmpFile = `${ADMIN_AUTH_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);
}
