import React from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import {
  getColorVariant,
  getEffectiveMaxQuantity,
  pickText,
  type CartItemInput,
  type ColorKey,
  type Locale,
  type ProductConfig,
} from '../shared/commerce';
import {studioPrice} from '../catalog';
import type { Translations } from '../shared/i18n';
import {OfferCartSummary,displayTotal,type StudioOffer} from './OfferPacks';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItemInput[];
  product: ProductConfig;
  locale: Locale;
  t: Translations;
  onUpdateQty: (colorKey: ColorKey, size: string, nextQty: number) => void;
  onRemoveItem: (colorKey: ColorKey, size: string) => void;
  onProceedCheckout: () => void;
  onContinueShopping?: () => void;
  offer?: StudioOffer;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  product,
  locale,
  t,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
  onContinueShopping,
  offer,
}) => {
  if (!open) return null;

  const unitPrices = items.flatMap((it) => Array(it.quantity).fill(studioPrice(product,it.colorKey,it.size)) as number[]);
  const priced = displayTotal(offer, unitPrices);
  const subtotal = priced.list;
  const free = { fr: 'Livraison', ar: 'التوصيل', en: 'Delivery' }[locale];
  const freeValue = { fr: 'Gratuite', ar: 'مجاني', en: 'Free' }[locale];
  const totalLabel = { fr: 'Total à payer à la livraison', ar: 'المجموع عند الاستلام', en: 'Total due on delivery' }[locale];
  const continueLabel = { fr: 'Continuer mes achats', ar: 'متابعة التسوق', en: 'Continue shopping' }[locale];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.cart.title}
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-s border-[#EAE2D6] shadow-xl"
      >
        <div className="px-5 py-4 border-b border-[#EAE2D6] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111111]">{t.cart.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.nav.closeMenu}
            className="p-2 text-[#5C574F] hover:text-[#111111] rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-semibold text-[#111111]">{t.cart.emptyTitle}</p>
              <p className="text-sm text-[#5C574F]">{t.cart.emptyDesc}</p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                {t.cart.browseClogs}
              </button>
            </div>
          ) : (
            items.map((item) => {
              const color = getColorVariant(product, item.colorKey);
              if (!color) return null;
              const maxAllowed = getEffectiveMaxQuantity(product, item.colorKey, item.size);
              const img =
                color.images[0]?.thumb || color.images[0]?.url ||
                '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.webp';

              return (
                <div
                  key={`${item.colorKey}-${item.size}`}
                  className="flex gap-3.5 pb-4 border-b border-[#F0EAE0]"
                >
                  <img
                    src={img}
                    alt={pickText(color.name, locale)}
                    referrerPolicy="no-referrer"
                    className="w-20 h-16 object-cover rounded-md bg-[#F7F4EF] border border-[#EAE2D6] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#111111] truncate">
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

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#DED4C4] rounded-md">
                        <button
                          type="button"
                          aria-label={`Decrease ${pickText(color.name, locale)} quantity`}
                          disabled={item.quantity <= 1}
                          onClick={() => onUpdateQty(item.colorKey, item.size, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#C5BEB4] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${pickText(color.name, locale)} quantity`}
                          disabled={item.quantity >= maxAllowed}
                          onClick={() => onUpdateQty(item.colorKey, item.size, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#C5BEB4] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#111111] tabular-nums">
                        {item.quantity * studioPrice(product,item.colorKey,item.size)} {t.catalog.mad}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 bg-[#F7F4EF] border-t border-[#EAE2D6] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#5C574F]">{t.cart.subtotal}</span>
              <span className={`tabular-nums ${priced.saving>0?'text-sm text-[#8A8277] line-through':'text-lg font-bold text-[#111111]'}`}>
                {subtotal} {t.catalog.mad}
              </span>
            </div>
            <OfferCartSummary offer={offer} unitPrices={unitPrices} locale={locale} />
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C574F]">{free}</span><span className="font-semibold text-[#2F6B3A]">{freeValue}</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#EAE2D6] pt-2">
              <span className="text-sm font-bold text-[#111111]">{totalLabel}</span>
              <span data-testid="cart-total" className="text-lg font-extrabold text-[#111111] tabular-nums">{priced.total} {t.catalog.mad}</span>
            </div>
            <p className="text-xs text-[#6E655A]">{t.cart.shippingNote}</p>
            <button
              type="button"
              onClick={onProceedCheckout}
              className="w-full py-3.5 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] transition-colors cursor-pointer"
            >
              {t.cart.proceedCheckout}
            </button>
            <button
              type="button"
              onClick={onContinueShopping ?? onClose}
              className="w-full py-2.5 text-sm font-semibold text-[#111111] underline-offset-4 hover:underline cursor-pointer"
            >
              {continueLabel}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
