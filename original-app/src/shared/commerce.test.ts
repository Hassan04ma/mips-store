import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCouponDiscount,
  applyStockDecrement,
  clampQuantity,
  computeAnalyticsSummary,
  computeDeliveryFee,
  computeOrderTotals,
  createMoroccanCityRules,
  getEffectiveMaxQuantity,
  mergeMoroccanCities,
  MOROCCO_CITIES,
  normalizeHexColor,
  normalizeHomeSections,
  sortCitiesForLocale,
  toSafeSocialHref,
  toWhatsAppHref,
  validateEmail,
  validateMoroccanPhone,
  type CouponRule,
  type DeliverySettings,
  type OrderRecord,
  type ProductConfig,
} from './commerce';

const sampleProduct: ProductConfig = {
  id: 'mips-sabo-01',
  slug: 'mips-suede-cork-clog',
  title: { ar: 'صابو MIPS', fr: 'Sabot MIPS', en: 'MIPS Clog' },
  subtitle: { ar: 'جلد طبيعي', fr: 'Suède', en: 'Suede' },
  description: { ar: 'وصف', fr: 'Description', en: 'Description' },
  priceMad: 220,
  compareAtMad: 280,
  maxOrderQty: 4,
  sizes: ['40', '41', '42', '43', '44'],
  sizeGuide: [
    { eu: '40', cm: '25.5' },
    { eu: '41', cm: '26.2' },
  ],
  colors: [
    {
      key: 'beige',
      hex: '#CBB89D',
      name: { ar: 'بيج', fr: 'Beige', en: 'Beige' },
      category: 'neutral',
      collectionTag: 'featured',
      enabled: true,
      images: [{ url: '/beige.jpg', label: { ar: 'أمام', fr: 'Face', en: 'Front' } }],
      stockBySize: { '40': 2, '41': 6, '42': 0, '43': 5, '44': 3 },
    },
    {
      key: 'black',
      hex: '#161616',
      name: { ar: 'كحل', fr: 'Noir', en: 'Black' },
      category: 'classic',
      collectionTag: 'new-arrival',
      enabled: true,
      images: [{ url: '/black.jpg', label: { ar: 'أمام', fr: 'Face', en: 'Front' } }],
      stockBySize: { '40': 5, '41': 5, '42': 5, '43': 5, '44': 5 },
    },
  ],
};

const sampleDelivery: DeliverySettings = {
  defaultFeeMad: 35,
  freeThresholdMad: 440,
  cities: [
    {
      id: 'casablanca',
      city: { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' },
      feeMad: 20,
      freeDelivery: true,
      estimatedDays: '24h',
    },
    {
      id: 'marrakech',
      city: { ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech' },
      feeMad: 35,
      freeDelivery: false,
      estimatedDays: '24-48h',
    },
  ],
};

const sampleCoupons: CouponRule[] = [
  {
    id: 'c1',
    code: 'MIPS10',
    type: 'percent',
    value: 10,
    minOrderMad: 200,
    active: true,
  },
  {
    id: 'c2',
    code: 'SAVE50',
    type: 'fixed',
    value: 50,
    minOrderMad: 400,
    active: true,
  },
  {
    id: 'c3',
    code: 'OLD20',
    type: 'percent',
    value: 20,
    minOrderMad: 0,
    active: false,
  },
];

test('getEffectiveMaxQuantity caps by both admin maxOrderQty and real variant stock', () => {
  assert.equal(getEffectiveMaxQuantity(sampleProduct, 'beige', '40'), 2);
  assert.equal(getEffectiveMaxQuantity(sampleProduct, 'beige', '41'), 4);
  assert.equal(getEffectiveMaxQuantity(sampleProduct, 'beige', '42'), 0);
});

test('clampQuantity respects bounds and returns 0 when out of stock', () => {
  assert.equal(clampQuantity(10, 3), 3);
  assert.equal(clampQuantity(0, 3), 1);
  assert.equal(clampQuantity(2, 0), 0);
});

test('applyCouponDiscount handles percentage, fixed, min threshold, and inactive coupons', () => {
  const pct = applyCouponDiscount(220, 'mips10', sampleCoupons);
  assert.equal(pct.valid, true);
  assert.equal(pct.discountMad, 22);
  assert.equal(pct.appliedCode, 'MIPS10');

  const belowMin = applyCouponDiscount(220, 'SAVE50', sampleCoupons);
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.reason, 'MIN_ORDER');

  const fixedOk = applyCouponDiscount(440, 'SAVE50', sampleCoupons);
  assert.equal(fixedOk.valid, true);
  assert.equal(fixedOk.discountMad, 50);

  const inactive = applyCouponDiscount(440, 'OLD20', sampleCoupons);
  assert.equal(inactive.valid, false);
  assert.equal(inactive.reason, 'INACTIVE');
});

test('computeDeliveryFee grants free delivery by city override or free threshold', () => {
  const casa = computeDeliveryFee(220, 'casablanca', sampleDelivery);
  assert.deepEqual(casa, { feeMad: 0, isFree: true, reason: 'city' });

  const kechSingle = computeDeliveryFee(220, 'marrakech', sampleDelivery);
  assert.deepEqual(kechSingle, { feeMad: 35, isFree: false, reason: 'standard' });

  const kechTwoPairs = computeDeliveryFee(440, 'marrakech', sampleDelivery);
  assert.deepEqual(kechTwoPairs, { feeMad: 0, isFree: true, reason: 'threshold' });
});

test('computeOrderTotals applies coupon discount and shipping deterministically', () => {
  const totals = computeOrderTotals(
    [{ colorKey: 'beige', size: '41', quantity: 1 }],
    sampleProduct,
    'marrakech',
    sampleDelivery,
    'MIPS10',
    sampleCoupons,
  );
  assert.equal(totals.subtotalMad, 220);
  assert.equal(totals.discountMad, 22);
  assert.equal(totals.shippingFeeMad, 35);
  assert.equal(totals.totalMad, 233);
});

test('applyStockDecrement deducts stock atomically and rejects over-stock or over-max', () => {
  const okRes = applyStockDecrement(sampleProduct, [
    { colorKey: 'beige', size: '40', quantity: 2 },
  ]);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.nextProduct.colors[0].stockBySize['40'], 0);
    assert.equal(sampleProduct.colors[0].stockBySize['40'], 2);
  }

  const overStock = applyStockDecrement(sampleProduct, [
    { colorKey: 'beige', size: '40', quantity: 3 },
  ]);
  assert.equal(overStock.ok, false);
  if (!overStock.ok) {
    assert.equal(overStock.errorCode, 'OUT_OF_STOCK');
  }

  const overMax = applyStockDecrement(sampleProduct, [
    { colorKey: 'beige', size: '41', quantity: 5 },
  ]);
  assert.equal(overMax.ok, false);
  if (!overMax.ok) {
    assert.equal(overMax.errorCode, 'EXCEEDS_MAX_QTY');
  }
});

test('computeAnalyticsSummary excludes cancelled orders from revenue and counts stock', () => {
  const orders: OrderRecord[] = [
    {
      orderNumber: 'MIPS-1001',
      trackingToken: 'tok1',
      clientOrderKey: 'k1',
      status: 'confirmed',
      paymentMethod: 'COD',
      currency: 'MAD',
      items: [
        {
          colorKey: 'beige',
          colorName: { ar: 'بيج', fr: 'Beige', en: 'Beige' },
          size: '41',
          quantity: 2,
          unitPriceMad: 220,
          lineTotalMad: 440,
          image: '/beige.jpg',
        },
      ],
      subtotalMad: 440,
      discountMad: 0,
      shippingFeeMad: 0,
      isFreeShipping: true,
      totalMad: 440,
      customer: {
        fullName: 'Salma',
        phone: '0612345678',
        cityId: 'casablanca',
        cityName: { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' },
        address: 'Maarif',
      },
      createdAt: '2026-12-07T10:00:00Z',
      updatedAt: '2026-12-07T10:00:00Z',
    },
    {
      orderNumber: 'MIPS-1002',
      trackingToken: 'tok2',
      clientOrderKey: 'k2',
      status: 'cancelled',
      paymentMethod: 'COD',
      currency: 'MAD',
      items: [
        {
          colorKey: 'black',
          colorName: { ar: 'كحل', fr: 'Noir', en: 'Black' },
          size: '41',
          quantity: 1,
          unitPriceMad: 220,
          lineTotalMad: 220,
          image: '/black.jpg',
        },
      ],
      subtotalMad: 220,
      discountMad: 0,
      shippingFeeMad: 35,
      isFreeShipping: false,
      totalMad: 255,
      customer: {
        fullName: 'Omar',
        phone: '0612345679',
        cityId: 'marrakech',
        cityName: { ar: 'مراكش', fr: 'Marrakech', en: 'Marrakech' },
        address: 'Gueliz',
      },
      createdAt: '2026-12-07T11:00:00Z',
      updatedAt: '2026-12-07T11:00:00Z',
    },
  ];
  const summary = computeAnalyticsSummary(orders, sampleProduct);
  assert.equal(summary.totalOrders, 2);
  assert.equal(summary.activeOrders, 1);
  assert.equal(summary.confirmedOrders, 1);
  assert.equal(summary.cancelledOrders, 1);
  assert.equal(summary.grossRevenueMad, 440);
  assert.equal(summary.unitsSold, 2);
  assert.equal(summary.totalStockUnits, 41);
});

test('validateMoroccanPhone and validateEmail enforce proper formats', () => {
  assert.equal(validateMoroccanPhone('0663368805'), true);
  assert.equal(validateMoroccanPhone('+212 6 63 36 88 05'), true);
  assert.equal(validateMoroccanPhone('12345'), false);
  assert.equal(validateEmail('mipsstore.ma@gmail.com'), true);
  assert.equal(validateEmail('invalid-email'), false);
});

test('normalizeHexColor expands shorthand hex, normalizes case, and falls back on invalid inputs', () => {
  assert.equal(normalizeHexColor('#fff', '#FAF8F1'), '#FFFFFF');
  assert.equal(normalizeHexColor('  #c9b28b ', '#000000'), '#C9B28B');
  assert.equal(normalizeHexColor('javascript:alert(1)', '#FAF8F1'), '#FAF8F1');
  assert.equal(normalizeHexColor(null, '#141413'), '#141413');
});

test('normalizeHomeSections deduplicates, filters invalid ids, and fills all sections in order', () => {
  const custom = normalizeHomeSections([
    { id: 'catalog', enabled: true },
    { id: 'hero', enabled: false },
    { id: 'catalog', enabled: false },
    { id: 'not-real' as never, enabled: true },
  ]);
  assert.equal(custom[0].id, 'catalog');
  assert.equal(custom[0].enabled, true);
  assert.equal(custom[1].id, 'hero');
  assert.equal(custom[1].enabled, false);
  assert.equal(custom.length, 11);
  assert.equal(new Set(custom.map((s) => s.id)).size, 11);
});

test('MOROCCO_CITIES covers all 12 Moroccan regions with unique ids and trilingual names', () => {
  assert.ok(MOROCCO_CITIES.length >= 100);
  const ids = MOROCCO_CITIES.map((c) => c.id);
  assert.equal(new Set(ids).size, MOROCCO_CITIES.length);

  for (const requiredId of [
    'casablanca',
    'rabat',
    'sale',
    'tanger',
    'tetouan',
    'al-hoceima',
    'marrakech',
    'safi',
    'fes',
    'meknes',
    'agadir',
    'oujda',
    'nador',
    'beni-mellal',
    'khouribga',
    'errachidia',
    'ouarzazate',
    'guelmim',
    'laayoune',
    'dakhla',
    'other',
  ]) {
    assert.ok(ids.includes(requiredId), `Missing expected Moroccan city id: ${requiredId}`);
  }

  for (const entry of MOROCCO_CITIES) {
    assert.ok(entry.city.ar.trim().length > 0);
    assert.ok(entry.city.fr.trim().length > 0);
    assert.ok(entry.city.en.trim().length > 0);
  }
});

test('mergeMoroccanCities preserves existing admin rates and sortCitiesForLocale keeps other last', () => {
  const legacyCities = [
    {
      id: 'casablanca',
      city: { ar: 'الدار البيضاء', fr: 'Casablanca', en: 'Casablanca' },
      feeMad: 25,
      freeDelivery: true,
      estimatedDays: '24h',
    },
    {
      id: 'rabat',
      city: { ar: 'الرباط / سلا', fr: 'Rabat / Salé', en: 'Rabat / Sale' },
      feeMad: 30,
      freeDelivery: false,
      estimatedDays: '24-48h',
    },
  ];

  const merged = mergeMoroccanCities(legacyCities, 35);
  assert.equal(merged.changed, true);
  assert.equal(merged.cities.length, MOROCCO_CITIES.length);

  const casa = merged.cities.find((c) => c.id === 'casablanca');
  assert.equal(casa?.feeMad, 25);
  assert.equal(casa?.freeDelivery, true);

  const rabat = merged.cities.find((c) => c.id === 'rabat');
  assert.equal(rabat?.feeMad, 30);
  assert.equal(rabat?.city.fr, 'Rabat');

  const dakhla = merged.cities.find((c) => c.id === 'dakhla');
  assert.equal(dakhla?.feeMad, 35);

  const sortedFr = sortCitiesForLocale(createMoroccanCityRules(0), 'fr');
  assert.equal(sortedFr[sortedFr.length - 1].id, 'other');
  assert.equal(sortedFr[0].id, 'agadir');
});

test('toWhatsAppHref and toSafeSocialHref normalize Moroccan numbers and reject unsafe URLs', () => {
  assert.equal(toWhatsAppHref('+212 663-368805'), 'https://wa.me/212663368805');
  assert.equal(toWhatsAppHref('0663368805'), 'https://wa.me/212663368805');
  assert.equal(toWhatsAppHref('00212663368805'), 'https://wa.me/212663368805');
  assert.equal(toWhatsAppHref(''), '');

  assert.equal(
    toSafeSocialHref('https://www.instagram.com/mipsstore/'),
    'https://www.instagram.com/mipsstore/',
  );
  assert.equal(toSafeSocialHref('instagram.com/mipsstore'), 'https://instagram.com/mipsstore');
  assert.equal(toSafeSocialHref('javascript:alert(1)'), '');
});

