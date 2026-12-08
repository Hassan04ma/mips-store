import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, Tag, Trash2, X } from 'lucide-react';
import {
  applyCouponDiscount,
  computeOrderTotals,
  getColorVariant,
  getEffectiveMaxQuantity,
  pickText,
  sortCitiesForLocale,
  validateMoroccanPhone,
  type CartItemInput,
  type ColorKey,
  type CouponRule,
  type CustomerPublicProfile,
  type DeliverySettings,
  type Locale,
  type OrderItem,
  type OrderRecord,
  type ProductConfig,
} from '../shared/commerce';
import { createFirestoreOrder } from '../lib/firebase';
import type { Translations } from '../shared/i18n';

const STATIC_DEFAULT_COUPONS: CouponRule[] = [
  { id: 'c1', code: 'MIPS10', type: 'percent', value: 10, minOrderMad: 200, active: true },
  { id: 'c2', code: 'FREESHIP', type: 'fixed', value: 25, minOrderMad: 150, active: true },
];

interface CheckoutViewProps {
  items: CartItemInput[];
  product: ProductConfig;
  delivery: DeliverySettings;
  locale: Locale;
  t: Translations;
  customer: CustomerPublicProfile | null;
  customerToken: string | null;
  onUpdateQty: (colorKey: ColorKey, size: string, nextQty: number) => void;
  onRemoveItem: (colorKey: ColorKey, size: string) => void;
  onBackToStore: () => void;
  onOrderSuccess: (order: OrderRecord) => void;
}

function generateOrderKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  product,
  delivery,
  locale,
  t,
  customer,
  customerToken,
  onUpdateQty,
  onRemoveItem,
  onBackToStore,
  onOrderSuccess,
}) => {
  const [fullName, setFullName] = useState(customer?.fullName || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [cityId, setCityId] = useState(
    customer?.addresses[0]?.cityId ||
      (delivery.cities.some((c) => c.id === 'casablanca')
        ? 'casablanca'
        : delivery.cities[0]?.id) ||
      'casablanca',
  );
  const [address, setAddress] = useState(customer?.addresses[0]?.address || '');
  const [note, setNote] = useState('');

  // Promo code preview state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [previewDiscountMad, setPreviewDiscountMad] = useState(0);
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [clientOrderKey, setClientOrderKey] = useState<string>(() => generateOrderKey());

  const isRtl = locale === 'ar';

  useEffect(() => {
    if (customer) {
      setFullName((prev) => prev || customer.fullName);
      setPhone((prev) => prev || customer.phone);
      setEmail((prev) => prev || customer.email);
      if (!address && customer.addresses.length > 0) {
        setCityId(customer.addresses[0].cityId);
        setAddress(customer.addresses[0].address);
        setPhone((prev) => prev || customer.addresses[0].phone);
      }
    }
  }, [customer]);

  const sortedCities = useMemo(
    () => sortCitiesForLocale(delivery.cities, locale),
    [delivery.cities, locale],
  );

  const baseTotals = useMemo(
    () => computeOrderTotals(items, product, cityId, delivery),
    [items, product, cityId, delivery],
  );

  // Re-validate coupon automatically whenever subtotal changes
  useEffect(() => {
    let active = true;
    if (!appliedCoupon) {
      setPreviewDiscountMad(0);
      return;
    }
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: appliedCoupon, subtotalMad: baseTotals.subtotalMad }),
    })
      .then(async (r) => {
        const ctype = r.headers.get('content-type') || '';
        if (!r.ok || !ctype.includes('application/json')) {
          return applyCouponDiscount(baseTotals.subtotalMad, appliedCoupon, STATIC_DEFAULT_COUPONS);
        }
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        if (data?.valid) {
          setPreviewDiscountMad(Number(data.discountMad || 0));
        } else {
          setAppliedCoupon('');
          setPreviewDiscountMad(0);
          setCouponMessage('');
        }
      })
      .catch(() => {
        if (!active) return;
        const local = applyCouponDiscount(baseTotals.subtotalMad, appliedCoupon, STATIC_DEFAULT_COUPONS);
        setPreviewDiscountMad(local.valid ? local.discountMad : 0);
      });
    return () => {
      active = false;
    };
  }, [appliedCoupon, baseTotals.subtotalMad]);

  const totalsAfterDiscount = useMemo(() => {
    const subtotalAfterDiscount = Math.max(0, baseTotals.subtotalMad - previewDiscountMad);
    const cityRule = delivery.cities.find((c) => c.id === cityId);
    const isFree =
      Boolean(cityRule?.freeDelivery) ||
      (delivery.freeThresholdMad > 0 && subtotalAfterDiscount >= delivery.freeThresholdMad);
    const shippingFeeMad = isFree
      ? 0
      : cityRule
        ? Math.max(0, cityRule.feeMad)
        : Math.max(0, delivery.defaultFeeMad);
    return {
      subtotalMad: baseTotals.subtotalMad,
      discountMad: previewDiscountMad,
      shippingFeeMad,
      isFreeShipping: shippingFeeMad === 0,
      totalMad: subtotalAfterDiscount + shippingFeeMad,
    };
  }, [baseTotals.subtotalMad, previewDiscountMad, delivery, cityId]);

  const handleQtyChange = (colorKey: ColorKey, size: string, nextQty: number) => {
    setClientOrderKey(generateOrderKey());
    onUpdateQty(colorKey, size, nextQty);
  };

  const handleApplyCoupon = async () => {
    setCouponError('');
    setCouponMessage('');
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    try {
      let data: { valid?: boolean; appliedCode?: string; discountMad?: number } | null = null;
      try {
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: clean, subtotalMad: baseTotals.subtotalMad }),
        });
        const ctype = res.headers.get('content-type') || '';
        if (res.ok && ctype.includes('application/json')) {
          data = await res.json();
        }
      } catch {
        // Static hosting fallback
      }
      if (!data) {
        data = applyCouponDiscount(baseTotals.subtotalMad, clean, STATIC_DEFAULT_COUPONS);
      }
      if (!data?.valid) {
        setCouponError(t.checkout.couponInvalid);
        return;
      }
      setAppliedCoupon(data.appliedCode as string);
      setPreviewDiscountMad(Number(data.discountMad || 0));
      setCouponMessage(`${t.checkout.couponApplied} (${data.appliedCode})`);
    } catch {
      setCouponError(t.checkout.couponInvalid);
    }
  };

  const handleSelectSavedAddress = (addrId: string) => {
    const found = customer?.addresses.find((a) => a.id === addrId);
    if (!found) return;
    setCityId(found.cityId);
    setAddress(found.address);
    setPhone(found.phone);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg(t.checkout.emptyCartError);
      return;
    }
    if (fullName.trim().length < 3) {
      setErrorMsg(t.checkout.errors.name);
      return;
    }
    if (!validateMoroccanPhone(phone)) {
      setErrorMsg(t.checkout.errors.phone);
      return;
    }
    if (!cityId) {
      setErrorMsg(t.checkout.errors.city);
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg(t.checkout.errors.address);
      return;
    }

    setSubmitting(true);
    try {
      let createdOrder: OrderRecord | null = null;
      let expressHandled = false;

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (customerToken) {
          headers.Authorization = `Bearer ${customerToken}`;
        }

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            clientOrderKey,
            couponCode: appliedCoupon || undefined,
            customer: {
              fullName: fullName.trim(),
              phone: phone.trim(),
              email: email.trim() || undefined,
              cityId,
              address: address.trim(),
              note: note.trim() || undefined,
            },
            items,
          }),
        });

        const ctype = res.headers.get('content-type') || '';
        if (ctype.includes('application/json')) {
          expressHandled = true;
          const data = await res.json();
          if (!res.ok) {
            if (data?.errorCode === 'OUT_OF_STOCK' || data?.errorCode === 'EXCEEDS_MAX_QTY') {
              setErrorMsg(t.checkout.errors.outOfStock);
            } else {
              setErrorMsg(t.checkout.errors.generic);
            }
            return;
          }
          if (data?.order) {
            createdOrder = data.order as OrderRecord;
          }
        }
      } catch {
        // Static hosting (e.g. Cloudflare Pages) — continue to direct Firestore order creation
      }

      if (!expressHandled) {
        const cityRule = delivery.cities.find((c) => c.id === cityId);
        const orderTotals = computeOrderTotals(
          items,
          product,
          cityId,
          delivery,
          appliedCoupon || undefined,
          STATIC_DEFAULT_COUPONS,
        );
        const unitPriceMad = Math.max(1, Math.round(product.priceMad));
        const orderItems: OrderItem[] = items.map((item) => {
          const color = getColorVariant(product, item.colorKey)!;
          return {
            colorKey: item.colorKey,
            colorName: color.name,
            size: item.size,
            quantity: item.quantity,
            unitPriceMad,
            lineTotalMad: item.quantity * unitPriceMad,
            image: color.images[0]?.url || '/assets/real-studio/beige-sides.jpg',
          };
        });
        const suffix = Date.now().toString().slice(-5);
        const randTok = Math.random().toString(36).slice(2, 12);
        const nowIso = new Date().toISOString();
        createdOrder = {
          orderNumber: `MIPS-${suffix}`,
          trackingToken: `tok-${randTok}`,
          clientOrderKey,
          status: 'pending',
          paymentMethod: 'COD',
          currency: 'MAD',
          items: orderItems,
          subtotalMad: orderTotals.subtotalMad,
          discountMad: orderTotals.discountMad,
          couponCode: orderTotals.appliedCoupon,
          shippingFeeMad: orderTotals.shippingFeeMad,
          isFreeShipping: orderTotals.isFreeShipping,
          totalMad: orderTotals.totalMad,
          customer: {
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
            cityId,
            cityName: cityRule?.city || { ar: cityId, fr: cityId, en: cityId },
            address: address.trim(),
            note: note.trim() || undefined,
          },
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      }

      if (createdOrder) {
        await createFirestoreOrder(createdOrder).catch((err) => {
          console.error('Firestore order sync error:', err);
          if (!expressHandled) {
            throw err;
          }
        });
        setClientOrderKey(generateOrderKey());
        onOrderSuccess(createdOrder);
      }
    } catch {
      setErrorMsg(t.checkout.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5C574F] hover:text-[#111111] cursor-pointer"
        >
          {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t.pdp.backToCatalog}</span>
        </button>
      </div>

      <div className="mb-8">
        <p className="text-xs font-semibold text-[#6E655A] mb-1">
          {customer ? `${t.checkout.signedInBadge} · ${customer.fullName}` : t.checkout.guestBadge}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {t.checkout.title}
        </h1>
        <p className="text-sm text-[#5C574F] mt-1">{t.checkout.subtitle}</p>
      </div>

      {items.length === 0 ? (
        <div className="p-10 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-center space-y-4">
          <p className="text-base font-semibold text-[#111111]">{t.checkout.emptyCartError}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-6 py-3 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {t.cart.browseClogs}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-5 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-7"
          >
            {customer && customer.addresses.length > 0 && (
              <div>
                <label htmlFor="saved-address-select" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.savedAddressesLabel}
                </label>
                <select
                  id="saved-address-select"
                  onChange={(e) => handleSelectSavedAddress(e.target.value)}
                  className="w-full h-[42px] px-3.5 text-sm bg-[#F7F4EF] border border-[#DED4C4] rounded-md text-[#111111]"
                >
                  {customer.addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label} — {addr.address}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.fullName} *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.checkout.fullNamePlaceholder}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label htmlFor="checkout-email" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.email}
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.checkout.emailPlaceholder}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.phone} *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.checkout.phonePlaceholder}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] font-mono-num focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.city} *
                </label>
                <select
                  id="checkout-city"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  {sortedCities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.city, locale)} —{' '}
                      {c.freeDelivery ? t.checkout.free : `${c.feeMad} ${t.catalog.mad}`}
                      {c.estimatedDays && c.estimatedDays !== 'Configurable in Admin'
                        ? ` (${c.estimatedDays})`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.address} *
              </label>
              <textarea
                id="checkout-address"
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.checkout.addressPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="checkout-note" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.note}
              </label>
              <input
                id="checkout-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.checkout.notePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
              />
            </div>

            {/* Cash on Delivery Only Box */}
            <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#111111]">{t.checkout.paymentCodOnly}</p>
                <p className="text-xs text-[#5C574F] mt-0.5">{t.checkout.paymentCodDesc}</p>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium rounded-md">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] disabled:bg-[#8A8277] transition-colors cursor-pointer"
            >
              {submitting
                ? t.checkout.submitting
                : `${t.checkout.confirmOrder} · ${totalsAfterDiscount.totalMad} ${t.catalog.mad}`}
            </button>
          </form>

          {/* Summary with Product Image, Coupon Box & Live Editable Quantity */}
          <aside className="lg:col-span-5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[#111111]">{t.checkout.summaryTitle}</h2>

            <div className="space-y-4">
              {items.map((item) => {
                const color = getColorVariant(product, item.colorKey);
                if (!color) return null;
                const maxAllowed = getEffectiveMaxQuantity(product, item.colorKey, item.size);
                const img =
                  color.images[0]?.url ||
                  '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png';

                return (
                  <div
                    key={`${item.colorKey}-${item.size}`}
                    className="flex gap-3.5 pb-4 border-b border-[#DED4C4]"
                  >
                    <img
                      src={img}
                      alt={pickText(color.name, locale)}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 object-cover rounded-md bg-white border border-[#DED4C4] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#111111]">
                            {pickText(product.title, locale)}
                          </p>
                          <p className="text-xs text-[#5C574F] mt-0.5">
                            {t.cart.color}: {pickText(color.name, locale)} · {t.cart.size}: {item.size}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.colorKey, item.size)}
                          aria-label={`${t.cart.remove} ${pickText(color.name, locale)} ${item.size}`}
                          className="text-[#8A8277] hover:text-[#111111] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center bg-white border border-[#DED4C4] rounded-md">
                          <button
                            type="button"
                            aria-label={`Decrease checkout quantity ${pickText(color.name, locale)}`}
                            disabled={item.quantity <= 1}
                            onClick={() => handleQtyChange(item.colorKey, item.size, item.quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#BDB6AC] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            data-testid="checkout-item-qty"
                            className="w-8 text-center text-xs font-bold tabular-nums"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase checkout quantity ${pickText(color.name, locale)}`}
                            disabled={item.quantity >= maxAllowed}
                            onClick={() => handleQtyChange(item.colorKey, item.size, item.quantity + 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#BDB6AC] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-[#111111] tabular-nums">
                          {item.quantity * product.priceMad} {t.catalog.mad}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo Code Input */}
            <div className="space-y-2 pb-4 border-b border-[#DED4C4]">
              <label htmlFor="checkout-coupon" className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                <span>{t.checkout.couponLabel}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="checkout-coupon"
                  type="text"
                  dir="ltr"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder={t.checkout.couponPlaceholder}
                  className="flex-1 h-9 px-3 text-xs bg-white border border-[#DED4C4] rounded-md font-mono-num uppercase"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon('');
                      setPreviewDiscountMad(0);
                      setCouponMessage('');
                      setCouponInput('');
                    }}
                    className="h-9 px-3 bg-white border border-[#DED4C4] text-xs font-semibold rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{t.checkout.removeCoupon}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="h-9 px-3.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
                  >
                    {t.checkout.applyCoupon}
                  </button>
                )}
              </div>
              {couponMessage && <p className="text-xs font-medium text-[#111111]">{couponMessage}</p>}
              {couponError && <p className="text-xs font-medium text-red-700">{couponError}</p>}
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-[#5C574F]">
                <span>{t.checkout.subtotal}</span>
                <span className="font-semibold text-[#111111] tabular-nums">
                  {totalsAfterDiscount.subtotalMad} {t.catalog.mad}
                </span>
              </div>

              {totalsAfterDiscount.discountMad > 0 && (
                <div className="flex items-center justify-between text-[#111111]">
                  <span>
                    {t.checkout.discountLabel} ({appliedCoupon})
                  </span>
                  <span className="font-semibold tabular-nums">
                    <span dir="ltr" className="inline-block">-{totalsAfterDiscount.discountMad}</span>{' '}
                    {t.catalog.mad}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[#5C574F]">
                <span>{t.checkout.shipping}</span>
                <span className="font-semibold text-[#111111] tabular-nums">
                  {totalsAfterDiscount.isFreeShipping
                    ? t.checkout.free
                    : `${totalsAfterDiscount.shippingFeeMad} ${t.catalog.mad}`}
                </span>
              </div>

              <div className="pt-3 border-t border-[#DED4C4] flex items-center justify-between">
                <span className="font-bold text-[#111111]">{t.checkout.total}</span>
                <span
                  data-testid="checkout-total"
                  className="text-xl font-bold text-[#111111] tabular-nums"
                >
                  {totalsAfterDiscount.totalMad} {t.catalog.mad}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};
