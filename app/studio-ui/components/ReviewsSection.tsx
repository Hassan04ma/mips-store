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
  const demo = !reviews.length && process.env.NEXT_PUBLIC_SITE_URL === 'https://mips-store-staging.mipsstore-ma.workers.dev';

  const examples = [
    ['Youssef · Casablanca',5,'جودة زوينة والصابو مريح بزاف، عجبني الفينيش ديالو.'],
    ['Mohamed · Agadir',5,'المنتوج زوين والخياطة متقونة، شكراً على الخدمة.'],
    ['Salma · Rabat',5,'Très belle qualité, confortable et élégant.'],
    ['Amine · Marrakech',4,'المقاس مناسب والتصميم زوين بزاف.'],
    ['Hamza · Tanger',5,'صابو خفيف ومريح فاللبسة اليومية.'],
    ['Sara · Fès',5,'Très satisfaite du modèle et de la finition.'],
  ] as const;
  const displayed = demo ? examples.map(([authorName,rating,comment],i)=>({id:'demo-'+i,authorName,rating,comment,colorKey:undefined})) : reviews;
  const demoLabel = locale === 'ar' ? 'نماذج افتراضية للمعاينة فقط — ليست تقييمات حقيقية' : locale === 'fr' ? 'Exemples fictifs pour la démonstration — pas de vrais avis clients' : 'Fictional preview examples — not actual customer reviews';

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-10 text-center">
        <h2 className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413]">
          {t.reviews.heading}
        </h2>
        <p className="text-sm text-[#5C574F] mt-1">{demo ? demoLabel : t.reviews.subheading}</p>
      </div>

      {!displayed.length && <p className="text-center text-sm text-[#5C574F] py-6">{locale === "ar" ? "لا توجد تقييمات معتمدة بعد" : locale === "fr" ? "Aucun avis client publié pour le moment." : "No published customer reviews yet."}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {displayed.slice(0, 6).map((rev) => {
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
              {demo && <p className="text-xs text-[#5C574F]">{demoLabel}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
};
