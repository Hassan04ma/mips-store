import React from 'react';
import { Banknote, MessageCircle, PackageSearch, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import type { Locale } from '../shared/commerce';

export type TrustEntry = { title: Record<Locale, string>; text: Record<Locale, string> };
const icons = [Truck, Banknote, Sparkles, MessageCircle, ShieldCheck, PackageSearch];

/** Six store promises (free delivery, cash on delivery, finish, WhatsApp, secure ordering, tracking), edited in the admin. */
export const TrustGrid: React.FC<{ items: TrustEntry[]; locale: Locale; compact?: boolean }> = ({ items, locale, compact }) => {
  if (!items.length) return null;
  return (
    <section
      data-testid="trust-grid"
      aria-label={locale === 'ar' ? 'لماذا MIPS STORE' : locale === 'en' ? 'Why MIPS STORE' : 'Pourquoi MIPS STORE'}
      className={compact ? 'py-8 px-4 sm:px-6 max-w-7xl mx-auto' : 'border-y py-8 sm:py-10 px-4 sm:px-6'}
      style={compact ? undefined : { backgroundColor: 'var(--theme-canvas)', borderColor: 'var(--theme-border)' }}
    >
      <ul className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
        {items.slice(0, 6).map((item, index) => {
          const Icon = icons[index % icons.length];
          return (
            <li key={index} className="flex flex-col items-center text-center gap-2 p-3 rounded-2xl bg-white/70 border border-[#E6DFCE]">
              <span className="w-11 h-11 rounded-full bg-[#141413] text-[#FAF8F1] grid place-items-center" aria-hidden="true">
                <Icon className="w-5 h-5" strokeWidth={1.7} />
              </span>
              <p className="text-xs sm:text-sm font-bold text-[#141413] leading-tight">{item.title[locale] || item.title.fr}</p>
              <p className="text-[11px] sm:text-xs text-[#5C574F] leading-snug">{item.text[locale] || item.text.fr}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
