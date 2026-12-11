'use client';
import React, { useRef } from 'react';
import { BadgeCheck, ChevronLeft, ChevronRight, MapPin, Star } from 'lucide-react';
import { pickText, type ColorKey, type Locale, type ProductConfig, type ReviewItem } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface ReviewsSectionProps {
  reviews: ReviewItem[];
  product: ProductConfig;
  locale: Locale;
  /** Kept for API compatibility with the other home sections. */
  t?: Translations;
  onOpenProduct: (colorKey: ColorKey) => void;
  /** Used on product pages: the section id must not clash with the product's own reviews. */
  id?: string;
}

const copy = {
  fr: {
    title: 'Ils nous font confiance', subtitle: 'Avis de nos clients au Maroc sur le confort, les finitions et la livraison.',
    verified: 'Achat vérifié', count: (n: number) => `${n} avis`, empty: 'Les premiers avis de nos clients apparaîtront ici après validation.',
    photo: 'Produit reçu', demo: 'Exemple — aperçu uniquement', demoNote: 'Avis d’exemple visibles uniquement sur l’aperçu, jamais sur mipsstore.com.',
    prev: 'Avis précédents', next: 'Avis suivants', see: 'Voir le modèle',
  },
  ar: {
    title: 'آراء زبنائنا', subtitle: 'آراء زبنائنا في المغرب حول الراحة والتشطيب والتوصيل.',
    verified: 'شراء موثّق', count: (n: number) => `${n} تقييم`, empty: 'ستظهر هنا أولى تقييمات زبنائنا بعد المراجعة.',
    photo: 'المنتج المستلم', demo: 'مثال — للمعاينة فقط', demoNote: 'تقييمات تجريبية تظهر في المعاينة فقط ولا تظهر أبداً على mipsstore.com.',
    prev: 'التقييمات السابقة', next: 'التقييمات التالية', see: 'شاهد الموديل',
  },
  en: {
    title: 'They trust us', subtitle: 'Reviews from our customers across Morocco on comfort, finish and delivery.',
    verified: 'Verified purchase', count: (n: number) => `${n} review${n === 1 ? '' : 's'}`, empty: 'Our customers’ first reviews will appear here once approved.',
    photo: 'Product received', demo: 'Sample — preview only', demoNote: 'Sample reviews shown on the preview only, never on mipsstore.com.',
    prev: 'Previous reviews', next: 'Next reviews', see: 'See the model',
  },
} as const;

function Stars({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value.toFixed(1)}/5`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star key={idx} aria-hidden="true" className={`${size} ${idx < Math.round(value) ? 'fill-[#B58B43] text-[#B58B43]' : 'text-[#D5CFC3]'}`} />
      ))}
    </span>
  );
}

/** "Ils nous font confiance": approved reviews (plus labelled samples on preview hosts only), as a swipeable slider. */
export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ reviews, product, locale, onOpenProduct, id = 'reviews' }) => {
  const text = copy[locale] ?? copy.fr;
  const track = useRef<HTMLDivElement>(null);
  const real = reviews.filter((r) => !r.demo);
  const average = real.length ? real.reduce((sum, r) => sum + r.rating, 0) / real.length : 0;
  const scroll = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: direction * (rtl ? -1 : 1) * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <section id={id} data-testid="home-reviews" aria-labelledby={id + '-title'} className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-2">
          <h2 id={id + '-title'} className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413]">{text.title}</h2>
          <p className="text-sm text-[#5C574F] max-w-xl">{text.subtitle}</p>
          {real.length > 0 && (
            <div className="inline-flex items-center gap-2 pt-1" data-testid="reviews-average">
              <Stars value={average} />
              <span className="text-sm font-bold text-[#141413] tabular-nums">{average.toFixed(1)}/5</span>
              <span className="text-xs text-[#5C574F]">· {text.count(real.length)}</span>
            </div>
          )}
        </div>
        {reviews.length > 1 && (
          <div className="flex gap-2 self-start sm:self-auto">
            <button type="button" onClick={() => scroll(-1)} aria-label={text.prev} className="w-10 h-10 rounded-full border border-[#141413] grid place-items-center hover:bg-[#141413] hover:text-white transition-colors cursor-pointer">
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label={text.next} className="w-10 h-10 rounded-full border border-[#141413] grid place-items-center hover:bg-[#141413] hover:text-white transition-colors cursor-pointer">
              <ChevronRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {!reviews.length && <p className="text-center text-sm text-[#5C574F] py-6 border border-dashed border-[#DED4C4] rounded-2xl">{text.empty}</p>}
      {reviews.some((r) => r.demo) && <p className="text-xs text-[#9A5B14] mb-3" data-testid="reviews-demo-note">⚠ {text.demoNote}</p>}

      <div ref={track} data-testid="reviews-slider" className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory pb-3 [scrollbar-width:thin]" tabIndex={0} aria-label={text.title}>
        {reviews.slice(0, 12).map((rev) => {
          const color = product.colors.find((c) => c.key === rev.colorKey);
          const name = rev.authorName || (locale === 'ar' ? 'زبون MIPS' : 'Client MIPS');
          return (
            <article key={rev.id} data-testid={rev.demo ? 'review-demo' : 'review-card'} className="snap-start shrink-0 w-[85%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] p-5 sm:p-6 bg-white border border-[#E6DFCE] rounded-2xl shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <Stars value={rev.rating} />
                {rev.demo ? (
                  <span className="text-[10px] font-bold uppercase tracking-wide bg-[#FDF1DE] text-[#9A5B14] px-2 py-1 rounded-full">{text.demo}</span>
                ) : rev.verified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2F6B3A] bg-[#EAF4EA] px-2 py-1 rounded-full" data-testid="review-verified">
                    <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />{text.verified}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-[#111111] leading-relaxed whitespace-pre-line break-words flex-1">“{rev.comment}”</p>
              {rev.photoUrl && (
                <img src={rev.photoUrl} alt={`${text.photo} · ${color ? pickText(color.name, locale) : ''}`} loading="lazy" width={96} height={96} className="w-24 h-24 object-cover rounded-xl border border-[#E6DFCE] bg-white" />
              )}
              <div className="flex items-center gap-3 border-t border-[#E6DFCE] pt-4">
                <span aria-hidden="true" className="w-10 h-10 rounded-full bg-[#F1EBDF] flex items-center justify-center font-bold text-[#141413] shrink-0">
                  {name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#141413] truncate">{name}</p>
                  <p className="text-[11px] text-[#6E655A] flex flex-wrap items-center gap-x-2">
                    {rev.city && <span className="inline-flex items-center gap-0.5"><MapPin className="w-3 h-3" aria-hidden="true" />{rev.city}</span>}
                    <time dateTime={rev.createdAt}>
                      {new Date(rev.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale === 'fr' ? 'fr-MA' : 'en-GB', { timeZone: 'Africa/Casablanca', day: 'numeric', month: 'long', year: 'numeric' })}
                    </time>
                  </p>
                </div>
                {color && (
                  <button type="button" onClick={() => onOpenProduct(color.key)} className="text-xs font-medium text-[#5C574F] hover:text-[#111111] underline underline-offset-4 cursor-pointer shrink-0" aria-label={`${text.see} ${pickText(color.name, locale)}`}>
                    {pickText(color.name, locale)}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
