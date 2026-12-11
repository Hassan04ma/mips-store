import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Star,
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
import {accountChange} from '@/app/customer-actions';
import {colorSlugs,studioPrice,studioVariant} from '../catalog';
import {whatsappLink} from '@/lib/whatsapp-messages';
import type { Translations } from '../shared/i18n';
import {OfferPacks,displayTotal,type StudioOffer} from './OfferPacks';

interface ProductDetailViewProps {
  product: ProductConfig;
  selectedColor: ColorKey;
  onSelectColor: (color: ColorKey) => void;
  locale: Locale;
  t: Translations;
  wishlist: ColorKey[];
  onToggleWishlist: (colorKey: ColorKey) => void;
  reviews: ReviewItem[];

  onBackHome: () => void;
  onAddToCart: (item: CartItemInput) => void;
  onOrderNow: (item: CartItemInput) => void;
  offer?: StudioOffer;
  /** Store WhatsApp number (digits). The product question opens WhatsApp in a new tab. */
  whatsapp?: string;
}

/** Shown by the loader when a colour has no photo left in products.media. */
const PLACEHOLDER_IMAGE = '/assets/logo-full-dark-transparent.png';

const extraCopy = {
  fr: {
    readMore: 'Lire la suite', readLess: 'Réduire', descriptionTitle: 'Description du produit',
    verified: 'Client vérifié', reviewsCount: (n: number) => `${n} avis`, average: 'Note moyenne',
    yourName: 'Votre prénom (facultatif)', photo: 'Ajouter une photo (facultatif)', photoHint: 'JPG, PNG ou WebP · 700 Ko max.',
    eligibility: 'Les avis sont réservés aux clients connectés dont la commande a été livrée. Chaque avis est publié après validation.',
    status: {
      sent: 'Merci ! Votre avis a été reçu et sera publié après validation.',
      login: 'Connectez-vous à votre compte client pour publier un avis.',
      'not-eligible': 'Seuls les clients ayant reçu ce produit peuvent publier un avis.',
      duplicate: 'Vous avez déjà publié un avis pour ce produit.',
      error: 'Votre avis n’a pas pu être envoyé. Vérifiez le texte (3 caractères minimum) et la photo.',
    } as Record<string, string>,
    signIn: 'Se connecter', prev: 'Image précédente', next: 'Image suivante', customerPhoto: 'Photo du client',
  },
  ar: {
    readMore: 'اقرأ المزيد', readLess: 'عرض أقل', descriptionTitle: 'وصف المنتوج',
    verified: 'زبون موثّق', reviewsCount: (n: number) => `${n} تقييم`, average: 'متوسط التقييم',
    yourName: 'الاسم (اختياري)', photo: 'أضف صورة (اختياري)', photoHint: 'JPG أو PNG أو WebP · الحد الأقصى 700 كيلوبايت.',
    eligibility: 'التقييمات متاحة للزبناء المسجلين الذين تم توصيل طلبهم. يُنشر كل تقييم بعد المراجعة.',
    status: {
      sent: 'شكراً! توصلنا بتقييمك وسيتم نشره بعد المراجعة.',
      login: 'سجّل الدخول إلى حسابك لنشر تقييم.',
      'not-eligible': 'التقييم متاح فقط للزبناء الذين توصلوا بهذا المنتوج.',
      duplicate: 'سبق لك نشر تقييم لهذا المنتوج.',
      error: 'تعذر إرسال التقييم. تحقق من النص (3 أحرف على الأقل) ومن الصورة.',
    } as Record<string, string>,
    signIn: 'تسجيل الدخول', prev: 'الصورة السابقة', next: 'الصورة التالية', customerPhoto: 'صورة الزبون',
  },
  en: {
    readMore: 'Read more', readLess: 'Show less', descriptionTitle: 'Product description',
    verified: 'Verified customer', reviewsCount: (n: number) => `${n} review${n === 1 ? '' : 's'}`, average: 'Average rating',
    yourName: 'Your first name (optional)', photo: 'Add a photo (optional)', photoHint: 'JPG, PNG or WebP · 700 KB max.',
    eligibility: 'Reviews are open to signed-in customers whose order was delivered. Each review is published after approval.',
    status: {
      sent: 'Thank you! Your review was received and will be published after approval.',
      login: 'Sign in to your customer account to post a review.',
      'not-eligible': 'Only customers who received this product can post a review.',
      duplicate: 'You have already reviewed this product.',
      error: 'Your review could not be sent. Check the text (at least 3 characters) and the photo.',
    } as Record<string, string>,
    signIn: 'Sign in', prev: 'Previous image', next: 'Next image', customerPhoto: 'Customer photo',
  },
} as const;

function StarRow({ value, size = 'w-4 h-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          aria-hidden="true"
          className={`${size} ${idx < Math.round(value) ? 'fill-[#B58B43] text-[#B58B43]' : 'text-[#D5CFC3]'}`}
        />
      ))}
    </span>
  );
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

  onBackHome,
  onAddToCart,
  onOrderNow,
  offer,
  whatsapp,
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

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState('');
  const galleryRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const copy = extraCopy[locale] ?? extraCopy.fr;

  useEffect(() => {
    // Status of a review submitted from this page (?review=sent|login|error…), shown once then removed from the URL.
    const params = new URLSearchParams(window.location.search);
    const status = params.get('review');
    if (!status) return;
    params.delete('review');
    const query = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
    // Deferred so React (and Strict Mode's double effect run) does not lose the one-time status.
    window.setTimeout(() => {
      setReviewStatus(status);
      document.getElementById('reviews')?.scrollIntoView({ block: 'start' });
    }, 0);
  }, []);

  const variantStock = getVariantStock(product, activeColor.key, selectedSize);
  const maxAllowed = getEffectiveMaxQuantity(product, activeColor.key, selectedSize);

  const images = activeColor.images.length
    ? activeColor.images
    : [
        {
          url: '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.webp',
          label: { ar: 'الصابو', fr: 'Sabot', en: 'Clog' },
          cropPreset: 'full' as const,
        },
      ];
  const colorReviews = useMemo(
    () => reviews.filter((r) => r.colorKey === activeColor.key),
    [reviews, activeColor.key],
  );
  const imageIndex = activeImageIdx % images.length;
  const currentImg = images[imageIndex];
  const description = (activeColor.description && pickText(activeColor.description, locale).trim()) || pickText(product.description, locale);
  const longDescription = description.length > 260 || description.split('\n').length > 4;
  const reviewCount = colorReviews.length;
  const averageRating = reviewCount ? colorReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount : 0;

  const showImage = (idx: number) => {
    const next = (idx + images.length) % images.length;
    setActiveImageIdx(next);
    const thumb = thumbsRef.current?.children[next] as HTMLElement | undefined;
    thumb?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const selectColor = (key: ColorKey) => {
    if (key === activeColor.key) return;
    onSelectColor(key);
    setActiveImageIdx(0);
    setHoverZoom(false);
    if (thumbsRef.current) thumbsRef.current.scrollLeft = 0;
    // Keep the chosen size when it is in stock for the new colour, otherwise pick the first available one.
    const size = getVariantStock(product, key, selectedSize) > 0
      ? selectedSize
      : product.sizes.find((s) => getVariantStock(product, key, s) > 0) || selectedSize;
    setSelectedSize(size);
    setQuantity((qty) => clampQuantity(qty, getEffectiveMaxQuantity(product, key, size)));
    // On phones the gallery is above the swatches: bring the new photos into view.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  const inWishlist = wishlist.includes(activeColor.key);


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

  const displayQty = maxAllowed <= 0 ? 1 : quantity;
  const price=studioPrice(product,activeColor.key,selectedSize);
  const compareAt=studioVariant(product,activeColor.key,selectedSize)?.compareAt??0;
  const packed = displayTotal(offer, Array(displayQty).fill(price));
  const totalMad = packed.total;
  const compareTotalMad = Math.max(compareAt * displayQty, packed.list);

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
        <div ref={galleryRef} data-testid="pdp-gallery" className="lg:col-span-6 space-y-3 lg:sticky lg:top-24 scroll-mt-20">
          <div
            onMouseEnter={() => { if (window.matchMedia('(hover: hover)').matches) setHoverZoom(true); }}
            onMouseLeave={() => setHoverZoom(false)}
            onMouseMove={handleMouseMove}
            onTouchStart={(e) => { touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={(e) => {
              const start = touchStart.current;
              touchStart.current = null;
              if (!start || images.length < 2) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
              const forward = locale === 'ar' ? dx > 0 : dx < 0;
              showImage(imageIndex + (forward ? 1 : -1));
            }}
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
            className="relative aspect-square w-full bg-[#F3EFE2] border border-[#E6DFCE] rounded-2xl overflow-hidden cursor-zoom-in group touch-pan-y"
          >
            <img
              key={currentImg.url}
              src={currentImg.url}
              srcSet={currentImg.thumb ? `${currentImg.thumb} 800w, ${currentImg.url} 1600w` : undefined}
              sizes="(max-width: 767px) 100vw, 50vw"
              width={1600}
              height={1600}
              fetchPriority="high"
              decoding="async"
              data-testid="pdp-main-image"
              alt={currentImg.alt ? pickText(currentImg.alt, locale) : `${pickText(product.title, locale)} - ${pickText(activeColor.name, locale)} - ${pickText(currentImg.label, locale)}`}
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
              className={`w-full h-full transition-transform duration-200 animate-[fadeIn_.25s_ease-out] ${currentImg.url === PLACEHOLDER_IMAGE ? 'object-contain p-12 opacity-60' : 'object-cover'} ${
                !hoverZoom ? getAngleTransformClass(currentImg.cropPreset) : ''
              }`}
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={copy.prev}
                  onClick={(e) => { e.stopPropagation(); showImage(imageIndex - 1); }}
                  className="absolute top-1/2 -translate-y-1/2 start-2 w-9 h-9 rounded-full bg-white/85 border border-[#E6DFCE] flex items-center justify-center text-[#141413] shadow-sm cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label={copy.next}
                  onClick={(e) => { e.stopPropagation(); showImage(imageIndex + 1); }}
                  className="absolute top-1/2 -translate-y-1/2 end-2 w-9 h-9 rounded-full bg-white/85 border border-[#E6DFCE] flex items-center justify-center text-[#141413] shadow-sm cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
                <span className="absolute top-3 start-3 bg-[#141413]/75 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums pointer-events-none">
                  {imageIndex + 1} / {images.length}
                </span>
              </>
            )}

            <div className="absolute bottom-3 end-3 bg-[#FAF8F1]/92 backdrop-blur-xs text-[#141413] text-xs font-medium px-3 py-1.5 rounded-full border border-[#E6DFCE] hidden sm:inline-flex items-center gap-1.5 pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{t.pdp.zoomHint}</span>
            </div>
          </div>

          {images.length > 1 && (
            <div
              ref={thumbsRef}
              data-testid="pdp-thumbnails"
              className="flex gap-2 overflow-x-auto snap-x snap-mandatory pb-1 [scrollbar-width:thin]"
            >
              {images.map((img, idx) => {
                const active = idx === imageIndex;
                return (
                  <button
                    key={`${activeColor.key}-${img.url}-${idx}`}
                    type="button"
                    onClick={() => showImage(idx)}
                    aria-label={`${pickText(img.label, locale)} ${idx + 1}`}
                    aria-pressed={active}
                    className={`relative shrink-0 snap-start w-[18.5%] min-w-16 aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-[#F3EFE2] ${
                      active ? 'border-[#141413]' : 'border-[#E6DFCE] hover:border-[#C9B79C]'
                    }`}
                  >
                    <img
                      src={img.thumb || img.url}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${getAngleTransformClass(img.cropPreset)}`}
                    />
                  </button>
                );
              })}
            </div>
          )}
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
              {compareAt > price && (
                <span className="text-sm text-[#7A7165] line-through tabular-nums">
                  {compareAt} {t.catalog.mad}
                </span>
              )}
              <span className="text-3xl font-extrabold text-[#141413] tabular-nums">
                {price} {t.catalog.mad}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
              <Truck className="w-4 h-4" />
              <span>{t.cloneSections.quickShippingNote}</span>
            </span>
          </div>

          <OfferPacks offer={offer} unitPrice={price} locale={locale} quantity={displayQty} maxQuantity={Math.max(1,maxAllowed)}
            onChoose={(qty) => setQuantity(Math.max(1, Math.min(maxAllowed || 1, qty)))} />

          {/* Description & Bullets (long descriptions are collapsed) */}
          <div className="space-y-3 text-sm text-[#3D3933] leading-relaxed" data-testid="pdp-description">
            <div className="relative">
              <p className={`whitespace-pre-line ${longDescription && !descriptionOpen ? 'line-clamp-4' : ''}`}>{description}</p>
              {longDescription && !descriptionOpen && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#FAF8F1] to-transparent" />
              )}
            </div>
            {longDescription && (
              <button
                type="button"
                aria-expanded={descriptionOpen}
                onClick={() => setDescriptionOpen((open) => !open)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#141413] underline underline-offset-4 cursor-pointer"
              >
                {descriptionOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{descriptionOpen ? copy.readLess : copy.readMore}</span>
              </button>
            )}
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
                    onClick={() => selectColor(color.key)}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer ${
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

            <div className="grid grid-cols-5 gap-2 sm:gap-2.5" role="radiogroup" aria-label={t.pdp.sizeLabel}>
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
                    onClick={() => {setSelectedSize(size);setQuantity((qty)=>clampQuantity(qty,getEffectiveMaxQuantity(product,activeColor.key,size)));}}
                    className={`h-12 sm:h-11 rounded-full border text-sm font-bold tabular-nums transition-colors ${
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
            {whatsapp && (
              <a
                data-testid="pdp-whatsapp"
                target="_blank"
                rel="noopener noreferrer"
                href={whatsappLink(whatsapp, [
                  locale === 'ar' ? 'السلام عليكم MIPS STORE، أريد هذا المنتج:' : locale === 'en' ? 'Hello MIPS STORE, I would like this product:' : 'Bonjour MIPS STORE, je souhaite ce produit :',
                  `${pickText(product.title, locale)} · ${pickText(activeColor.name, locale)} · ${locale === 'ar' ? 'المقاس' : locale === 'en' ? 'Size' : 'Pointure'} ${selectedSize} · ${locale === 'ar' ? 'الكمية' : locale === 'en' ? 'Qty' : 'Qté'} ${displayQty}`,
                  `${totalMad} MAD`,
                  `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://mipsstore.com').replace(/\/$/, '')}/${locale}/product/${colorSlugs[activeColor.key]}`,
                ].join('\n'))}
                className="w-full py-3 px-6 bg-[#25D366] text-white text-xs font-bold uppercase tracking-wider theme-cta-radius hover:bg-[#1EBE5D] inline-flex items-center justify-center gap-2"
              >
                {locale === 'ar' ? 'اطلب أو اسأل عبر واتساب' : locale === 'en' ? 'Order or ask on WhatsApp' : 'Commander ou poser une question sur WhatsApp'}
              </a>
            )}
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
      <div id="reviews" data-testid="pdp-reviews" className="pt-10 border-t border-[#E6DFCE] grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-20">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-condensed text-2xl sm:text-3xl font-extrabold uppercase text-[#141413]">
              {t.reviews.heading} · {pickText(activeColor.name, locale)}
            </h2>
            {reviewCount > 0 && (
              <div className="flex items-center gap-2" data-testid="pdp-review-summary">
                <StarRow value={averageRating} />
                <span className="text-sm font-bold text-[#141413] tabular-nums">{averageRating.toFixed(1)}</span>
                <span className="text-xs text-[#5C574F]">({copy.reviewsCount(reviewCount)})</span>
              </div>
            )}
          </div>
          {reviewStatus && (
            <p
              role="status"
              className={`text-sm rounded-xl px-4 py-3 border ${reviewStatus === 'sent' ? 'bg-[#EEF5EF] border-[#BFD8C4] text-[#22553A]' : 'bg-[#FBF1EC] border-[#E8C9B8] text-[#7A3418]'}`}
            >
              {copy.status[reviewStatus] ?? copy.status.error}
              {reviewStatus === 'login' && (
                <> <a className="font-bold underline underline-offset-4" href={`/${locale}/account`}>{copy.signIn}</a></>
              )}
            </p>
          )}
          {reviewCount > 0 && (
            <ul className="grid gap-1 max-w-sm" data-testid="pdp-review-distribution" aria-label={locale === 'ar' ? 'توزيع التقييمات' : locale === 'fr' ? 'Répartition des notes' : 'Rating breakdown'}>
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = colorReviews.filter((r) => r.rating === stars).length;
                const share = Math.round((count / reviewCount) * 100);
                return (
                  <li key={stars} className="flex items-center gap-2 text-xs text-[#5C574F]">
                    <span className="w-8 tabular-nums">{stars}★</span>
                    <span className="flex-1 h-2 rounded-full bg-[#F1EBDF] overflow-hidden" aria-hidden="true">
                      <span className="block h-full bg-[#B8892F] rounded-full" style={{ width: share + '%' }} />
                    </span>
                    <span className="w-10 text-end tabular-nums">{count}</span>
                  </li>
                );
              })}
            </ul>
          )}
          {reviewCount === 0 ? (
            <p className="text-sm text-[#5C574F]">{t.reviews.noReviews}</p>
          ) : (
            <div className="space-y-3">
              {colorReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-4 bg-white border border-[#E6DFCE] rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span aria-hidden="true" className="w-8 h-8 shrink-0 rounded-full bg-[#F1EBDF] flex items-center justify-center font-bold text-[#141413]">
                        {(rev.authorName || copy.verified).trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[#141413] truncate">{rev.authorName || copy.verified}</p>
                        <time dateTime={rev.createdAt} className="text-[11px] text-[#6E655A]">
                          {new Date(rev.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-MA' : locale === 'fr' ? 'fr-MA' : 'en-GB', { timeZone: 'Africa/Casablanca' })}
                        </time>
                      </div>
                    </div>
                    <StarRow value={rev.rating} size="w-3.5 h-3.5" />
                  </div>
                  <p className="text-sm text-[#4A453E] whitespace-pre-line break-words">{rev.comment}</p>
                  {rev.reply && (
                    <div className="ms-4 ps-3 border-s-2 border-[#B8892F] bg-[#FBFAF8] rounded-e-lg py-2 pe-3" data-testid="pdp-review-reply">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#6E655A]">{locale === 'ar' ? 'رد MIPS STORE' : locale === 'fr' ? 'Réponse de MIPS STORE' : 'MIPS STORE reply'}</p>
                      <p className="text-sm text-[#4A453E] whitespace-pre-line break-words">{rev.reply}</p>
                    </div>
                  )}
                  {rev.photoUrl && (
                    <a href={rev.photoUrl} target="_blank" rel="noopener noreferrer" className="inline-block">
                      <img
                        src={rev.photoUrl}
                        alt={copy.customerPhoto}
                        loading="lazy"
                        width={96}
                        height={96}
                        className="w-24 h-24 object-cover rounded-lg border border-[#E6DFCE]"
                      />
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <form
          action={accountChange.bind(null,locale)}
          className="lg:col-span-5 bg-white border border-[#E6DFCE] rounded-2xl p-5 space-y-3 self-start"
        >
          <h3 className="text-sm font-bold text-[#141413]">{t.reviews.writeReview}</h3>
          <p className="text-xs text-[#5C574F] leading-relaxed">{copy.eligibility}</p>
          <input type="hidden" name="action" value="review"/>
          <input type="hidden" name="product" value={colorSlugs[activeColor.key]}/>
          <input type="hidden" name="return" value={`/${locale}/product/${colorSlugs[activeColor.key]}`}/>
          <input type="hidden" name="rating" value={reviewRating}/>
          <div>
            <span id="pdp-rev-rating" className="block text-xs font-medium mb-1">
              {t.reviews.rating}
            </span>
            <div role="radiogroup" aria-labelledby="pdp-rev-rating" className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={reviewRating === n}
                  aria-label={`${n} / 5`}
                  onClick={() => setReviewRating(n)}
                  className="p-1 cursor-pointer"
                >
                  <Star className={`w-7 h-7 ${n <= reviewRating ? 'fill-[#B58B43] text-[#B58B43]' : 'text-[#D5CFC3]'}`} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="pdp-rev-name" className="block text-xs font-medium mb-1">
              {copy.yourName}
            </label>
            <input
              id="pdp-rev-name" name="author_name" maxLength={60} autoComplete="given-name"
              className="w-full px-3 py-2.5 text-sm border border-[#DED4C4] rounded-md"
            />
          </div>
          <div>
            <label htmlFor="pdp-rev-comment" className="block text-xs font-medium mb-1">
              {t.reviews.comment}
            </label>
            <textarea
              id="pdp-rev-comment" name="body" maxLength={800}
              required
              minLength={3}
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#DED4C4] rounded-md"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-[#141413] cursor-pointer">
            <Camera className="w-4 h-4" />
            <span className="underline underline-offset-4">{photoName || copy.photo}</span>
            <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? '')} />
          </label>
          <p className="text-[11px] text-[#6E655A]">{copy.photoHint}</p>
          <button
            type="submit"
            className="w-full py-3 bg-[#141413] text-white text-xs font-bold uppercase tracking-wider rounded-full cursor-pointer"
          >
            {t.reviews.submit}
          </button>
        </form>
      </div>

      {/* Mobile Sticky Bottom Buy Bar matching birkenstep.ma */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF8F1]/95 backdrop-blur-sm border-t border-[#E6DFCE] px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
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
