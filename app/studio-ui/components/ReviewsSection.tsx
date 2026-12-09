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

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  reviews,
  product,
  locale,
  t,
  onOpenProduct,
}) => {
  if (!reviews.length) return null;

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-10 text-center">
        <h2 className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413]">
          {t.reviews.heading}
        </h2>
        <p className="text-sm text-[#5C574F] mt-1">{t.reviews.subheading}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {reviews.slice(0, 6).map((rev) => {
          const color = product.colors.find((c) => c.key === rev.colorKey);
          return (
            <article
              key={rev.id}
              className="p-6 bg-white border border-[#E6DFCE] rounded-2xl shadow-sm flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-[#111111]" aria-label={`${rev.rating}/5`}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className={`w-4 h-4 ${idx < rev.rating ? "fill-[#B58B43] text-[#B58B43]" : "text-[#D5CFC3]"}`} />
                    ))}
                  </div>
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
                <p className="text-sm text-[#111111] leading-relaxed">{rev.comment}</p>
              </div>
              <div className="flex items-center gap-3 border-t border-[#E6DFCE] pt-4"><span aria-hidden="true" className="w-10 h-10 rounded-full bg-[#F1EBDF] flex items-center justify-center font-bold text-[#141413]">{rev.authorName.trim().charAt(0).toUpperCase()}</span><p className="text-sm font-semibold text-[#141413]">{rev.authorName}</p></div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
