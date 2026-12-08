import React, { useEffect, useState } from 'react';
import { pickText, type Locale, type OrderRecord, type OrderStatus } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface TrackOrderViewProps {
  initialCode?: string;
  initialToken?: string;
  locale: Locale;
  t: Translations;
  onBackToStore: () => void;
}

const ORDERED_STEPS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered'];

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({
  initialCode = '',
  initialToken = '',
  locale,
  t,
  onBackToStore,
}) => {
  const [orderNumber, setOrderNumber] = useState(initialCode);
  const [token, setToken] = useState(initialToken);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const lookupOrder = async (code: string, tok: string) => {
    if (!code.trim() || !tok.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(code.trim())}?token=${encodeURIComponent(tok.trim())}`,
      );
      if (!res.ok) {
        setOrder(null);
        setErrorMsg(t.track.notFound);
        return;
      }
      const data = await res.json();
      setOrder(data.order as OrderRecord);
    } catch {
      setOrder(null);
      setErrorMsg(t.track.notFound);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode && initialToken) {
      setOrderNumber(initialCode);
      setToken(initialToken);
      lookupOrder(initialCode, initialToken);
    }
  }, [initialCode, initialToken]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(orderNumber, token);
  };

  const activeStepIdx = order ? ORDERED_STEPS.indexOf(order.status) : -1;

  return (
    <section className="py-10 sm:py-14 px-4 sm:px-6 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {t.track.title}
        </h1>
        <p className="text-sm text-[#5C574F] mt-1">{t.track.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-4 sm:p-5"
      >
        <div className="sm:col-span-5">
          <label htmlFor="track-code" className="block text-xs font-semibold text-[#111111] mb-1">
            {t.track.orderNumberLabel}
          </label>
          <input
            id="track-code"
            type="text"
            dir="ltr"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="MIPS-1001"
            className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md font-mono-num"
          />
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="track-token" className="block text-xs font-semibold text-[#111111] mb-1">
            {t.track.tokenLabel}
          </label>
          <input
            id="track-token"
            type="text"
            dir="ltr"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#DED4C4] rounded-md font-mono-num"
          />
        </div>
        <div className="sm:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#111111] text-white text-xs font-semibold rounded-md hover:bg-[#2A2825] cursor-pointer"
          >
            {t.track.submit}
          </button>
        </div>
      </form>

      {errorMsg && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-md">
          {errorMsg}
        </div>
      )}

      {order && (
        <div className="bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE2D6]">
            <div>
              <p className="text-xs text-[#6E655A]">{t.thankYou.orderNumberLabel}</p>
              <p className="text-lg font-bold font-mono-num text-[#111111]" dir="ltr">
                {order.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6E655A]">{t.thankYou.statusLabel}</p>
              <p className="text-sm font-bold text-[#111111]">{t.track.statusNames[order.status]}</p>
            </div>
          </div>

          {order.status !== 'cancelled' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ORDERED_STEPS.map((step, idx) => {
                const reached = activeStepIdx >= idx;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-md border text-xs font-semibold ${
                      reached
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#EAE2D6] bg-[#F7F4EF] text-[#6E655A]'
                    }`}
                  >
                    {t.track.timelineSteps[step as keyof typeof t.track.timelineSteps]}
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={item.image}
                    alt={pickText(item.colorName, locale)}
                    referrerPolicy="no-referrer"
                    className="w-14 h-11 object-cover rounded border border-[#EAE2D6]"
                  />
                  <span>
                    {pickText(item.colorName, locale)} · {item.size} × {item.quantity}
                  </span>
                </div>
                <span className="font-bold tabular-nums">
                  {item.lineTotalMad} {t.catalog.mad}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#EAE2D6] flex items-center justify-between text-sm">
            <span className="font-bold">{t.checkout.total}</span>
            <span className="text-lg font-bold tabular-nums">
              {order.totalMad} {t.catalog.mad}
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 bg-[#F7F4EF] border border-[#DED4C4] text-[#111111] text-xs font-semibold rounded-md cursor-pointer"
          >
            {t.thankYou.backToStore}
          </button>
        </div>
      )}
    </section>
  );
};
