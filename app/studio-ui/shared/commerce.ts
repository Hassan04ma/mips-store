export type Locale = 'ar' | 'fr' | 'en';

export type ColorKey = 'black' | 'brown' | 'grey' | 'olive' | 'beige';

export interface LocalizedText {
  ar: string;
  fr: string;
  en: string;
}

export interface ProductAngleImage {
  url: string;
  /** 800x800 WebP for cards and thumbnails; url is the large zoom image. */
  thumb?: string;
  alt?: LocalizedText;
  label: LocalizedText;
  cropPreset?: 'full' | 'stitching' | 'buckle' | 'cork' | 'mirror';
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  enabled: boolean;
}

export interface ColorVariant {
  key: ColorKey;
  hex: string;
  name: LocalizedText;
  category: 'classic' | 'earth' | 'neutral';
  collectionTag: 'new-arrival' | 'featured' | 'signature';
  enabled: boolean;
  images: ProductAngleImage[];
  /** Product description saved in the admin for this colour (products.description). */
  description?: LocalizedText;
  stockBySize: Record<string, number>;
  variants?: Record<string, {sku:string;price:number;compareAt:number}>;
}

export interface SizeSpec {
  eu: string;
  cm: string;
}

export interface ProductConfig {
  id: string;
  slug: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  priceMad: number;
  compareAtMad: number;
  maxOrderQty: number;
  sizes: string[];
  sizeGuide: SizeSpec[];
  colors: ColorVariant[];
}

export interface HeroSlide {
  id: string;
  image: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  targetColor?: ColorKey;
  mobileImage?: string;
  mobilePosition?: string;
}

export interface VideoSettings {
  enabled: boolean;
  title: LocalizedText;
  subtitle: LocalizedText;
  videoUrl: string;
  posterUrl: string;
}

export interface CityDeliveryRule {
  id: string;
  city: LocalizedText;
  feeMad: number;
  freeDelivery: boolean;
  estimatedDays: string;
}

export interface DeliverySettings {
  defaultFeeMad: number;
  freeThresholdMad: number;
  cities: CityDeliveryRule[];
}

export interface ContactInfo {
  brandName: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  tiktok: string;
  address: LocalizedText;
  hours: LocalizedText;
  announcements: LocalizedText[];
}

export interface CouponRule {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderMad: number;
  active: boolean;
  expiresAt?: string;
}

export interface ReviewItem {
  id: string;
  colorKey: ColorKey;
  authorName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
  photoUrl?: string;
  reply?: string;
  /** Posted from a customer account after a delivered order. */
  verified?: boolean;
  city?: string;
  /** Sample shown on preview hosts only, clearly labelled. */
  demo?: boolean;
}

export type PolicySlug =
  | 'privacy'
  | 'terms'
  | 'shipping'
  | 'returns'
  | 'payment'
  | 'cookies'
  | 'about'
  | 'faq';

export interface PolicyPage {
  slug: PolicySlug;
  kind: 'legal' | 'info';
  title: LocalizedText;
  content: LocalizedText;
  requiresLegalReview: boolean;
  updatedAt: string;
}

export interface SeoSettings {
  metaTitle: LocalizedText;
  metaDescription: LocalizedText;
  keywords: string;
  ogImage: string;
}

export interface GeneralStoreSettings {
  storeName: string;
  currency: 'MAD';
  codEnabled: boolean;
  guestCheckoutEnabled: boolean;
  reviewsAutoApprove: boolean;
  floatingWhatsappEnabled: boolean;
}

export interface SavedAddress {
  id: string;
  label: string;
  cityId: string;
  address: string;
  phone: string;
}

export interface CustomerPublicProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  addresses: SavedAddress[];
  wishlist: ColorKey[];
  createdAt: string;
}

export interface CustomerRecord extends CustomerPublicProfile {
  passwordHash: string;
  passwordSalt: string;
}

export type StaffPermission =
  | 'analytics'
  | 'catalog'
  | 'orders'
  | 'shipping'
  | 'marketing'
  | 'policies'
  | 'seo'
  | 'staff'
  | 'settings';

export type StaffRole = 'owner' | 'manager' | 'support';

export interface StaffPublicRecord {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  permissions: StaffPermission[];
  active: boolean;
  createdAt: string;
}

export interface StaffRecord extends StaffPublicRecord {
  passcodeHash: string;
  passcodeSalt: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface CartItemInput {
  colorKey: ColorKey;
  size: string;
  quantity: number;
}

export interface OrderItem {
  colorKey: ColorKey;
  colorName: LocalizedText;
  size: string;
  quantity: number;
  unitPriceMad: number;
  lineTotalMad: number;
  image: string;
}

export interface OrderCustomer {
  customerId?: string;
  fullName: string;
  phone: string;
  email?: string;
  cityId: string;
  cityName: LocalizedText;
  address: string;
  note?: string;
}

export interface OrderRecord {
  orderNumber: string;
  trackingToken: string;
  clientOrderKey: string;
  status: OrderStatus;
  paymentMethod: 'COD';
  currency: 'MAD';
  items: OrderItem[];
  subtotalMad: number;
  discountMad: number;
  couponCode?: string;
  shippingFeeMad: number;
  isFreeShipping: boolean;
  totalMad: number;
  customer: OrderCustomer;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  label: string;
  url: string;
}

export type HomeSectionId =
  | 'hero'
  | 'trustStrip'
  | 'quickConfigure'
  | 'midBanner'
  | 'detailsSplit'
  | 'anglesGallery'
  | 'catalog'
  | 'video'
  | 'stepsGuide'
  | 'faq'
  | 'reviews';

export const ALL_HOME_SECTION_IDS: HomeSectionId[] = [
  'hero',
  'trustStrip',
  'quickConfigure',
  'midBanner',
  'detailsSplit',
  'anglesGallery',
  'catalog',
  'video',
  'stepsGuide',
  'faq',
  'reviews',
];

export interface HomeSectionConfigItem {
  id: HomeSectionId;
  enabled: boolean;
}

export type ButtonRadiusMode = 'pill' | 'rounded' | 'square';

export interface StoreThemeConfig {
  presetId: string;
  canvasBg: string;
  surfaceBg: string;
  inkColor: string;
  darkBg: string;
  borderColor: string;
  accentColor: string;
  buttonRadius: ButtonRadiusMode;
}

export interface BrandLogoConfig {
  emblemUrl: string;
  fullLightUrl: string;
  fullDarkUrl: string;
  headerHeightPx: number;
  showWordmarkInHeader: boolean;
  tagline: string;
}

export interface FaqItemConfig {
  id: string;
  q: LocalizedText;
  a: LocalizedText;
}

export interface EditorialOverrides {
  quickHeading?: LocalizedText;
  quickDesc?: LocalizedText;
  midBannerImage?: string;
  midBannerTitle?: LocalizedText;
  detailsTitle?: LocalizedText;
  detailsDesc?: LocalizedText;
  faqItems?: FaqItemConfig[];
}

export interface StoreDesignConfig {
  logo: BrandLogoConfig;
  theme: StoreThemeConfig;
  sections: HomeSectionConfigItem[];
  copy: EditorialOverrides;
}

export interface StoreState {
  product: ProductConfig;
  categories: CategoryItem[];
  slides: HeroSlide[];
  video: VideoSettings;
  mediaLibrary: MediaAsset[];
  delivery: DeliverySettings;
  contact: ContactInfo;
  coupons: CouponRule[];
  reviews: ReviewItem[];
  policies: PolicyPage[];
  seo: SeoSettings;
  general: GeneralStoreSettings;
  design: StoreDesignConfig;
  orders: OrderRecord[];
  customers: CustomerRecord[];
  staff: StaffRecord[];
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.fr || text.en || text.ar;
}

export function getColorVariant(
  product: ProductConfig,
  colorKey: ColorKey,
): ColorVariant | undefined {
  return product.colors.find((c) => c.key === colorKey);
}

export function getVariantStock(
  product: ProductConfig,
  colorKey: ColorKey,
  size: string,
): number {
  const variant = getColorVariant(product, colorKey);
  if (!variant || !variant.enabled) return 0;
  const raw = variant.stockBySize[size];
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
}

export function getColorTotalStock(variant: ColorVariant): number {
  if (!variant.enabled) return 0;
  return Object.values(variant.stockBySize).reduce((sum, count) => {
    return sum + (typeof count === 'number' && count > 0 ? Math.floor(count) : 0);
  }, 0);
}

export function getEffectiveMaxQuantity(
  product: ProductConfig,
  colorKey: ColorKey,
  size: string,
): number {
  const stock = getVariantStock(product, colorKey, size);
  const adminCap = Math.max(1, Math.floor(product.maxOrderQty || 1));
  return Math.max(0, Math.min(stock, adminCap));
}

export function clampQuantity(requested: number, maxAllowed: number): number {
  if (maxAllowed <= 0) return 0;
  const clean = Number.isFinite(requested) ? Math.floor(requested) : 1;
  return Math.min(Math.max(1, clean), maxAllowed);
}

export function applyCouponDiscount(
  subtotalMad: number,
  rawCode: string | undefined,
  coupons: CouponRule[],
  nowIso?: string,
): {
  valid: boolean;
  discountMad: number;
  appliedCode?: string;
  reason?: 'EMPTY' | 'NOT_FOUND' | 'INACTIVE' | 'EXPIRED' | 'MIN_ORDER';
} {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, discountMad: 0, reason: 'EMPTY' };

  const coupon = coupons.find((c) => c.code.trim().toUpperCase() === code);
  if (!coupon) return { valid: false, discountMad: 0, reason: 'NOT_FOUND' };
  if (!coupon.active) return { valid: false, discountMad: 0, reason: 'INACTIVE' };

  if (coupon.expiresAt) {
    const now = nowIso ? new Date(nowIso).getTime() : Date.now();
    const exp = new Date(coupon.expiresAt).getTime();
    if (Number.isFinite(exp) && exp < now) {
      return { valid: false, discountMad: 0, reason: 'EXPIRED' };
    }
  }

  const cleanSubtotal = Math.max(0, subtotalMad);
  if (cleanSubtotal < Math.max(0, coupon.minOrderMad)) {
    return { valid: false, discountMad: 0, reason: 'MIN_ORDER' };
  }

  let discount = 0;
  if (coupon.type === 'percent') {
    const pct = Math.min(90, Math.max(0, coupon.value));
    discount = Math.round((cleanSubtotal * pct) / 100);
  } else {
    discount = Math.min(cleanSubtotal, Math.max(0, Math.round(coupon.value)));
  }

  return {
    valid: true,
    discountMad: Math.max(0, Math.min(cleanSubtotal, discount)),
    appliedCode: coupon.code.trim().toUpperCase(),
  };
}

export function computeDeliveryFee(
  subtotalAfterDiscountMad: number,
  cityId: string,
  settings: DeliverySettings,
): { feeMad: number; isFree: boolean; reason: 'city' | 'threshold' | 'standard' } {
  const cleanSubtotal = Math.max(0, subtotalAfterDiscountMad);
  const cityRule = settings.cities.find((c) => c.id === cityId);

  if (cityRule && cityRule.freeDelivery) {
    return { feeMad: 0, isFree: true, reason: 'city' };
  }

  if (settings.freeThresholdMad > 0 && cleanSubtotal >= settings.freeThresholdMad) {
    return { feeMad: 0, isFree: true, reason: 'threshold' };
  }

  const fee = cityRule ? Math.max(0, cityRule.feeMad) : Math.max(0, settings.defaultFeeMad);
  return {
    feeMad: fee,
    isFree: fee === 0,
    reason: fee === 0 ? 'city' : 'standard',
  };
}

export function computeOrderTotals(
  items: CartItemInput[],
  product: ProductConfig,
  cityId: string,
  settings: DeliverySettings,
  couponCode?: string,
  coupons: CouponRule[] = [],
): {
  subtotalMad: number;
  discountMad: number;
  appliedCoupon?: string;
  shippingFeeMad: number;
  isFreeShipping: boolean;
  shippingReason: 'city' | 'threshold' | 'standard';
  totalMad: number;
  totalQty: number;
} {
  const unitPrice = Math.max(1, Math.round(product.priceMad));
  const totalQty = items.reduce((sum, item) => sum + Math.max(0, Math.floor(item.quantity)), 0);
  const subtotalMad = totalQty * unitPrice;
  const couponRes = applyCouponDiscount(subtotalMad, couponCode, coupons);
  const discountedSubtotal = Math.max(0, subtotalMad - couponRes.discountMad);
  const shipping = computeDeliveryFee(discountedSubtotal, cityId, settings);
  return {
    subtotalMad,
    discountMad: couponRes.discountMad,
    appliedCoupon: couponRes.appliedCode,
    shippingFeeMad: shipping.feeMad,
    isFreeShipping: shipping.isFree,
    shippingReason: shipping.reason,
    totalMad: discountedSubtotal + shipping.feeMad,
    totalQty,
  };
}

export function normalizeMoroccanPhone(raw: string): string {
  return raw.replace(/[\s\-().]/g, '');
}

export function validateMoroccanPhone(raw: string): boolean {
  const normalized = normalizeMoroccanPhone(raw);
  return /^(?:\+212|00212|0)[5-7]\d{8}$/.test(normalized);
}

export function validateEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export type StockDecrementResult =
  | { ok: true; nextProduct: ProductConfig }
  | {
      ok: false;
      errorCode: 'EMPTY_ITEMS' | 'INVALID_VARIANT' | 'EXCEEDS_MAX_QTY' | 'OUT_OF_STOCK';
      colorKey?: ColorKey;
      size?: string;
      available?: number;
      maxAllowed?: number;
    };

export function applyStockDecrement(
  product: ProductConfig,
  items: CartItemInput[],
): StockDecrementResult {
  if (!items.length) {
    return { ok: false, errorCode: 'EMPTY_ITEMS' };
  }

  const requestedTotals = new Map<string, { colorKey: ColorKey; size: string; quantity: number }>();
  let grandTotalQty = 0;

  for (const item of items) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return { ok: false, errorCode: 'INVALID_VARIANT', colorKey: item.colorKey, size: item.size };
    }
    const variant = getColorVariant(product, item.colorKey);
    if (!variant || !variant.enabled || !product.sizes.includes(item.size)) {
      return { ok: false, errorCode: 'INVALID_VARIANT', colorKey: item.colorKey, size: item.size };
    }
    const key = `${item.colorKey}::${item.size}`;
    const prev = requestedTotals.get(key);
    requestedTotals.set(key, {
      colorKey: item.colorKey,
      size: item.size,
      quantity: (prev?.quantity || 0) + item.quantity,
    });
    grandTotalQty += item.quantity;
  }

  const maxOrderQty = Math.max(1, Math.floor(product.maxOrderQty));
  for (const entry of requestedTotals.values()) {
    if (entry.quantity > maxOrderQty) {
      return {
        ok: false,
        errorCode: 'EXCEEDS_MAX_QTY',
        colorKey: entry.colorKey,
        size: entry.size,
        maxAllowed: maxOrderQty,
      };
    }
    const available = getVariantStock(product, entry.colorKey, entry.size);
    if (entry.quantity > available) {
      return {
        ok: false,
        errorCode: 'OUT_OF_STOCK',
        colorKey: entry.colorKey,
        size: entry.size,
        available,
      };
    }
  }

  if (grandTotalQty <= 0) {
    return { ok: false, errorCode: 'EMPTY_ITEMS' };
  }

  const nextColors: ColorVariant[] = product.colors.map((color) => {
    const nextStock = { ...color.stockBySize };
    for (const entry of requestedTotals.values()) {
      if (entry.colorKey === color.key) {
        nextStock[entry.size] = Math.max(0, (nextStock[entry.size] || 0) - entry.quantity);
      }
    }
    return {
      ...color,
      stockBySize: nextStock,
    };
  });

  return {
    ok: true,
    nextProduct: {
      ...product,
      colors: nextColors,
    },
  };
}

export interface AnalyticsSummary {
  totalOrders: number;
  activeOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  grossRevenueMad: number;
  averageOrderValueMad: number;
  unitsSold: number;
  topColors: Array<{ colorKey: ColorKey; units: number; revenueMad: number }>;
  totalStockUnits: number;
}

export function computeAnalyticsSummary(
  orders: OrderRecord[],
  product: ProductConfig,
): AnalyticsSummary {
  let pendingOrders = 0;
  let confirmedOrders = 0;
  let shippedOrders = 0;
  let deliveredOrders = 0;
  let cancelledOrders = 0;
  let grossRevenueMad = 0;
  let unitsSold = 0;

  const colorMap = new Map<ColorKey, { units: number; revenueMad: number }>();

  for (const order of orders) {
    if (order.status === 'pending') pendingOrders += 1;
    else if (order.status === 'confirmed') confirmedOrders += 1;
    else if (order.status === 'shipped') shippedOrders += 1;
    else if (order.status === 'delivered') deliveredOrders += 1;
    else if (order.status === 'cancelled') cancelledOrders += 1;

    if (order.status !== 'cancelled') {
      grossRevenueMad += order.totalMad;
      for (const item of order.items) {
        unitsSold += item.quantity;
        const prev = colorMap.get(item.colorKey) || { units: 0, revenueMad: 0 };
        colorMap.set(item.colorKey, {
          units: prev.units + item.quantity,
          revenueMad: prev.revenueMad + item.lineTotalMad,
        });
      }
    }
  }

  const activeOrders = orders.length - cancelledOrders;
  const averageOrderValueMad = activeOrders > 0 ? Math.round(grossRevenueMad / activeOrders) : 0;

  const topColors = Array.from(colorMap.entries())
    .map(([colorKey, stats]) => ({ colorKey, ...stats }))
    .sort((a, b) => b.units - a.units);

  const totalStockUnits = product.colors.reduce((sum, c) => sum + getColorTotalStock(c), 0);

  return {
    totalOrders: orders.length,
    activeOrders,
    pendingOrders,
    confirmedOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    grossRevenueMad,
    averageOrderValueMad,
    unitsSold,
    topColors,
    totalStockUnits,
  };
}

export function normalizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function normalizeHomeSections(
  incoming?: HomeSectionConfigItem[] | null,
): HomeSectionConfigItem[] {
  const seen = new Set<HomeSectionId>();
  const result: HomeSectionConfigItem[] = [];
  if (Array.isArray(incoming)) {
    for (const item of incoming) {
      if (item && ALL_HOME_SECTION_IDS.includes(item.id) && !seen.has(item.id)) {
        seen.add(item.id);
        result.push({ id: item.id, enabled: Boolean(item.enabled) });
      }
    }
  }
  for (const id of ALL_HOME_SECTION_IDS) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push({ id, enabled: true });
    }
  }
  return result;
}

export interface MoroccoCityDefinition {
  id: string;
  city: LocalizedText;
}

export const MOROCCO_CITIES: MoroccoCityDefinition[] = [
  // Casablanca-Settat
  { id: 'casablanca', city: { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' } },
  { id: 'mohammedia', city: { ar: 'المحمدية', fr: 'Mohammédia', en: 'Mohammedia' } },
  { id: 'el-jadida', city: { ar: 'الجديدة', fr: 'El Jadida', en: 'El Jadida' } },
  { id: 'settat', city: { ar: 'سطات', fr: 'Settat', en: 'Settat' } },
  { id: 'berrechid', city: { ar: 'برشيد', fr: 'Berrechid', en: 'Berrechid' } },
  { id: 'benslimane', city: { ar: 'بنسليمان', fr: 'Benslimane', en: 'Benslimane' } },
  { id: 'bouznika', city: { ar: 'بوزنيقة', fr: 'Bouznika', en: 'Bouznika' } },
  { id: 'azemmour', city: { ar: 'أزمور', fr: 'Azemmour', en: 'Azemmour' } },
  { id: 'sidi-bennour', city: { ar: 'سيدي بنور', fr: 'Sidi Bennour', en: 'Sidi Bennour' } },
  { id: 'bouskoura', city: { ar: 'بوسكورة', fr: 'Bouskoura', en: 'Bouskoura' } },
  { id: 'dar-bouazza', city: { ar: 'دار بوعزة', fr: 'Dar Bouazza', en: 'Dar Bouazza' } },
  { id: 'had-soualem', city: { ar: 'حد السوالم', fr: 'Had Soualem', en: 'Had Soualem' } },
  { id: 'zemamra', city: { ar: 'الزمامرة', fr: 'Zemamra', en: 'Zemamra' } },
  { id: 'ben-ahmed', city: { ar: 'بن أحمد', fr: 'Ben Ahmed', en: 'Ben Ahmed' } },

  // Rabat-Salé-Kénitra
  { id: 'rabat', city: { ar: 'الرباط', fr: 'Rabat', en: 'Rabat' } },
  { id: 'sale', city: { ar: 'سلا', fr: 'Salé', en: 'Sale' } },
  { id: 'temara', city: { ar: 'تمارة', fr: 'Témara', en: 'Temara' } },
  { id: 'skhirat', city: { ar: 'الصخيرات', fr: 'Skhirat', en: 'Skhirat' } },
  { id: 'kenitra', city: { ar: 'القنيطرة', fr: 'Kénitra', en: 'Kenitra' } },
  { id: 'khemisset', city: { ar: 'الخميسات', fr: 'Khémisset', en: 'Khemisset' } },
  { id: 'tiflet', city: { ar: 'تيفلت', fr: 'Tiflet', en: 'Tiflet' } },
  { id: 'sidi-kacem', city: { ar: 'سيدي قاسم', fr: 'Sidi Kacem', en: 'Sidi Kacem' } },
  { id: 'sidi-slimane', city: { ar: 'سيدي سليمان', fr: 'Sidi Slimane', en: 'Sidi Slimane' } },
  { id: 'rommani', city: { ar: 'الرماني', fr: 'Rommani', en: 'Rommani' } },
  { id: 'souk-el-arbaa', city: { ar: 'سوق الأربعاء الغرب', fr: 'Souk El Arbaa', en: 'Souk El Arbaa' } },
  { id: 'mehdia', city: { ar: 'المهدية', fr: 'Mehdia', en: 'Mehdia' } },

  // Tanger-Tétouan-Al Hoceïma
  { id: 'tanger', city: { ar: 'طنجة', fr: 'Tanger', en: 'Tangier' } },
  { id: 'tetouan', city: { ar: 'تطوان', fr: 'Tétouan', en: 'Tetouan' } },
  { id: 'al-hoceima', city: { ar: 'الحسيمة', fr: 'Al Hoceïma', en: 'Al Hoceima' } },
  { id: 'larache', city: { ar: 'العرائش', fr: 'Larache', en: 'Larache' } },
  { id: 'ksar-el-kebir', city: { ar: 'القصر الكبير', fr: 'Ksar El Kébir', en: 'Ksar El Kebir' } },
  { id: 'chefchaouen', city: { ar: 'شفشاون', fr: 'Chefchaouen', en: 'Chefchaouen' } },
  { id: 'asilah', city: { ar: 'أصيلة', fr: 'Asilah', en: 'Asilah' } },
  { id: 'martil', city: { ar: 'مرتيل', fr: 'Martil', en: 'Martil' } },
  { id: 'mdiq', city: { ar: 'المضيق', fr: "M'diq", en: "M'diq" } },
  { id: 'fnideq', city: { ar: 'الفنيدق', fr: 'Fnideq', en: 'Fnideq' } },
  { id: 'ouazzane', city: { ar: 'وزان', fr: 'Ouazzane', en: 'Ouazzane' } },
  { id: 'imzouren', city: { ar: 'إمزورن', fr: 'Imzouren', en: 'Imzouren' } },
  { id: 'targuist', city: { ar: 'تارجيست', fr: 'Targuist', en: 'Targuist' } },

  // Marrakech-Safi
  { id: 'marrakech', city: { ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech' } },
  { id: 'safi', city: { ar: 'آسفي', fr: 'Safi', en: 'Safi' } },
  { id: 'essaouira', city: { ar: 'الصويرة', fr: 'Essaouira', en: 'Essaouira' } },
  {
    id: 'el-kelaa-des-sraghna',
    city: { ar: 'قلعة السراغنة', fr: 'El Kelâa des Sraghna', en: 'El Kelaa des Sraghna' },
  },
  { id: 'benguerir', city: { ar: 'بن جرير', fr: 'Benguérir', en: 'Benguerir' } },
  { id: 'youssoufia', city: { ar: 'اليوسفية', fr: 'Youssoufia', en: 'Youssoufia' } },
  { id: 'chichaoua', city: { ar: 'شيشاوة', fr: 'Chichaoua', en: 'Chichaoua' } },
  { id: 'ait-ourir', city: { ar: 'أيت أورير', fr: 'Aït Ourir', en: 'Ait Ourir' } },
  { id: 'tahannaout', city: { ar: 'تحناوت', fr: 'Tahannaout', en: 'Tahannaout' } },
  { id: 'imintanoute', city: { ar: 'إمنتانوت', fr: 'Imintanoute', en: 'Imintanoute' } },

  // Fès-Meknès
  { id: 'fes', city: { ar: 'فاس', fr: 'Fès', en: 'Fes' } },
  { id: 'meknes', city: { ar: 'مكناس', fr: 'Meknès', en: 'Meknes' } },
  { id: 'taza', city: { ar: 'تازة', fr: 'Taza', en: 'Taza' } },
  { id: 'sefrou', city: { ar: 'صفرو', fr: 'Sefrou', en: 'Sefrou' } },
  { id: 'ifrane', city: { ar: 'إفران', fr: 'Ifrane', en: 'Ifrane' } },
  { id: 'azrou', city: { ar: 'أزرو', fr: 'Azrou', en: 'Azrou' } },
  { id: 'el-hajeb', city: { ar: 'الحاجب', fr: 'El Hajeb', en: 'El Hajeb' } },
  { id: 'taounate', city: { ar: 'تاونات', fr: 'Taounate', en: 'Taounate' } },
  { id: 'boulemane', city: { ar: 'بولمان', fr: 'Boulemane', en: 'Boulemane' } },
  { id: 'missour', city: { ar: 'ميسور', fr: 'Missour', en: 'Missour' } },
  { id: 'moulay-yacoub', city: { ar: 'مولاي يعقوب', fr: 'Moulay Yacoub', en: 'Moulay Yacoub' } },
  {
    id: 'imouzzer-kandar',
    city: { ar: 'إيموزار كندر', fr: 'Imouzzer Kandar', en: 'Imouzzer Kandar' },
  },

  // Souss-Massa
  { id: 'agadir', city: { ar: 'أكادير', fr: 'Agadir', en: 'Agadir' } },
  { id: 'inezgane', city: { ar: 'إنزكان', fr: 'Inezgane', en: 'Inezgane' } },
  { id: 'ait-melloul', city: { ar: 'أيت ملول', fr: 'Aït Melloul', en: 'Ait Melloul' } },
  {
    id: 'dcheira-el-jihadia',
    city: { ar: 'الدشيرة الجهادية', fr: 'Dcheira El Jihadia', en: 'Dcheira El Jihadia' },
  },
  { id: 'taroudant', city: { ar: 'تارودانت', fr: 'Taroudant', en: 'Taroudant' } },
  { id: 'tiznit', city: { ar: 'تزنيت', fr: 'Tiznit', en: 'Tiznit' } },
  { id: 'oulad-teima', city: { ar: 'أولاد تايمة', fr: 'Oulad Teïma', en: 'Oulad Teima' } },
  { id: 'biougra', city: { ar: 'بيوكرى', fr: 'Biougra', en: 'Biougra' } },
  { id: 'tata', city: { ar: 'طاطا', fr: 'Tata', en: 'Tata' } },
  { id: 'tafraout', city: { ar: 'تافراوت', fr: 'Tafraout', en: 'Tafraout' } },

  // Oriental
  { id: 'oujda', city: { ar: 'وجدة', fr: 'Oujda', en: 'Oujda' } },
  { id: 'nador', city: { ar: 'الناظور', fr: 'Nador', en: 'Nador' } },
  { id: 'berkane', city: { ar: 'بركان', fr: 'Berkane', en: 'Berkane' } },
  { id: 'taourirt', city: { ar: 'تاوريرت', fr: 'Taourirt', en: 'Taourirt' } },
  { id: 'guercif', city: { ar: 'جرسيف', fr: 'Guercif', en: 'Guercif' } },
  { id: 'jerada', city: { ar: 'جرادة', fr: 'Jerada', en: 'Jerada' } },
  { id: 'driouch', city: { ar: 'الدريوش', fr: 'Driouch', en: 'Driouch' } },
  { id: 'figuig', city: { ar: 'فجيج', fr: 'Figuig', en: 'Figuig' } },
  { id: 'bouarfa', city: { ar: 'بوعرفة', fr: 'Bouarfa', en: 'Bouarfa' } },
  { id: 'zaio', city: { ar: 'زايو', fr: 'Zaïo', en: 'Zaio' } },
  { id: 'midar', city: { ar: 'ميضار', fr: 'Midar', en: 'Midar' } },
  { id: 'saidia', city: { ar: 'السعيدية', fr: 'Saïdia', en: 'Saidia' } },
  { id: 'ahfir', city: { ar: 'أحفير', fr: 'Ahfir', en: 'Ahfir' } },

  // Béni Mellal-Khénifra
  { id: 'beni-mellal', city: { ar: 'بني ملال', fr: 'Béni Mellal', en: 'Beni Mellal' } },
  { id: 'khouribga', city: { ar: 'خريبكة', fr: 'Khouribga', en: 'Khouribga' } },
  { id: 'khenifra', city: { ar: 'خنيفرة', fr: 'Khénifra', en: 'Khenifra' } },
  {
    id: 'fquih-ben-salah',
    city: { ar: 'الفقيه بن صالح', fr: 'Fquih Ben Salah', en: 'Fquih Ben Salah' },
  },
  { id: 'azilal', city: { ar: 'أزيلال', fr: 'Azilal', en: 'Azilal' } },
  { id: 'oued-zem', city: { ar: 'وادي زم', fr: 'Oued Zem', en: 'Oued Zem' } },
  { id: 'bejaad', city: { ar: 'أبي الجعد', fr: 'Bejaâd', en: 'Bejaad' } },
  { id: 'kasba-tadla', city: { ar: 'قصبة تادلة', fr: 'Kasba Tadla', en: 'Kasba Tadla' } },
  {
    id: 'souk-sebt-ouled-nemma',
    city: {
      ar: 'سوق السبت أولاد النمة',
      fr: 'Souk Sebt Ouled Nemma',
      en: 'Souk Sebt Ouled Nemma',
    },
  },
  { id: 'demnate', city: { ar: 'دمنات', fr: 'Demnate', en: 'Demnate' } },

  // Drâa-Tafilalet
  { id: 'errachidia', city: { ar: 'الرشيدية', fr: 'Errachidia', en: 'Errachidia' } },
  { id: 'ouarzazate', city: { ar: 'ورزازات', fr: 'Ouarzazate', en: 'Ouarzazate' } },
  { id: 'tinghir', city: { ar: 'تنغير', fr: 'Tinghir', en: 'Tinghir' } },
  { id: 'zagora', city: { ar: 'زاكورة', fr: 'Zagora', en: 'Zagora' } },
  { id: 'midelt', city: { ar: 'ميدلت', fr: 'Midelt', en: 'Midelt' } },
  { id: 'erfoud', city: { ar: 'أرفود', fr: 'Erfoud', en: 'Erfoud' } },
  { id: 'rissani', city: { ar: 'الريصاني', fr: 'Rissani', en: 'Rissani' } },
  { id: 'kelaat-mgouna', city: { ar: 'قلعة مكونة', fr: "Kelâat M'Gouna", en: "Kelaat M'Gouna" } },

  // Guelmim-Oued Noun
  { id: 'guelmim', city: { ar: 'كلميم', fr: 'Guelmim', en: 'Guelmim' } },
  { id: 'tan-tan', city: { ar: 'طانطان', fr: 'Tan-Tan', en: 'Tan-Tan' } },
  { id: 'sidi-ifni', city: { ar: 'سيدي إفني', fr: 'Sidi Ifni', en: 'Sidi Ifni' } },
  { id: 'assa', city: { ar: 'أسا', fr: 'Assa', en: 'Assa' } },

  // Laâyoune-Sakia El Hamra
  { id: 'laayoune', city: { ar: 'العيون', fr: 'Laâyoune', en: 'Laayoune' } },
  { id: 'boujdour', city: { ar: 'بوجدور', fr: 'Boujdour', en: 'Boujdour' } },
  { id: 'es-semara', city: { ar: 'السمارة', fr: 'Es-Semara', en: 'Es-Semara' } },
  { id: 'tarfaya', city: { ar: 'طرفاية', fr: 'Tarfaya', en: 'Tarfaya' } },

  // Dakhla-Oued Ed-Dahab
  { id: 'dakhla', city: { ar: 'الداخلة', fr: 'Dakhla', en: 'Dakhla' } },
  { id: 'aousserd', city: { ar: 'أوسرد', fr: 'Aousserd', en: 'Aousserd' } },

  // Fallback for rural communes
  {
    id: 'other',
    city: {
      ar: 'مدينة أو جماعة أخرى بالمغرب',
      fr: 'Autre ville / commune du Maroc',
      en: 'Other Moroccan city / town',
    },
  },
];

export function createMoroccanCityRules(defaultFeeMad = 0): CityDeliveryRule[] {
  const cleanFee = Math.max(0, Math.round(defaultFeeMad));
  return MOROCCO_CITIES.map((entry) => ({
    id: entry.id,
    city: { ...entry.city },
    feeMad: cleanFee,
    freeDelivery: false,
    estimatedDays: 'Configurable in Admin',
  }));
}

export function sortCitiesForLocale(
  cities: CityDeliveryRule[],
  locale: Locale,
): CityDeliveryRule[] {
  const compareLocale = locale === 'ar' ? 'ar' : locale === 'fr' ? 'fr' : 'en';
  return [...cities].sort((a, b) => {
    if (a.id === 'other' && b.id !== 'other') return 1;
    if (b.id === 'other' && a.id !== 'other') return -1;
    return pickText(a.city, locale).localeCompare(pickText(b.city, locale), compareLocale, {
      sensitivity: 'base',
    });
  });
}

export function mergeMoroccanCities(
  existingCities: CityDeliveryRule[] | undefined,
  defaultFeeMad = 0,
): { cities: CityDeliveryRule[]; changed: boolean } {
  if (!Array.isArray(existingCities) || existingCities.length === 0) {
    return { cities: createMoroccanCityRules(defaultFeeMad), changed: true };
  }

  const cleanFee = Math.max(0, Math.round(defaultFeeMad));
  let changed = false;
  const seenIds = new Set<string>();
  const hadSaleAlready = existingCities.some((c) => c.id === 'sale');

  const normalizedExisting = existingCities.map((c) => {
    seenIds.add(c.id);
    if (!hadSaleAlready && c.id === 'rabat' && c.city?.fr === 'Rabat / Salé') {
      changed = true;
      return { ...c, city: { ar: 'الرباط', fr: 'Rabat', en: 'Rabat' } };
    }
    if (!hadSaleAlready && c.id === 'fes' && c.city?.fr === 'Fès / Meknès') {
      changed = true;
      return { ...c, city: { ar: 'فاس', fr: 'Fès', en: 'Fes' } };
    }
    return c;
  });

  const merged: CityDeliveryRule[] = [...normalizedExisting];
  for (const def of MOROCCO_CITIES) {
    if (!seenIds.has(def.id)) {
      seenIds.add(def.id);
      merged.push({
        id: def.id,
        city: { ...def.city },
        feeMad: cleanFee,
        freeDelivery: false,
        estimatedDays: 'Configurable in Admin',
      });
      changed = true;
    }
  }

  return { cities: merged, changed };
}

export function toWhatsAppHref(rawPhone?: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 10) {
    digits = `212${digits.slice(1)}`;
  }
  if (digits.length < 8) return '';
  return `https://wa.me/${digits}`;
}

export function toSafeSocialHref(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '';
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/+/, '')}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.toString();
  } catch {
    return '';
  }
}
