import React, { useEffect, useState } from 'react';
import { Banknote, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { pickText, type ColorKey, type HeroSlide, type Locale } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface HeroSliderProps {
  slides: HeroSlide[];
  locale: Locale;
  t: Translations;
  priceMad: number;
  compareAtMad: number;
  onSelectColorAndView: (color?: ColorKey) => void;
  showHero?: boolean;
  showTrustStrip?: boolean;
}

export const HeroSlider: React.FC<HeroSliderProps> = ({
  slides,
  locale,
  t,
  priceMad,
  compareAtMad,
  onSelectColorAndView,
  showHero = true,
  showTrustStrip = true,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeSlides = slides.length > 0 ? slides : [];
  const currentIdx = activeIndex % Math.max(1, safeSlides.length);

  useEffect(() => {
    if (safeSlides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [safeSlides.length, paused]);

  if (!safeSlides.length) return null;

  const currentSlide = safeSlides[currentIdx];
  const isRtl = locale === 'ar';

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % safeSlides.length);
  };

  return (
    <>
      {showHero && (
      <section
        aria-roledescription="carousel"
        aria-label={t.brand}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative overflow-hidden"
        style={{ backgroundColor: 'var(--theme-surface)' }}
      >
        {/* Mobile stacked above-the-fold layout matching birkenstep.ma mobile */}
        <div className="md:hidden" style={{ backgroundColor: 'var(--theme-surface)' }}>
          <div className="px-5 pt-7 pb-6 space-y-4">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-[#5C574F]">
              {t.catalog.kicker} · {t.catalog.colorsCount}
            </p>
            <h1
              className={`font-condensed text-4xl font-extrabold uppercase ${
                isRtl ? 'leading-[1.16]' : 'leading-[1.02]'
              }`}
              style={{ color: 'var(--theme-ink)' }}
            >
              {pickText(currentSlide.title, locale)}
            </h1>
            <p className="text-sm text-[#4A453E] leading-relaxed">
              {pickText(currentSlide.subtitle, locale)}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {compareAtMad > priceMad && (
                <span className="text-sm text-[#7A7165] line-through tabular-nums">
                  {compareAtMad} {t.catalog.mad}
                </span>
              )}
              <span
                className="text-2xl font-extrabold tabular-nums"
                style={{ color: 'var(--theme-ink)' }}
              >
                {priceMad} {t.catalog.mad}
              </span>
              <span className="h-4 w-px bg-[#D8CEBA]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#4A453E]">{t.trust.codTitle}</span>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onSelectColorAndView(currentSlide.targetColor)}
                style={{ backgroundColor: 'var(--theme-ink)' }}
                className="px-7 py-3 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity cursor-pointer"
              >
                {pickText(currentSlide.ctaLabel, locale) || t.cloneSections.heroCta}
              </button>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3EFE2]">
            {safeSlides.map((slide, idx) => {
              const isActive = idx === currentIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => onSelectColorAndView(slide.targetColor)}
                  aria-label={pickText(slide.title, locale)}
                  className={`absolute inset-0 w-full h-full cursor-pointer transition-all duration-700 ${
                    isActive ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-[1.03] z-0 pointer-events-none'
                  }`}
                >
                  <img
                    src={slide.mobileImage||slide.image}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    decoding="async"
                    width={1376}
                    height={768}
                    style={slide.mobilePosition?{objectPosition:slide.mobilePosition}:undefined}
                    alt={pickText(slide.title, locale)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                </button>
              );
            })}
            {safeSlides.length > 1 && (
              <div
                className="absolute bottom-3 inset-x-0 z-20 flex items-center justify-center gap-2"
                role="tablist"
                aria-label="Slide indicators"
              >
                {safeSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === currentIdx}
                    aria-label={pickText(slide.title, locale)}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === currentIdx ? 'w-6 bg-[#141413]' : 'w-2 bg-white/85'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop asymmetric 5/7 editorial split optimized for wide 16:9 wearing & studio slides */}
        <div className="hidden md:block">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 lg:py-14 grid grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="col-span-5 space-y-5">
              <div className="flex items-center gap-3">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#5C574F]">
                  {t.catalog.kicker} · {t.catalog.colorsCount}
                </p>
              </div>

              <h1
                className={`font-condensed text-4xl lg:text-6xl font-extrabold uppercase [text-wrap:balance] ${
                  isRtl ? 'leading-[1.16]' : 'leading-[0.98]'
                }`}
                style={{ color: 'var(--theme-ink)' }}
              >
                {pickText(currentSlide.title, locale)}
              </h1>

              <p className="text-sm lg:text-base text-[#3D3933] leading-relaxed max-w-md">
                {pickText(currentSlide.subtitle, locale)}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                {compareAtMad > priceMad && (
                  <span className="text-base text-[#7A7165] line-through tabular-nums">
                    {compareAtMad} {t.catalog.mad}
                  </span>
                )}
                <span
                  className="text-3xl font-extrabold tabular-nums"
                  style={{ color: 'var(--theme-ink)' }}
                >
                  {priceMad} {t.catalog.mad}
                </span>
                <span className="h-5 w-px bg-[#CFC5B2]" aria-hidden="true" />
                <span className="text-sm font-medium text-[#3D3933]">{t.trust.codTitle}</span>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSelectColorAndView(currentSlide.targetColor)}
                  style={{ backgroundColor: 'var(--theme-ink)' }}
                  className="px-8 py-3.5 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 transition-opacity cursor-pointer"
                >
                  {pickText(currentSlide.ctaLabel, locale) || t.cloneSections.heroCta}
                </button>
                {safeSlides.length > 1 && (
                  <span className="text-xs font-mono-num font-semibold text-[#6E655A] tabular-nums">
                    {String(currentIdx + 1).padStart(2, '0')} / {String(safeSlides.length).padStart(2, '0')}
                  </span>
                )}
              </div>
            </div>

            <div className="col-span-7">
              <div className="relative aspect-[16/10] w-full mx-auto rounded-2xl overflow-hidden border border-[#E6DFCE] bg-[#F3EFE2] shadow-md">
                {safeSlides.map((slide, idx) => {
                  const isActive = idx === currentIdx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      aria-hidden={!isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => onSelectColorAndView(slide.targetColor)}
                      className={`absolute inset-0 w-full h-full cursor-pointer transition-all duration-700 ease-out ${
                        isActive ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-[1.02] z-0 pointer-events-none'
                      }`}
                    >
                      <img
                        src={slide.image}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        fetchPriority={idx === 0 ? 'high' : 'low'}
                        decoding="async"
                        width={1376}
                        height={768}
                        alt={pickText(slide.title, locale)}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                    </button>
                  );
                })}

                {safeSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={isRtl ? goNext : goPrev}
                      aria-label="Previous slide"
                      className="absolute start-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 text-[#141413] flex items-center justify-center shadow-sm hover:bg-white transition-colors cursor-pointer"
                    >
                      {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={isRtl ? goPrev : goNext}
                      aria-label="Next slide"
                      className="absolute end-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 text-[#141413] flex items-center justify-center shadow-sm hover:bg-white transition-colors cursor-pointer"
                    >
                      {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>

                    <div
                      className="absolute bottom-3.5 inset-x-0 z-20 flex items-center justify-center gap-2"
                      role="tablist"
                      aria-label="Slide indicators"
                    >
                      {safeSlides.map((slide, idx) => {
                        const active = idx === currentIdx;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={pickText(slide.title, locale)}
                            onClick={() => setActiveIndex(idx)}
                            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                              active ? 'w-7 bg-[#141413]' : 'w-2 bg-white/85 hover:bg-white'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* 4-Column Horizontal Value Strip directly matching birkenstep.ma */}
      {showTrustStrip && (
      <section
        aria-label="Store advantages"
        className="border-b"
        style={{ backgroundColor: 'var(--theme-canvas)', borderColor: 'var(--theme-border)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#141413] shrink-0" strokeWidth={1.6} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#141413]">{t.trust.stitchTitle}</p>
              <p className="text-[11px] sm:text-xs text-[#5C574F]">{t.trust.stitchDesc}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Truck className="w-6 h-6 text-[#141413] shrink-0" strokeWidth={1.6} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#141413]">{t.trust.deliveryTitle}</p>
              <p className="text-[11px] sm:text-xs text-[#5C574F]">{t.trust.deliveryDesc}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <RefreshCw className="w-6 h-6 text-[#141413] shrink-0" strokeWidth={1.6} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#141413]">{t.trust.exchangeTitle}</p>
              <p className="text-[11px] sm:text-xs text-[#5C574F]">{t.trust.exchangeDesc}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Banknote className="w-6 h-6 text-[#141413] shrink-0" strokeWidth={1.6} />
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#141413]">{t.trust.codTitle}</p>
              <p className="text-[11px] sm:text-xs text-[#5C574F]">{t.trust.codDesc}</p>
            </div>
          </div>
        </div>
      </section>
      )}
    </>
  );
};
