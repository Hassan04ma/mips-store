import React, { useEffect, useState } from 'react';
import { Heart, Menu, PackageSearch, Search, ShoppingBag, User, X } from 'lucide-react';
import { pickText, type ContactInfo, type Locale, type StoreDesignConfig } from '../shared/commerce';
import type { Translations } from '../shared/i18n';

export type AppRoute =
  | 'home'
  | 'product'
  | 'checkout'
  | 'thank-you'
  | 'track'
  | 'account'
  | 'policy'
  | 'size-guide'
  | 'contact'
  | 'admin';

/** Plain link: the articles live outside the storefront app and must be found by search engines. */
export const blogLabel = { fr: 'Actualités', ar: 'أخبار ونصائح', en: 'News' };

interface HeaderProps {
  locale: Locale;
  onChangeLocale: (loc: Locale) => void;
  t: Translations;
  contact: ContactInfo;
  design?: StoreDesignConfig;
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute, hash?: string) => void;
  cartCount: number;
  wishlistCount: number;
  isSignedIn: boolean;
  onOpenCart: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  locale,
  onChangeLocale,
  t,
  contact,
  design,
  activeRoute,
  onNavigate,
  cartCount,
  wishlistCount,
  isSignedIn,
  onOpenCart,
  searchQuery,
  onSearchChange,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);

  const announcements = [{ ar: 'توصيل مجاني في جميع أنحاء المغرب', fr: 'Livraison gratuite partout au Maroc', en: 'Free delivery throughout Morocco' }, { ar: 'الدفع عند الاستلام', fr: 'Paiement à la livraison', en: 'Cash on delivery' }];

  useEffect(() => {
    if (announcements.length <= 1) return;
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcements.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [announcements.length]);

  const currentAnnouncement = pickText(
    announcements[announcementIdx % announcements.length],
    locale,
  );

  const handleNavClick = (route: AppRoute, hash?: string, sectionId?: string) => {
    setMobileMenuOpen(false);
    if (route === 'home' && sectionId) {
      onNavigate('home', '/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    onNavigate(route, hash);
  };

  return (
    <>
      {/* Automatic Announcement Bar */}
      <div
        className="text-[#FAF8F1] text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide"
        style={{ backgroundColor: 'var(--theme-dark)' }}
      >
        <p className="max-w-7xl mx-auto truncate transition-opacity duration-300">
          {currentAnnouncement}
        </p>
      </div>

      {/* Centered Logo Navigation Header matching Birkenstep rhythm */}
      <header
        className="sticky top-0 z-40 backdrop-blur-sm border-b"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--theme-canvas) 95%, transparent)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between lg:grid lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] gap-1.5 sm:gap-2">
          {/* Left / Start Zone: Nav links on desktop, Menu+Search on mobile */}
          <div className="flex items-center gap-0.5 sm:gap-5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-1.5 text-[#141413] hover:bg-[#EFE9DA] rounded-md transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t.nav.searchPlaceholder}
              aria-expanded={searchOpen}
              className="lg:hidden p-1.5 text-[#141413] hover:bg-[#EFE9DA] rounded-md transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <nav
              aria-label="Main navigation"
              className="hidden lg:flex items-center gap-5 text-xs font-semibold uppercase tracking-wide text-[#141413]"
            >
              <button
                type="button"
                onClick={() => handleNavClick('product')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeRoute === 'product'
                    ? 'border-[#141413]'
                    : 'border-transparent text-[#5C574F] hover:text-[#141413]'
                }`}
              >
                {t.nav.product}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('home', '/', 'details-section')}
                className="normal-case tracking-normal whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-[#5C574F] hover:text-[#141413] transition-colors cursor-pointer"
              >
                {t.cloneSections.navDetails}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('home', '/', 'catalog-section')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeRoute === 'home'
                    ? 'border-[#141413]'
                    : 'border-transparent text-[#5C574F] hover:text-[#141413]'
                }`}
              >
                {t.nav.catalog}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('size-guide', '/size-guide')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeRoute === 'size-guide'
                    ? 'border-[#141413]'
                    : 'border-transparent text-[#5C574F] hover:text-[#141413]'
                }`}
              >
                {t.nav.sizeGuide}
              </button>
              <a
                href={`/${locale}/blog`}
                className="normal-case tracking-normal whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-[#5C574F] hover:text-[#141413] transition-colors"
              >
                {pickText(blogLabel, locale)}
              </a>
            </nav>
          </div>

          {/* Center Zone: Clean Transparent MIPS STORE Emblem + Wordmark */}
          <div className="flex items-center justify-center shrink-0">
            <a
              href={`/${locale}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('home', '/');
              }}
              className="flex items-center gap-1.5 sm:gap-2.5 text-[var(--theme-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
            >
              <img
                src={design?.logo.emblemUrl || '/assets/logo-emblem-transparent.webp'}
                alt={contact.brandName || 'MIPS STORE'}
                style={{
                  height: `${Math.min(48, Math.max(28, design?.logo.headerHeightPx || 40))}px`,
                }}
                className="w-auto object-contain shrink-0"
              />
              {(design?.logo.showWordmarkInHeader ?? true) && (
                <span className="font-condensed text-sm sm:text-xl font-extrabold tracking-tight uppercase">
                  {contact.brandName || 'MIPS STORE'}
                </span>
              )}
            </a>
          </div>

          {/* Right / End Zone: Advice/Track, Search, Wishlist, Account, Language, Cart */}
          <div className="flex items-center justify-end gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t.nav.searchPlaceholder}
              aria-expanded={searchOpen}
              className="hidden lg:inline-flex p-1.5 text-[#141413] hover:bg-[#EFE9DA] rounded-md transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('contact', '/contact')}
              className="hidden xl:inline-flex text-xs font-semibold text-[#5C574F] hover:text-[#141413] px-2 py-1 whitespace-nowrap cursor-pointer"
            >
              {t.cloneSections.navAdvice}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('account', '/account?tab=wishlist')}
              aria-label={`${t.nav.wishlist} (${wishlistCount})`}
              className="hidden sm:inline-flex items-center gap-1 p-1.5 text-[#141413] hover:bg-[#EFE9DA] rounded-md transition-colors cursor-pointer text-xs font-medium"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="tabular-nums font-mono-num">({wishlistCount})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('account', '/account')}
              aria-label={t.nav.account}
              className={`inline-flex items-center gap-1 p-1.5 sm:px-2 sm:py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeRoute === 'account' || isSignedIn
                  ? 'bg-[#F3EFE2] text-[#141413]'
                  : 'text-[#141413] hover:bg-[#EFE9DA]'
              }`}
            >
              <User className="w-4 h-4" />
              <span className="hidden xl:inline">{t.nav.account}</span>
            </button>

            <label className="sr-only" htmlFor="locale-switcher">
              Language
            </label>
            <select
              id="locale-switcher"
              value={locale}
              onChange={(e) => onChangeLocale(e.target.value as Locale)}
              aria-label="Language"
              className="text-[11px] sm:text-xs font-semibold bg-white text-[#141413] border border-[#D8CEBA] rounded-md px-1.5 py-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#141413]"
            >
              <option value="ar">العربية</option>
              <option value="fr">FR</option>
              <option value="en">EN</option>
            </select>

            <button
              type="button"
              onClick={() => handleNavClick('track', '/track')}
              aria-label={t.nav.track}
              title={t.nav.track}
              aria-current={activeRoute === 'track' ? 'page' : undefined}
              className="inline-flex items-center gap-1 p-1.5 text-xs font-semibold text-[#141413] hover:bg-[#EFE9DA] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PackageSearch className="w-4 h-4" />
              <span className="hidden xl:inline">{t.nav.track}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`${t.nav.cart} (${cartCount})`}
              style={{ backgroundColor: 'var(--theme-ink)' }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F1] theme-cta-radius hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.nav.cart}</span>
              <span className="tabular-nums font-mono-num">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Search Popover */}
        {searchOpen && (
          <div className="border-t border-[#E6DFCE] bg-[#F3EFE2] px-4 sm:px-6 py-3">
            <div className="max-w-2xl mx-auto flex items-center gap-2">
              <Search className="w-4 h-4 text-[#5C574F] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeRoute !== 'home') {
                    onNavigate('home', '/');
                  }
                }}
                placeholder={t.nav.searchPlaceholder}
                aria-label={t.nav.searchPlaceholder}
                autoFocus
                className="w-full bg-white border border-[#D8CEBA] rounded-md px-3 py-2 text-sm text-[#141413] placeholder:text-[#8A8277] focus:outline-none focus:border-[#141413]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-xs text-[#5C574F] hover:text-[#141413] px-2 py-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E6DFCE] bg-[#FAF8F1] px-4 py-4 space-y-1">
            <button
              type="button"
              onClick={() => handleNavClick('product')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.product}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('home', '/', 'details-section')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.cloneSections.navDetails}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('home', '/', 'catalog-section')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.catalog}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('size-guide', '/size-guide')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.sizeGuide}
            </button>
            <a
              href={`/${locale}/blog`}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {pickText(blogLabel, locale)}
            </a>
            <button
              type="button"
              onClick={() => handleNavClick('policy', '/policies/shipping')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.policies}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('track', '/track')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.track}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('contact', '/contact')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.cloneSections.navAdvice}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('account', '/account')}
              className="block w-full text-start px-3 py-2.5 text-sm font-semibold text-[#141413] hover:bg-[#F3EFE2] rounded-md"
            >
              {t.nav.account}
            </button>
          </div>
        )}
      </header>
    </>
  );
};
