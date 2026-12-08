import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { pickText, type Locale, type OrderRecord } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface ThankYouViewProps {
  orderNumber: string;
  trackingToken: string;
  initialOrder?: OrderRecord | null;
  locale: Locale;
  t: Translations;
  onTrackOrder: (orderNumber: string, token: string) => void;
  onBackToStore: () => void;
  onOrderCancelled?: () => Promise<void>;
}

export const ThankYouView: React.FC<ThankYouViewProps> = ({
  orderNumber,
  trackingToken,
  initialOrder,
  locale,
  t,
  onTrackOrder,
  onBackToStore,
  onOrderCancelled,
}) => {
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder || null);
  const [loading, setLoading] = useState(!initialOrder);
  const [notFound, setNotFound] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelBanner, setCancelBanner] = useState('');

  useEffect(() => {
    let active = true;
    async function loadOrder() {
      if (!orderNumber || !trackingToken) {
        setLoading(false);
        setNotFound(true);
        return;
      }
      try {
        const res = await fetch(
          `/api/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(trackingToken)}`,
        );
        if (!res.ok) {
          if (active && !initialOrder) setNotFound(true);
          return;
        }
        const data = await res.json();
        if (active && data?.order) {
          setOrder(data.order as OrderRecord);
          setNotFound(false);
        }
      } catch {
        if (active && !initialOrder) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrder();
    return () => {
      active = false;
    };
  }, [orderNumber, trackingToken, initialOrder]);

  const handleCancelOrder = async () => {
    if (!order || order.status !== 'pending' || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.orderNumber)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: order.trackingToken }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.order) {
          setOrder(data.order as OrderRecord);
          setCancelBanner(t.thankYou.cancelledSuccess);
          if (onOrderCancelled) await onOrderCancelled();
        }
      }
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <section className="py-16 px-4 text-center max-w-2xl mx-auto">
        <p className="text-sm text-[#5C574F]">{t.thankYou.loading}</p>
      </section>
    );
  }

  if (notFound || !order) {
    return (
      <section className="py-16 px-4 text-center max-w-xl mx-auto space-y-4">
        <p className="text-base font-semibold text-[#111111]">{t.thankYou.notFound}</p>
        <button
          type="button"
          onClick={onBackToStore}
          className="px-5 py-2.5 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
        >
          {t.thankYou.backToStore}
        </button>
      </section>
    );
  }

  const statusLabel = t.track.statusNames[order.status] || t.thankYou.pendingStatus;

  return (
    <section className="py-10 sm:py-16 px-4 sm:px-6 max-w-3xl mx-auto">
      <div className="bg-white border border-[#EAE2D6] rounded-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4 pb-6 border-b border-[#EAE2D6]">
          <CheckCircle2 className="w-8 h-8 text-[#111111] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
              {t.thankYou.headline}
            </h1>
            <p className="text-sm text-[#5C574F] leading-relaxed">{t.thankYou.subheadline}</p>
          </div>
        </div>

        {cancelBanner && (
          <div role="status" className="p-3 bg-[#F7F4EF] border border-[#111111] text-xs font-semibold text-[#111111] rounded-md">
            {cancelBanner}
          </div>
        )}

        {/* Order Identity & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md">
          <div>
            <p className="text-xs text-[#6E655A]">{t.thankYou.orderNumberLabel}</p>
            <p className="text-base font-bold font-mono-num text-[#111111] mt-0.5">
              <span dir="ltr" className="inline-block">{order.orderNumber}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6E655A]">{t.thankYou.statusLabel}</p>
            <p className="text-sm font-semibold text-[#111111] mt-0.5">{statusLabel}</p>
          </div>
          <div>
            <p className="text-xs text-[#6E655A]">{t.thankYou.paymentLabel}</p>
            <p className="text-sm font-semibold text-[#111111] mt-0.5">{t.thankYou.codValue}</p>
          </div>
        </div>

        {/* Recorded Items */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-[#111111]">{t.thankYou.summaryTitle}</h2>
          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div
                key={`${item.colorKey}-${item.size}-${idx}`}
                className="flex items-center justify-between gap-3 py-2.5 border-b border-[#F0EAE0]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={pickText(item.colorName, locale)}
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 object-cover rounded-md bg-[#F7F4EF] border border-[#EAE2D6] shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#111111]">
                      {pickText(item.colorName, locale)} · {t.cart.size} {item.size}
                    </p>
                    <p className="text-xs text-[#5C574F] tabular-nums">
                      {item.quantity} × {item.unitPriceMad} {t.catalog.mad}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#111111] tabular-nums">
                  {item.lineTotalMad} {t.catalog.mad}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5C574F]">
              <span>{t.checkout.subtotal}</span>
              <span className="tabular-nums">
                {order.subtotalMad} {t.catalog.mad}
              </span>
            </div>

            {order.discountMad > 0 && (
              <div className="flex justify-between text-[#111111]">
                <span>
                  {t.checkout.discountLabel}
                  {order.couponCode ? ` (${order.couponCode})` : ''}
                </span>
                <span className="tabular-nums font-semibold">
                  <span dir="ltr" className="inline-block">-{order.discountMad}</span>{' '}
                  {t.catalog.mad}
                </span>
              </div>
            )}

            <div className="flex justify-between text-[#5C574F]">
              <span>{t.checkout.shipping}</span>
              <span className="tabular-nums">
                {order.isFreeShipping
                  ? t.checkout.free
                  : `${order.shippingFeeMad} ${t.catalog.mad}`}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#EAE2D6] text-base font-bold text-[#111111]">
              <span>{t.checkout.total}</span>
              <span className="tabular-nums">
                {order.totalMad} {t.catalog.mad}
              </span>
            </div>
          </div>
        </div>

        {/* Delivery Info */}
        <div className="pt-4 border-t border-[#EAE2D6] space-y-1 text-sm text-[#5C574F]">
          <h2 className="text-sm font-bold text-[#111111] mb-1">{t.thankYou.customerTitle}</h2>
          <p>{order.customer.fullName}</p>
          <p className="font-mono-num">
            <span dir="ltr" className="inline-block">{order.customer.phone}</span>
          </p>
          <p>
            {pickText(order.customer.cityName, locale)} — {order.customer.address}
          </p>
        </div>

        <p className="text-xs text-[#6E655A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{t.thankYou.refreshSafeNote}</span>
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onTrackOrder(order.orderNumber, order.trackingToken)}
            className="px-5 py-3 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] transition-colors cursor-pointer"
          >
            {t.thankYou.trackButton}
          </button>
          {order.status === 'pending' && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelOrder}
              className="px-5 py-3 bg-white border border-red-300 text-red-700 text-sm font-semibold rounded-md hover:bg-red-50 transition-colors cursor-pointer"
            >
              {t.thankYou.cancelOrder}
            </button>
          )}
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-3 bg-[#F7F4EF] border border-[#DED4C4] text-[#111111] text-sm font-semibold rounded-md hover:border-[#111111] transition-colors cursor-pointer"
          >
            {t.thankYou.backToStore}
          </button>
        </div>
      </div>
    </section>
  );
};
