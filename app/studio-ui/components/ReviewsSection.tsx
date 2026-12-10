import React from 'react';
import { Star } from 'lucide-react';
import { pickText, type ColorKey, type Locale, type ProductConfig, type ReviewItem } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface ReviewsSectionProps {
  reviews: ReviewItem[];
  product: ProductConfig;
  locale: Locale;
  t: Translations;
  onOpenProduct: (colorKey: ColorKey) => void;
}

const copy = {
  fr: { verified: 'Client vérifié', count: (n: number) => `${n} avis publiés`, empty: 'Aucun avis client publié pour le moment.', photo: 'Photo du client' },
  ar: { verified: 'زبون موثّق', count: (n: number) => `${n} تقييم منشور`, empty: 'لا توجد تقييمات معتمدة بعد.', photo: 'صورة الزبون' },
  en: { verified: 'Verified customer', count: (n: number) => `${n} published review${n === 1 ? '' : 's'}`, empty: 'No published customer reviews yet.', photo: 'Customer photo' },
} as const;

function Stars({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)}/5`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star key={idx} aria-hidden="true" className={`${size} ${idx < Math.round(value) ? 'fill-[#B58B43] text-[#B58B43]' : 'text-[#D5CFC3]'}`} />
      ))}
    </span>
  );
}

/** Approved reviews only (the loader filters on product_reviews.approved). */
export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ reviews, product, locale, t, onOpenProduct }) => {
  const text = copy[locale] ?? copy.fr;
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <section id="reviews" data-testid="home-reviews" className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-8 sm:mb-10 text-center space-y-2">
        <h2 className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413]">{t.reviews.heading}</h2>
        <p className="text-sm text-[#5C574F]">{t.reviews.subheading}</p>
        {reviews.length > 0 && (
          <div className="inline-flex items-center gap-2 pt-1">
            <Stars value={average} />
            <span className="text-sm font-bold text-[#141413] tabular-nums">{average.toFixed(1)}/5</span>
            <span className="text-xs text-[#5C574F]">· {text.count(reviews.length)}</span>
          </div>
        )}
      </div>

      {!reviews.length && <p className="text-center text-sm text-[#5C574F] py-6">{text.empty}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {reviews.slice(0, 6).map((rev) => {
          const color = product.colors.find((c) => c.key === rev.colorKey);
          const name = rev.authorName || text.verified;
          return (
            <article key={rev.id} className="p-5 sm:p-6 bg-white border border-[#E6DFCE] rounded-2xl shadow-sm flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Stars value={rev.rating} />
                  {color && (
                    <button
                      type="button"
                      onClick={() => onOpenProduct(color.key)}
                      className="text-xs font-medium text-[#5C574F] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                    >
                      {pickText(color.name, locale)}
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#111111] leading-relaxed whitespace-pre-line break-words">{rev.comment}</p>
                {rev.photoUrl && (
                  <img src={rev.photoUrl} alt={text.photo} loading="lazy" width={88} height={88} className="w-22 h-22 object-cover rounded-lg border border-[#E6DFCE]" />
                )}
              </div>
              <div className="flex items-center gap-3 border-t border-[#E6DFCE] pt-4">
                <span aria-hidden="true" className="w-10 h-10 rounded-full bg-[#F1EBDF] flex items-center justify-center font-bold text-[#141413]">
                  {name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141413] truncate">{name}</p>
                  <time dateTime={rev.createdAt} className="text-[11px] text-[#6E655A]">
                    {new Date(rev.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale === 'fr' ? 'fr-MA' : 'en-GB', { timeZone: 'Africa/Casablanca' })}
                  </time>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
