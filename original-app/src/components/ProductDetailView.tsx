import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  clampQuantity,
  getEffectiveMaxQuantity,
  getVariantStock,
  pickText,
  type CartItemInput,
  type ColorKey,
  type Locale,
  type ProductAngleImage,
  type ProductConfig,
  type ReviewItem,
} from '../shared/commerce';
import type { Translations } from '../shared/i18n';

interface ProductDetailViewProps {
  product: ProductConfig;
  selectedColor: ColorKey;
  onSelectColor: (color: ColorKey) => void;
  locale: Locale;
  t: Translations;
  wishlist: ColorKey[];
  onToggleWishlist: (colorKey: ColorKey) => void;
  reviews: ReviewItem[];
  onReviewSubmitted: () => Promise<void>;
  onBackHome: () => void;
  onAddToCart: (item: CartItemInput) => void;
  onOrderNow: (item: CartItemInput) => void;
}

function getAngleTransformClass(preset?: ProductAngleImage['cropPreset']): string {
  switch (preset) {
    case 'stitching':
      return 'scale-[1.36] origin-[52%_68%]';
    case 'buckle':
      return 'scale-[1.4] origin-[42%_42%]';
    case 'cork':
      return 'scale-[1.36] origin-[24%_64%]';
    case 'mirror':
      return '-scale-x-100 origin-center';
    default:
      return 'scale-100 origin-center';
  }
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  selectedColor,
  onSelectColor,
  locale,
  t,
  wishlist,
  onToggleWishlist,
  reviews,
  onReviewSubmitted,
  onBackHome,
  onAddToCart,
  onOrderNow,
}) => {
  const enabledColors = useMemo(
    () => product.colors.filter((c) => c.enabled),
    [product.colors],
  );

  const activeColor =
    enabledColors.find((c) => c.key === selectedColor) || enabledColors[0] || product.colors[0];

  const firstAvailableSize = useMemo(() => {
    return (
      product.sizes.find((s) => getVariantStock(product, activeColor.key, s) > 0) ||
      product.sizes[0] ||
      '40'
    );
  }, [product, activeColor.key]);

  const [selectedSize, setSelectedSize] = useState<string>(firstAvailableSize);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<number | null>(0);

  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxScale, setLightboxScale] = useState<1 | 2>(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSent, setReviewSent] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    const currentStock = getVariantStock(product, activeColor.key, selectedSize);
    if (currentStock <= 0) {
      setSelectedSize(firstAvailableSize);
    }
  }, [activeColor.key, firstAvailableSize, product, selectedSize]);

  const variantStock = getVariantStock(product, activeColor.key, selectedSize);
  const maxAllowed = getEffectiveMaxQuantity(product, activeColor.key, selectedSize);

  useEffect(() => {
    if (maxAllowed <= 0) {
      setQuantity(1);
    } else {
      setQuantity((q) => clampQuantity(q, maxAllowed));
    }
  }, [maxAllowed]);

  const images = activeColor.images.length
    ? activeColor.images
    : [
        {
          url: '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png',
          label: { ar: 'الصابو', fr: 'Sabot', en: 'Clog' },
          cropPreset: 'full' as const,
        },
      ];
  const currentImg = images[activeImageIdx % images.length];
  const inWishlist = wishlist.includes(activeColor.key);

  const colorReviews = useMemo(
    () => reviews.filter((r) => r.colorKey === activeColor.key),
    [reviews, activeColor.key],
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const handleAdd = () => {
    if (maxAllowed <= 0) return;
    onAddToCart({
      colorKey: activeColor.key,
      size: selectedSize,
      quantity: clampQuantity(quantity, maxAllowed),
    });
    setAddedToast(true);
    window.setTimeout(() => setAddedToast(false), 2000);
  };

  const handleOrder = () => {
    if (maxAllowed <= 0) return;
    onOrderNow({
      colorKey: activeColor.key,
      size: selectedSize,
      quantity: clampQuantity(quantity, maxAllowed),
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewName.trim().length < 2 || reviewComment.trim().length < 4) return;
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        colorKey: activeColor.key,
        authorName: reviewName.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
      }),
    });
    if (res.ok) {
      setReviewName('');
      setReviewComment('');
      setReviewSent(true);
      await onReviewSubmitted();
      window.setTimeout(() => setReviewSent(false), 3000);
    }
  };

  const displayQty = maxAllowed <= 0 ? 1 : quantity;
  const totalMad = product.priceMad * displayQty;
  const compareTotalMad = product.compareAtMad * displayQty;

  return (
    <section className="py-6 sm:py-10 px-4 sm:px-6 max-w-7xl mx-auto pb-28 md:pb-14 space-y-12">
      {/* Breadcrumb matching birkenstep.ma */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#6E655A]">
        <button
          type="button"
          onClick={onBackHome}
          className="hover:text-[#141413] underline-offset-4 hover:underline cursor-pointer"
        >
          {t.nav.catalog}
        </button>
        <span>/</span>
        <span className="font-semibold text-[#141413]">
          {pickText(product.title, locale)} · {pickText(activeColor.name, locale)}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Gallery Card + Thumbnails */}
        <div className="lg:col-span-6 space-y-3.5 lg:sticky lg:top-24">
          <div
            onMouseEnter={() => setHoverZoom(true)}
            onMouseLeave={() => setHoverZoom(false)}
            onMouseMove={handleMouseMove}
            onClick={() => {
              setLightboxScale(1);
              setLightboxOpen(true);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
            aria-label={t.pdp.zoomHint}
            className="relative aspect-square w-full bg-[#F3EFE2] border border-[#E6DFCE] rounded-2xl overflow-hidden cursor-zoom-in group"
          >
            <img
              src={currentImg.url}
              alt={`${pickText(product.title, locale)} - ${pickText(activeColor.name, locale)} - ${pickText(currentImg.label, locale)}`}
              referrerPolicy="no-referrer"
              style={
                hoverZoom
                  ? {
                      transform:
                        currentImg.cropPreset === 'mirror' ? 'scaleX(-2.1) scaleY(2.1)' : 'scale(2.1)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
              className={`w-full h-full object-cover transition-transform duration-200 ${
                !hoverZoom ? getAngleTransformClass(currentImg.cropPreset) : ''
              }`}
            />

            <div className="absolute bottom-3 end-3 bg-[#FAF8F1]/92 backdrop-blur-xs text-[#141413] text-xs font-medium px-3 py-1.5 rounded-full border border-[#E6DFCE] inline-flex items-center gap-1.5 pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{t.pdp.zoomHint}</span>
            </div>
          </div>

          <div
            className={`grid gap-2 sm:gap-2.5 ${
              images.length >= 5 ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {images.map((img, idx) => {
              const active = idx === activeImageIdx % images.length;
              return (
                <button
                  key={`${activeColor.key}-angle-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={pickText(img.label, locale)}
                  aria-pressed={active}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-[#F3EFE2] ${
                    active ? 'border-[#141413]' : 'border-[#E6DFCE] hover:border-[#C9B79C]'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={pickText(img.label, locale)}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${getAngleTransformClass(img.cropPreset)}`}
                  />
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#6E655A] text-center">
            {pickText(currentImg.label, locale)} · {t.pdp.stitchingBadge}
          </p>
        </div>

        {/* Right Purchase Column matching birkenstep.ma */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest uppercase text-[#6E655A]">
                <ShieldCheck className="w-4 h-4 text-[#141413]" />
                <span>
                  {t.brand} · {pickText(product.subtitle, locale)}
                </span>
              </p>
              <h1 className="font-condensed text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase text-[#141413] leading-[1.02]">
                {pickText(product.title, locale)}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onToggleWishlist(activeColor.key)}
              aria-label={inWishlist ? t.catalog.removeWishlist : t.catalog.addWishlist}
              aria-pressed={inWishlist}
              className="p-2.5 rounded-full bg-white border border-[#E6DFCE] hover:border-[#141413] transition-colors shrink-0 cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${inWishlist ? 'fill-[#141413] text-[#141413]' : 'text-[#5C574F]'}`}
              />
            </button>
          </div>

          {/* Warm Sand Price Highlight Box (#F3EFE2) */}
          <div className="bg-[#F3EFE2] border border-[#E6DFCE] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              {product.compareAtMad > product.priceMad && (
                <span className="text-sm text-[#7A7165] line-through tabular-nums">
                  {product.compareAtMad} {t.catalog.mad}
                </span>
              )}
              <span className="text-3xl font-extrabold text-[#141413] tabular-nums">
                {product.priceMad} {t.catalog.mad}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
              <Truck className="w-4 h-4" />
              <span>{t.cloneSections.quickShippingNote}</span>
            </span>
          </div>

          {/* Description & Bullets */}
          <div className="space-y-3 text-sm text-[#3D3933] leading-relaxed">
            <p>{pickText(product.description, locale)}</p>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#4A453E] list-disc ps-5">
              <li>{t.pdp.specUpper}</li>
              <li>{t.pdp.specSole}</li>
              <li>{t.pdp.specStitching}</li>
              <li>{t.pdp.specBuckle}</li>
            </ul>
          </div>

          {/* 3-Column Trust Row */}
          <div className="grid grid-cols-3 gap-2 py-3.5 border-y border-[#E6DFCE] text-[11px] sm:text-xs font-semibold text-[#141413]">
            <div className="flex items-center gap-2">
              <Banknote className="w-4 h-4 shrink-0" />
              <span>{t.trust.codTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 shrink-0" />
              <span>{t.trust.deliveryTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>{t.trust.exchangeTitle}</span>
            </div>
          </div>

          {/* Circular Color Swatches */}
          <div className="space-y-2.5">
            <p className="text-xs sm:text-sm font-semibold text-[#141413]">
              {t.pdp.colorLabel}:{' '}
              <span className="font-normal text-[#5C574F]">
                {pickText(activeColor.name, locale)}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label={t.pdp.colorLabel}>
              {enabledColors.map((color) => {
                const selected = color.key === activeColor.key;
                return (
                  <button
                    key={color.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={pickText(color.name, locale)}
                    onClick={() => onSelectColor(color.key)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-[#141413] ring-offset-[#FAF8F1]'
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

          {/* EU Size Grid + Size Guide */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-semibold text-[#141413]">
                {t.pdp.sizeLabel}: <span className="tabular-nums font-bold">{selectedSize}</span>
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] underline underline-offset-4 cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>{t.pdp.openSizeGuide}</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={t.pdp.sizeLabel}>
              {product.sizes.map((size) => {
                const stock = getVariantStock(product, activeColor.key, size);
                const available = stock > 0;
                const selected = size === selectedSize;

                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!available}
                    onClick={() => setSelectedSize(size)}
                    className={`h-11 rounded-full border text-sm font-bold tabular-nums transition-colors ${
                      !available
                        ? 'border-[#E6DFCE] bg-[#F3EFE2] text-[#B5AEA4] line-through cursor-not-allowed'
                        : selected
                          ? 'border-[#141413] bg-[#141413] text-white cursor-pointer'
                          : 'border-[#D8CEBA] bg-white text-[#141413] hover:border-[#141413] cursor-pointer'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[#5C574F] tabular-nums">
              {variantStock > 0
                ? `${t.pdp.stockAvailable} ${variantStock} · ${t.pdp.maxAllowedHint} ${maxAllowed}`
                : t.pdp.outOfStockVariant}
            </p>
          </div>

          {/* Quantity & Live Total Box matching birkenstep.ma */}
          <div className="bg-white border border-[#E6DFCE] rounded-xl px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#5C574F]">{t.pdp.quantityLabel}</span>
              <div className="inline-flex items-center border border-[#D8CEBA] rounded-full bg-[#FAF8F1]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={maxAllowed <= 0 || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center text-[#141413] disabled:text-[#BDB6AC] cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span
                  data-testid="pdp-quantity"
                  className="w-8 text-center text-sm font-bold tabular-nums text-[#141413]"
                >
                  {maxAllowed <= 0 ? 0 : quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={maxAllowed <= 0 || quantity >= maxAllowed}
                  onClick={() => setQuantity((q) => Math.min(maxAllowed, q + 1))}
                  className="w-9 h-9 flex items-center justify-center text-[#141413] disabled:text-[#BDB6AC] cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="text-end">
              <span className="block text-[11px] text-[#6E655A]">{t.cloneSections.pdpTotalLabel}</span>
              <div className="flex items-baseline gap-2">
                {compareTotalMad > totalMad && (
                  <span className="text-xs text-[#8A8277] line-through tabular-nums">
                    {compareTotalMad} {t.catalog.mad}
                  </span>
                )}
                <span className="text-lg font-extrabold text-[#141413] tabular-nums">
                  {totalMad} {t.catalog.mad}
                </span>
              </div>
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={maxAllowed <= 0}
              onClick={handleOrder}
              style={{ backgroundColor: maxAllowed <= 0 ? '#BDB6AC' : 'var(--theme-ink)' }}
              className="w-full py-4 px-6 text-[#FAF8F1] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:opacity-90 disabled:cursor-not-allowed transition-opacity cursor-pointer"
            >
              {t.pdp.orderNow} · {totalMad} {t.catalog.mad}
            </button>

            <button
              type="button"
              disabled={maxAllowed <= 0}
              onClick={handleAdd}
              className="w-full py-3.5 px-6 bg-white border border-[#141413] text-[#141413] text-xs font-bold uppercase tracking-wider theme-cta-radius hover:bg-[#F3EFE2] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {addedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{t.pdp.addedFeedback}</span>
                </>
              ) : (
                <span>{t.pdp.addToCart}</span>
              )}
            </button>
          </div>

          <p className="text-xs text-[#5C574F] leading-relaxed">
            {t.pdp.codNote} · {t.pdp.freeDeliveryNote}
          </p>

          {/* 5 Expandable Detail Accordions matching birkenstep.ma */}
          <div className="bg-white border border-[#E6DFCE] rounded-xl divide-y divide-[#EAE2D6] overflow-hidden">
            {t.cloneSections.pdpAccordions.map((acc, idx) => {
              const isOpen = openAccordion === idx;
              return (
                <div key={acc.title}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenAccordion(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start hover:bg-[#FAF8F1] transition-colors cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#141413]">
                      {acc.title}
                    </span>
                    <span className="text-[#5C574F] shrink-0">
                      {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-xs text-[#5C574F] leading-relaxed">
                      {acc.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Color-specific Customer Reviews & Submit Form */}
      <div className="pt-10 border-t border-[#E6DFCE] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase text-[#141413]">
            {t.reviews.heading} · {pickText(activeColor.name, locale)}
          </h2>
          {colorReviews.length === 0 ? (
            <p className="text-sm text-[#5C574F]">{t.reviews.noReviews}</p>
          ) : (
            <div className="space-y-3">
              {colorReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-white border border-[#E6DFCE] rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#141413]">{rev.authorName}</span>
                    <span className="font-mono-num text-[#141413]">{rev.rating}/5</span>
                  </div>
                  <p className="text-sm text-[#4A453E]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 bg-white border border-[#E6DFCE] rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-[#141413]">{t.reviews.writeReview}</h3>
          <div>
            <label htmlFor="pdp-rev-name" className="block text-xs font-medium mb-1">
              {t.reviews.yourName}
            </label>
            <input
              id="pdp-rev-name"
              type="text"
              required
              minLength={2}
              value={reviewName}
              onChange={(e) => setReviewName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pdp-rev-rating" className="block text-xs font-medium mb-1">
              {t.reviews.rating}
            </label>
            <select
              id="pdp-rev-rating"
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pdp-rev-comment" className="block text-xs font-medium mb-1">
              {t.reviews.comment}
            </label>
            <textarea
              id="pdp-rev-comment"
              required
              minLength={4}
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md"
            />
          </div>
          {reviewSent && (
            <p className="text-xs font-semibold text-[#141413]">{t.reviews.submittedNotice}</p>
          )}
          <button
            type="submit"
            className="w-full py-2.5 bg-[#141413] text-white text-xs font-bold uppercase tracking-wider rounded-full cursor-pointer"
          >
            {t.reviews.submit}
          </button>
        </form>
      </div>

      {/* Mobile Sticky Bottom Buy Bar matching birkenstep.ma */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF8F1]/95 backdrop-blur-sm border-t border-[#E6DFCE] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {compareTotalMad > totalMad && (
            <p className="text-[10px] text-[#8A8277] line-through tabular-nums">
              {compareTotalMad} {t.catalog.mad}
            </p>
          )}
          <p className="text-base font-extrabold text-[#141413] tabular-nums leading-tight">
            {totalMad} {t.catalog.mad}
          </p>
          <p className="text-[11px] text-[#5C574F] truncate">
            {pickText(activeColor.name, locale)} · {selectedSize} · {displayQty} {t.cloneSections.pdpStickyPairWord}
          </p>
        </div>
        <button
          type="button"
          disabled={maxAllowed <= 0}
          onClick={handleOrder}
          className="px-6 py-3 bg-[#141413] text-[#FAF8F1] text-xs font-bold uppercase tracking-wider rounded-full hover:bg-[#2B2A27] disabled:bg-[#BDB6AC] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.pdp.orderNow}
        </button>
      </div>

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.pdp.openSizeGuide}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[#E6DFCE] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#141413]">{t.pdp.openSizeGuide}</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label={t.nav.closeMenu}
                className="p-1 text-[#5C574F] hover:text-[#141413] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#5C574F]">{t.pdp.sizeGuideNote}</p>
            <table className="w-full text-sm border border-[#E6DFCE]">
              <thead className="bg-[#F3EFE2]">
                <tr>
                  <th className="py-2 px-3 text-start font-semibold">{t.pdp.sizeGuideEu}</th>
                  <th className="py-2 px-3 text-start font-semibold">{t.pdp.sizeGuideCm}</th>
                </tr>
              </thead>
              <tbody>
                {product.sizeGuide.map((row) => (
                  <tr key={row.eu} className="border-t border-[#E6DFCE]">
                    <td className="py-2 px-3 font-mono-num">{row.eu}</td>
                    <td className="py-2 px-3 font-mono-num">
                      <span dir="ltr" className="inline-block">
                        {row.cm} cm
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lightbox Zoom Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.pdp.zoomHint}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl flex items-center justify-between text-white mb-3">
            <span className="text-sm font-medium">
              {pickText(activeColor.name, locale)} — {pickText(currentImg.label, locale)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxScale((s) => (s === 1 ? 2 : 1))}
                className="px-3 py-1.5 text-xs font-semibold bg-white/15 hover:bg-white/25 rounded-md cursor-pointer"
              >
                {lightboxScale === 1 ? '2x' : '1x'}
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label={t.pdp.closeZoom}
                className="p-2 bg-white/15 hover:bg-white/25 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="relative w-full max-w-4xl aspect-[4/3] bg-white rounded-lg overflow-auto">
            <img
              src={currentImg.url}
              alt={pickText(currentImg.label, locale)}
              referrerPolicy="no-referrer"
              style={{
                transform:
                  currentImg.cropPreset === 'mirror'
                    ? `scaleX(-${lightboxScale}) scaleY(${lightboxScale})`
                    : `scale(${lightboxScale})`,
                transformOrigin: 'center center',
              }}
              className="w-full h-full object-cover transition-transform duration-200"
            />
          </div>
        </div>
      )}
    </section>
  );
};
