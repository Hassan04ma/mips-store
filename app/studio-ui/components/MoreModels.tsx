'use client';
import React, { useEffect, useState } from 'react';
import { pickText, type ColorKey, type Locale, type ProductConfig } from '../shared/commerce';
import { studioPrice } from '../catalog';

const recentKey = 'mips_recent_v1';
const copy = {
  similar: { fr: 'Modèles similaires', ar: 'موديلات مشابهة', en: 'Similar models' },
  recent: { fr: 'Vus récemment', ar: 'شاهدتها مؤخراً', en: 'Recently viewed' },
  out: { fr: 'Rupture', ar: 'نفد', en: 'Sold out' },
} as const;

/** Other colours of the collection and the colours this visitor opened recently (kept in this browser only). */
export const MoreModels: React.FC<{ product: ProductConfig; current: ColorKey; locale: Locale; onOpen: (color: ColorKey) => void }> = ({ product, current, locale, onOpen }) => {
  const [recent, setRecent] = useState<ColorKey[]>([]);
  useEffect(() => {
    let saved: ColorKey[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(recentKey) ?? '[]');
      saved = Array.isArray(raw) ? raw.filter((key): key is ColorKey => product.colors.some((c) => c.key === key)) : [];
      localStorage.setItem(recentKey, JSON.stringify([current, ...saved.filter((key) => key !== current)].slice(0, 8)));
    } catch {}
    const others = saved.filter((key) => key !== current);
    queueMicrotask(() => setRecent(others));
  }, [current, product.colors]);

  const enabled = product.colors.filter((color) => color.enabled);
  const card = (key: ColorKey, testid: string) => {
    const color = enabled.find((c) => c.key === key);
    if (!color) return null;
    const image = color.images[0];
    const stock = Object.values(color.stockBySize).reduce((sum, n) => sum + n, 0);
    return (
      <li key={testid + key} className="shrink-0 w-[42%] sm:w-auto snap-start">
        <button type="button" onClick={() => { onOpen(key); window.scrollTo({ top: 0, behavior: 'smooth' }); }} data-testid={testid} className="w-full text-start group cursor-pointer">
          <span className="block aspect-square rounded-2xl overflow-hidden bg-white border border-[#E6DFCE]">
            {image && <img src={image.thumb ?? image.url} alt={`${pickText(product.title, locale)} · ${pickText(color.name, locale)}`} width={400} height={400} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
          </span>
          <span className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#141413]">
            <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: color.hex }} aria-hidden="true" />
            {pickText(color.name, locale)}
          </span>
          <span className="text-xs text-[#5C574F] tabular-nums">{stock > 0 ? `${studioPrice(product, key)} MAD` : copy.out[locale]}</span>
        </button>
      </li>
    );
  };
  const similar = enabled.map((c) => c.key).filter((key) => key !== current);
  const lists: [keyof typeof copy, ColorKey[], string][] = [['similar', similar, 'similar-model'], ['recent', recent.filter((key) => enabled.some((c) => c.key === key)), 'recent-model']];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {lists.filter(([, keys]) => keys.length).map(([label, keys, testid]) => (
        <section key={label} aria-labelledby={'more-' + label}>
          <h2 id={'more-' + label} className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase text-[#141413] mb-4">{copy[label][locale]}</h2>
          <ul className="flex sm:grid sm:grid-cols-4 gap-4 overflow-x-auto snap-x pb-2">{keys.slice(0, 4).map((key) => card(key, testid))}</ul>
        </section>
      ))}
    </div>
  );
};
