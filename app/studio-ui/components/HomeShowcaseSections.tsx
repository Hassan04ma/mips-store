import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  Footprints,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  pickText,
  type ColorKey,
  type EditorialOverrides,
  type Locale,
  type ProductConfig,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';
import type { AppRoute } from './Header';

interface HomeShowcaseProps {
  product: ProductConfig;
  locale: Locale;
  t: Translations;
  copy?: EditorialOverrides;
  onOpenProduct: (colorKey: ColorKey) => void;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

export const QuickConfigureSection: React.FC<HomeShowcaseProps> = ({
  product,
  locale,
  t,
  copy,
  onOpenProduct,
  onNavigate,
}) => {
  const enabledColors = product.colors.filter((c) => c.enabled);
  const [pickedColor, setPickedColor] = useState<ColorKey>(
    enabledColors[0]?.key || 'beige',
  );
  const activeColor =
    enabledColors.find((c) => c.key === pickedColor) || enabledColors[0];
  const isRtl = locale === 'ar';

  if (!activeColor) return null;

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Full-Bleed Studio Showcase Card */}
        <div className="lg:col-span-6 bg-white border border-[#E6DFCE] rounded-2xl overflow-hidden flex flex-col justify-between">
          <div className="relative flex-1 min-h-[320px] sm:min-h-[400px] overflow-hidden bg-[#F3EFE2]">
            <span className="absolute top-4 start-4 z-10 inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF8F1]/95 border border-[#E6DFCE] rounded-full text-[11px] font-semibold text-[#141413]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.cloneSections.quickBadge}</span>
            </span>

            <img
              loading="lazy"
              decoding="async"
              src={
                activeColor.images[0]?.url ||
                '/assets/real-studio/beige-sides.webp'
              }
              alt={`${pickText(product.title, locale)} - ${pickText(activeColor.name, locale)}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-300"
            />
          </div>

          <div className="border-t border-[#EAE2D6] px-6 py-4 space-y-1.5 bg-white">
            <p className="text-sm font-bold text-[#141413]">
              {t.cloneSections.quickCaptionTitle}
            </p>
            <p className="text-xs text-[#5C574F]">{t.cloneSections.quickCaptionSub}</p>
            <p className="text-[11px] text-[#7A7165] pt-1 font-medium">
              {t.cloneSections.quickCaptionMeta}
            </p>
          </div>
        </div>

        {/* Right Warm Stone Card (#F3EFE2 / --theme-surface) */}
        <div
          className="lg:col-span-6 border rounded-2xl p-6 sm:p-10 flex flex-col justify-between gap-6"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
        >
          <div className="space-y-4">
            <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A]">
              {t.brand}
            </p>
            <h2
              className={`font-condensed text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase [text-wrap:balance] ${
                isRtl ? 'leading-[1.16]' : 'leading-[1.02]'
              }`}
              style={{ color: 'var(--theme-ink)' }}
            >
              {(copy?.quickHeading && pickText(copy.quickHeading, locale)) || t.cloneSections.quickHeading}
            </h2>
            <p className="text-sm text-[#4A453E] max-w-md">
              {(copy?.quickDesc && pickText(copy.quickDesc, locale)) || t.cloneSections.quickDesc}
            </p>

            {/* Price Line */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-4 border-b border-[#DED6C3]">
              <div className="flex items-baseline gap-2.5">
                {product.compareAtMad > product.priceMad && (
                  <span className="text-sm text-[#7A7165] line-through tabular-nums">
                    {product.compareAtMad} {t.catalog.mad}
                  </span>
                )}
                <span className="text-3xl sm:text-4xl font-extrabold text-[#141413] tabular-nums">
                  {product.priceMad} {t.catalog.mad}
                </span>
                <span className="text-xs text-[#5C574F]">{t.cloneSections.quickPerPair}</span>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                <Truck className="w-4 h-4" />
                <span>{t.cloneSections.quickShippingNote}</span>
              </span>
            </div>

            {/* 2 Mini Trust Lines */}
            <div className="space-y-3 py-1">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E6DFCE] flex items-center justify-center shrink-0">
                  <Banknote className="w-4 h-4 text-[#141413]" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#141413]">{t.trust.codTitle}</p>
                  <p className="text-xs text-[#5C574F]">{t.trust.codDesc}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#E6DFCE] flex items-center justify-center shrink-0">
                  <RefreshCw className="w-4 h-4 text-[#141413]" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#141413]">{t.trust.exchangeTitle}</p>
                  <p className="text-xs text-[#5C574F]">{t.trust.exchangeDesc}</p>
                </div>
              </div>
            </div>

            {/* Interactive Swatches */}
            <div className="pt-2 space-y-2.5">
              <p className="text-xs font-semibold text-[#5C574F]">
                {t.cloneSections.quickChooseColor}:{' '}
                <span className="text-[#141413] font-bold">
                  {pickText(activeColor.name, locale)}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5" role="radiogroup" aria-label={t.pdp.colorLabel}>
                {enabledColors.map((color) => {
                  const selected = color.key === activeColor.key;
                  return (
                    <button
                      key={color.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={pickText(color.name, locale)}
                      onClick={() => setPickedColor(color.key)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-[#141413] ring-offset-[#F3EFE2]'
                          : 'border border-black/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex }}
                    >
                      {selected && (
                        <Check
                          className={`w-4 h-4 ${
                            color.key === 'beige' ? 'text-[#141413]' : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenProduct(activeColor.key)}
              style={{ backgroundColor: 'var(--theme-ink)' }}
              className="w-full py-3.5 px-6 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.cloneSections.quickChooseSize}</span>
              {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => onNavigate('contact', '/contact')}
                className="text-xs font-medium text-[#5C574F] hover:text-[#141413] underline underline-offset-4 cursor-pointer"
              >
                {t.cloneSections.quickHelpLink}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const MidBannerSection: React.FC<{
  locale: Locale;
  t: Translations;
  copy?: EditorialOverrides;
}> = ({ locale, t, copy }) => {
  const title =
    (copy?.midBannerTitle && pickText(copy.midBannerTitle, locale)) ||
    t.cloneSections.midTitle;
  const rawImg = copy?.midBannerImage;
  const imgUrl =
    rawImg && !rawImg.startsWith('/src/assets/images/')
      ? rawImg
      : '/assets/editorial/hero-duo-architectural.webp';

  return (
    <section className="relative h-52 sm:h-64 overflow-hidden bg-[#2A221C] flex items-center justify-center">
      <img
              loading="lazy"
              decoding="async"
        src={imgUrl}
        alt={title}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
      />
      <div className="absolute inset-0 bg-black/45" />
      <div className="relative z-10 text-center px-4">
        <p className="text-[11px] font-bold tracking-widest uppercase text-[#D9C7A8] mb-2">
          {t.brand}
        </p>
        <h2 className="font-condensed text-3xl sm:text-5xl font-extrabold uppercase text-white tracking-wide">
          {title}
        </h2>
      </div>
    </section>
  );
};

export const DetailsSplitSection: React.FC<
  Pick<HomeShowcaseProps, 'product' | 'locale' | 't' | 'copy' | 'onOpenProduct'>
> = ({ locale, t, copy, onOpenProduct }) => {
  const isRtl = locale === 'ar';
  const craftDetailUrl = '/assets/editorial/editorial-stitch-closeup.webp';
  const icons = [ShieldCheck, Footprints, Truck];
  const title =
    (copy?.detailsTitle && pickText(copy.detailsTitle, locale)) ||
    t.cloneSections.detailsTitle;
  const desc =
    (copy?.detailsDesc && pickText(copy.detailsDesc, locale)) ||
    t.cloneSections.detailsDesc;

  return (
    <section id="details-section" className="py-14 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6">
          <div
            className="relative aspect-[4/3] rounded-2xl overflow-hidden border shadow-sm"
            style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
          >
            <img
              loading="lazy"
              decoding="async"
              src={craftDetailUrl}
              alt={t.cloneSections.detailsCaption}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute bottom-4 inset-x-4 bg-white/92 backdrop-blur-xs border border-[#E6DFCE] rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-[#141413]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.cloneSections.detailsCaption}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A]">
            {t.cloneSections.detailsKicker}
          </p>
          <h2
            className={`font-condensed text-3xl sm:text-5xl font-extrabold uppercase [text-wrap:balance] ${
              isRtl ? 'leading-[1.16]' : 'leading-[1.02]'
            }`}
            style={{ color: 'var(--theme-ink)' }}
          >
            {title}
          </h2>
          <p className="text-sm sm:text-base text-[#4A453E] leading-relaxed">{desc}</p>

          <div className="space-y-4 pt-2">
            {t.cloneSections.detailsBullets.map((item, idx) => {
              const Icon = icons[idx % icons.length];
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <span className="w-9 h-9 rounded-lg bg-white border border-[#E6DFCE] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#141413]" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#141413]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#5C574F]">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3">
            <button
              type="button"
              onClick={() => onOpenProduct('beige')}
              style={{ backgroundColor: 'var(--theme-ink)' }}
              className="px-7 py-3.5 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{t.cloneSections.heroCta}</span>
              {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const AnglesGallerySection: React.FC<
  Pick<HomeShowcaseProps, 'product' | 't' | 'onOpenProduct'>
> = ({ product, t, onOpenProduct }) => {
  const beigeUrl =
    product.colors.find((c) => c.key === 'beige')?.images[0]?.url ||
    '/assets/real-studio/beige-sides.webp';
  const blackUrl =
    product.colors.find((c) => c.key === 'black')?.images[0]?.url ||
    '/assets/real-studio/black-sides.webp';
  const oliveUrl =
    product.colors.find((c) => c.key === 'olive')?.images[0]?.url ||
    '/assets/real-studio/olive-sides.webp';
  const greyUrl =
    product.colors.find((c) => c.key === 'grey')?.images[0]?.url ||
    '/assets/real-studio/grey-sides.webp';
  const brownUrl =
    product.colors.find((c) => c.key === 'brown')?.images[0]?.url ||
    '/assets/real-studio/brown-sides.webp';
  const buckleDetailUrl =
    product.colors.find((c) => c.key === 'beige')?.images[2]?.url ||
    '/assets/aistudio/detail-buckle_d6b3badc.webp';

  const angleCards: Array<{
    color: ColorKey;
    img: string;
    label: string;
  }> = [
    { color: 'beige', img: beigeUrl, label: t.cloneSections.anglesLabels[0] || 'Beige' },
    { color: 'black', img: blackUrl, label: t.cloneSections.anglesLabels[1] || 'Black' },
    { color: 'olive', img: oliveUrl, label: t.cloneSections.anglesLabels[2] || 'Olive' },
    { color: 'grey', img: greyUrl, label: t.cloneSections.anglesLabels[3] || 'Grey' },
    { color: 'brown', img: brownUrl, label: t.cloneSections.anglesLabels[4] || 'Brown' },
    { color: 'beige', img: buckleDetailUrl, label: t.cloneSections.anglesLabels[5] || 'Buckle Macro' },
  ];

  return (
    <section
      className="text-[#FAF8F1] py-14 sm:py-20 px-4 sm:px-6"
      style={{ backgroundColor: 'var(--theme-dark)' }}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <p className="text-[11px] font-bold tracking-widest uppercase text-[#9A948A]">
            {t.cloneSections.anglesKicker}
          </p>
          <h2 className="font-condensed text-3xl sm:text-5xl font-extrabold uppercase text-white">
            {t.cloneSections.anglesHeading}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {angleCards.map((card, i) => (
            <button
              key={`${card.color}-${i}`}
              type="button"
              onClick={() => onOpenProduct(card.color)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-[#211E1B] border border-white/10 text-start cursor-pointer"
            >
              <img
              loading="lazy"
              decoding="async"
                src={card.img}
                alt={card.label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 py-2.5">
                <p className="text-xs font-semibold text-white">{card.label}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export const EditorialDetailsAndAngles: React.FC<
  Pick<HomeShowcaseProps, 'product' | 'locale' | 't' | 'copy' | 'onOpenProduct'>
> = ({ product, locale, t, copy, onOpenProduct }) => (
  <>
    <MidBannerSection locale={locale} t={t} copy={copy} />
    <DetailsSplitSection
      product={product}
      locale={locale}
      t={t}
      copy={copy}
      onOpenProduct={onOpenProduct}
    />
    <AnglesGallerySection product={product} t={t} onOpenProduct={onOpenProduct} />
  </>
);

export const StepsGuideSection: React.FC<
  Pick<HomeShowcaseProps, 'product' | 't' | 'onOpenProduct'>
> = ({ product, t, onOpenProduct }) => {
  const heroPairImg =
    product.colors.find((c) => c.key === 'beige')?.images[0]?.url ||
    '/assets/real-studio/beige-sides.webp';

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="text-center space-y-2 mb-10">
        <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A]">
          {t.cloneSections.stepsKicker}
        </p>
        <h2
          className="font-condensed text-3xl sm:text-5xl font-extrabold uppercase"
          style={{ color: 'var(--theme-ink)' }}
        >
          {t.cloneSections.stepsHeading}
        </h2>
        <p className="text-sm text-[#5C574F]">{t.cloneSections.stepsSub}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-5">
          <div className="aspect-square rounded-2xl overflow-hidden bg-[#F3EFE2] border border-[#E6DFCE]">
            <img
              loading="lazy"
              decoding="async"
              src={heroPairImg}
              alt={t.cloneSections.stepsHeading}
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {t.cloneSections.stepsList.map((step, idx) => (
            <div
              key={step.title}
              className="flex items-start gap-4 pb-4 border-b border-[#E6DFCE] last:border-b-0 last:pb-0"
            >
              <span className="w-8 h-8 rounded-full border border-[#141413] text-[#141413] text-xs font-bold font-mono-num flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#141413]">{step.title}</h3>
                <p className="text-xs sm:text-sm text-[#5C574F] mt-0.5">{step.desc}</p>
              </div>
            </div>
          ))}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onOpenProduct('beige')}
              style={{ backgroundColor: 'var(--theme-ink)' }}
              className="w-full sm:w-auto px-8 py-3.5 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity cursor-pointer"
            >
              {t.cloneSections.heroCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const FaqSection: React.FC<
  Pick<HomeShowcaseProps, 'locale' | 't' | 'copy' | 'onNavigate'>
> = ({ locale, t, copy, onNavigate }) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const items =
    copy?.faqItems && copy.faqItems.length > 0
      ? copy.faqItems.map((it) => ({ q: pickText(it.q, locale), a: pickText(it.a, locale) }))
      : t.cloneSections.faqItems;

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <div className="text-center space-y-2 mb-10">
        <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A]">
          {t.cloneSections.faqKicker}
        </p>
        <h2
          className="font-condensed text-3xl sm:text-5xl font-extrabold uppercase leading-tight"
          style={{ color: 'var(--theme-ink)' }}
        >
          <span>{t.cloneSections.faqHeadingLine1}</span>
          <br />
          <span className="italic font-normal text-[#5C574F]">
            {t.cloneSections.faqHeadingLine2}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('contact', '/contact')}
          className="text-xs font-semibold text-[#141413] underline underline-offset-4 cursor-pointer"
        >
          {t.cloneSections.faqContactLink}
        </button>
      </div>

      <div className="bg-white border border-[#E6DFCE] rounded-2xl divide-y divide-[#EAE2D6] overflow-hidden">
        {items.map((item, idx) => {
          const isOpen = openFaqIdx === idx;
          return (
            <div key={`${item.q}-${idx}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start hover:bg-[#FAF8F1] transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold text-[#141413]">{item.q}</span>
                <span className="text-[#5C574F] shrink-0">
                  {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </span>
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-4 text-xs sm:text-sm text-[#5C574F] leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const StepsAndFaqSection: React.FC<
  Pick<HomeShowcaseProps, 'product' | 'locale' | 't' | 'copy' | 'onOpenProduct' | 'onNavigate'>
> = ({ product, locale, t, copy, onOpenProduct, onNavigate }) => (
  <>
    <StepsGuideSection product={product} t={t} onOpenProduct={onOpenProduct} />
    <FaqSection locale={locale} t={t} copy={copy} onNavigate={onNavigate} />
  </>
);
