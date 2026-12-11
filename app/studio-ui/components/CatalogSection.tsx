import React, { useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import {
  getColorTotalStock,
  pickText,
  type CategoryItem,
  type ColorKey,
  type Locale,
  type ProductConfig,
} from '../shared/commerce';
import {studioPrice} from '../catalog';
import type { Translations } from '../shared/i18n';

interface CatalogSectionProps {
  product: ProductConfig;
  categories: CategoryItem[];
  locale: Locale;
  t: Translations;
  searchQuery: string;
  wishlist: ColorKey[];
  onToggleWishlist: (colorKey: ColorKey) => void;
  onOpenProduct: (colorKey: ColorKey) => void;
  /** Pairs sold per colour (recent orders), used by the "best sellers" sort. */
  sales?: Partial<Record<ColorKey, number>>;
}

type FilterKey = 'all' | 'classic' | 'earth' | 'neutral' | 'new-arrival' | 'featured';
type SortKey = 'featured' | 'newest' | 'best' | 'price-asc' | 'price-desc' | 'stock';

const words = {
  size: { fr: 'Pointure', ar: 'المقاس', en: 'Size' },
  anySize: { fr: 'Toutes les pointures', ar: 'كل المقاسات', en: 'All sizes' },
  inStock: { fr: 'En stock uniquement', ar: 'المتوفر فقط', en: 'In stock only' },
  search: { fr: 'Rechercher une couleur, une pointure…', ar: 'ابحث عن لون أو مقاس…', en: 'Search a colour or size…' },
  newest: { fr: 'Nouveautés', ar: 'الأحدث', en: 'Newest' },
  best: { fr: 'Meilleures ventes', ar: 'الأكثر مبيعاً', en: 'Best sellers' },
  reset: { fr: 'Réinitialiser', ar: 'إعادة الضبط', en: 'Reset' },
  results: { fr: (n: number) => n + ' modèle(s)', ar: (n: number) => n + ' موديل', en: (n: number) => n + ' model(s)' },
};

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  product,
  categories,
  locale,
  t,
  searchQuery,
  wishlist,
  onToggleWishlist,
  onOpenProduct,
  sales = {},
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [size, setSize] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [localQuery, setLocalQuery] = useState('');

  const enabledColors = useMemo(
    () => product.colors.filter((c) => c.enabled),
    [product.colors],
  );

  const enabledCategories = useMemo(
    () => categories.filter((cat) => cat.enabled),
    [categories],
  );

  const filteredColors = useMemo(() => {
    const q = (localQuery || searchQuery).trim().toLowerCase();
    const list = enabledColors.filter((color) => {
      if (size && (color.stockBySize[size] || 0) <= 0) return false;
      if (inStockOnly && getColorTotalStock(color) <= 0) return false;
      if (filter === 'new-arrival' && color.collectionTag !== 'new-arrival') return false;
      if (filter === 'featured' && color.collectionTag !== 'featured') return false;
      if (
        (filter === 'classic' || filter === 'earth' || filter === 'neutral') &&
        color.category !== filter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        color.name.ar,
        color.name.fr,
        color.name.en,
        product.title.ar,
        product.title.fr,
        product.title.en,
        color.key,
        ...product.sizes.filter((s) => (color.stockBySize[s] || 0) > 0),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list];
    const price = (key: ColorKey) => studioPrice(product, key);
    if (sortBy === 'price-asc') sorted.sort((a, b) => price(a.key) - price(b.key));
    else if (sortBy === 'price-desc') sorted.sort((a, b) => price(b.key) - price(a.key));
    else if (sortBy === 'best') sorted.sort((a, b) => (sales[b.key] ?? 0) - (sales[a.key] ?? 0));
    else if (sortBy === 'newest') sorted.sort((a, b) => Number(b.collectionTag === 'new-arrival') - Number(a.collectionTag === 'new-arrival'));
    else if (sortBy === 'stock') {
      sorted.sort((a, b) => getColorTotalStock(b) - getColorTotalStock(a));
    } else if (sortBy === 'featured') {
      sorted.sort((a, b) => {
        const rank = (tag: string) => (tag === 'featured' ? 0 : tag === 'new-arrival' ? 1 : 2);
        return rank(a.collectionTag) - rank(b.collectionTag);
      });
    }
    return sorted;
  }, [enabledColors, filter, sortBy, searchQuery, localQuery, size, inStockOnly, sales, product]);

  const tagLabel = (tag: 'new-arrival' | 'featured' | 'signature') => {
    if (tag === 'new-arrival') return t.catalog.newArrivalTag;
    if (tag === 'featured') return t.catalog.featuredTag;
    return t.catalog.signatureTag;
  };

  return (
    <section id="catalog-section" className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto">
      {/* Header + Filter & Sort Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-bold tracking-widest uppercase text-[#6E655A] mb-1.5">
            {t.catalog.kicker}
          </p>
          <h2 className="font-condensed text-3xl sm:text-4xl font-extrabold uppercase text-[#141413] [text-wrap:balance]">
            {t.catalog.heading}
          </h2>
          <p className="text-sm text-[#5C574F] mt-1.5 max-w-xl">{t.catalog.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg"
            role="group"
            aria-label="Categories and collections"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5C574F] hover:text-[#111111]'
              }`}
            >
              {t.filters.all}
            </button>
            <button
              type="button"
              onClick={() => setFilter('new-arrival')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'new-arrival'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5C574F] hover:text-[#111111]'
              }`}
            >
              {t.filters.newArrivals}
            </button>
            <button
              type="button"
              onClick={() => setFilter('featured')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === 'featured'
                  ? 'bg-white text-[#111111] shadow-xs'
                  : 'text-[#5C574F] hover:text-[#111111]'
              }`}
            >
              {t.filters.featured}
            </button>
            {enabledCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.slug as FilterKey)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === cat.slug
                    ? 'bg-white text-[#111111] shadow-xs'
                    : 'text-[#5C574F] hover:text-[#111111]'
                }`}
              >
                {pickText(cat.name, locale)}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="catalog-sort" className="sr-only">
              {t.filters.sortLabel}
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 px-3 text-xs font-semibold bg-white border border-[#DED4C4] rounded-md text-[#111111] cursor-pointer"
            >
              <option value="featured">{t.filters.sortFeatured}</option>
              <option value="newest">{words.newest[locale]}</option>
              <option value="best">{words.best[locale]}</option>
              <option value="price-asc">{t.filters.sortPriceAsc}</option>
              <option value="price-desc">{t.filters.sortPriceDesc}</option>
              <option value="stock">{t.filters.sortStock}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-6" data-testid="catalog-filters">
        <input
          type="search"
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value.slice(0, 60))}
          placeholder={words.search[locale]}
          aria-label={words.search[locale]}
          data-testid="catalog-search"
          className="h-9 px-3 text-xs bg-white border border-[#DED4C4] rounded-md min-w-0 flex-1 sm:flex-none sm:w-64"
        />
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111111]">
          <span className="sr-only sm:not-sr-only">{words.size[locale]}</span>
          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            data-testid="catalog-size"
            aria-label={words.size[locale]}
            className="h-9 px-3 text-xs font-semibold bg-white border border-[#DED4C4] rounded-md cursor-pointer"
          >
            <option value="">{words.anySize[locale]}</option>
            {product.sizes.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111111] cursor-pointer">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} data-testid="catalog-in-stock" />
          {words.inStock[locale]}
        </label>
        <span className="text-xs text-[#6E655A]" aria-live="polite">{words.results[locale](filteredColors.length)}</span>
        {(localQuery || size || inStockOnly || filter !== 'all') && (
          <button
            type="button"
            onClick={() => { setLocalQuery(''); setSize(''); setInStockOnly(false); setFilter('all'); }}
            className="text-xs font-semibold underline underline-offset-4 text-[#111111] cursor-pointer"
          >
            {words.reset[locale]}
          </button>
        )}
      </div>

      {/* Responsive Grid: 4 cols desktop, 3 cols tablet, 2 cols mobile */}
      {filteredColors.length === 0 ? (
        <div className="py-16 text-center bg-[#F7F4EF] rounded-lg border border-[#EAE2D6]">
          <p className="text-sm text-[#5C574F]">{t.filters.noResults}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredColors.map((color) => {
            const totalStock = getColorTotalStock(color);
            const price=studioPrice(product,color.key);
            const compareAt=Object.values(color.variants??{}).find(variant=>variant.price===price)?.compareAt??0;
            const availableSizes = product.sizes.filter(
              (s) => (color.stockBySize[s] || 0) > 0,
            );
            const hoverImg = color.images[1]?.thumb || color.images[1]?.url;
            const mainImg =
              color.images[0]?.thumb || color.images[0]?.url ||
              '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.webp';
            const inWishlist = wishlist.includes(color.key);

            return (
              <article
                key={color.key}
                className="group relative bg-white border border-[#EAE2D6] rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9B79C]"
              >
                <button
                  type="button"
                  onClick={() => onToggleWishlist(color.key)}
                  aria-label={inWishlist ? t.catalog.removeWishlist : t.catalog.addWishlist}
                  aria-pressed={inWishlist}
                  className="absolute top-2.5 end-2.5 z-10 w-8 h-8 rounded-full bg-white/90 border border-[#EAE2D6] flex items-center justify-center text-[#111111] hover:bg-white transition-colors cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${inWishlist ? 'fill-[#111111] text-[#111111]' : 'text-[#5C574F]'}`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenProduct(color.key)}
                  className="text-start flex-1 flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  <div className="relative aspect-square w-full bg-[#F3EFE2] overflow-hidden">
                    <img
                      src={mainImg}
                      alt={color.images[0]?.alt ? pickText(color.images[0].alt, locale) : `${pickText(product.title, locale)} - ${pickText(color.name, locale)}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      width={800}
                      height={800}
                      className={`w-full h-full object-cover object-center transition-all duration-300 group-hover:scale-[1.03] ${hoverImg ? 'group-hover:opacity-0' : ''}`}
                    />
                    {hoverImg && (
                      <img
                        src={hoverImg}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        width={800}
                        height={800}
                        data-testid="catalog-hover-image"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />
                    )}
                  </div>

                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: color.hex }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-[#5C574F]">
                            {pickText(color.name, locale)}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[#7A7165]">
                          {tagLabel(color.collectionTag)}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-semibold text-[#111111] leading-snug">
                        {pickText(product.title, locale)}
                      </h3>

                      <p className="text-xs text-[#6E655A] mt-1">
                        {totalStock === 0
                          ? t.catalog.outOfStock
                          : totalStock <= 8
                            ? `${t.catalog.lowStock} · ${availableSizes.join(' / ')}`
                            : `${t.catalog.inStock} · ${availableSizes.join(' / ')}`}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#F0EAE0] flex items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm sm:text-base font-bold text-[#111111] tabular-nums">
                          {price} {t.catalog.mad}
                        </span>
                        {compareAt > price && (
                          <span className="text-xs text-[#8A8277] line-through tabular-nums">
                            {compareAt}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-[#111111] underline underline-offset-4">
                        {t.catalog.viewProduct}
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
