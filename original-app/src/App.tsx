import React, { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutView } from './components/CheckoutView';
import { CraftVideoSection } from './components/CraftVideoSection';
import { CustomerAccountView } from './components/CustomerAccountView';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { FirestoreErrorBoundary } from './components/FirestoreErrorBoundary';
import { Header, type AppRoute } from './components/Header';
import { fetchFirestoreStorefront } from './lib/firebase';
import { HeroSlider } from './components/HeroSlider';
import {
  AnglesGallerySection,
  DetailsSplitSection,
  FaqSection,
  MidBannerSection,
  QuickConfigureSection,
  StepsGuideSection,
} from './components/HomeShowcaseSections';
import { LegalAndInfoView } from './components/LegalAndInfoView';
import { ProductDetailView } from './components/ProductDetailView';
import { ReviewsSection } from './components/ReviewsSection';
import { ThankYouView } from './components/ThankYouView';
import { TrackOrderView } from './components/TrackOrderView';
import {
  clampQuantity,
  getEffectiveMaxQuantity,
  normalizeHomeSections,
  pickText,
  type CartItemInput,
  type CategoryItem,
  type ColorKey,
  type ContactInfo,
  type CustomerPublicProfile,
  type DeliverySettings,
  type GeneralStoreSettings,
  type HeroSlide,
  type Locale,
  type OrderRecord,
  type PolicyPage,
  type PolicySlug,
  type ProductConfig,
  type ReviewItem,
  type SeoSettings,
  type StoreDesignConfig,
  type VideoSettings,
} from './shared/commerce';
import { TRANSLATIONS } from './shared/i18n';

interface StorefrontPayload {
  product: ProductConfig;
  categories: CategoryItem[];
  slides: HeroSlide[];
  video: VideoSettings;
  delivery: DeliverySettings;
  contact: ContactInfo;
  policies: PolicyPage[];
  seo: SeoSettings;
  general: GeneralStoreSettings;
  design?: StoreDesignConfig;
  reviews: ReviewItem[];
}

interface ParsedHash {
  route: AppRoute;
  color?: ColorKey;
  orderNumber?: string;
  token?: string;
  policySlug?: PolicySlug;
  accountTab?: 'profile' | 'addresses' | 'orders' | 'wishlist';
}

const VALID_POLICY_SLUGS: PolicySlug[] = [
  'privacy',
  'terms',
  'shipping',
  'returns',
  'payment',
  'cookies',
  'about',
  'faq',
];

function parseHashLocation(): ParsedHash {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const params = new URLSearchParams(queryPart || '');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments[0] === 'product') {
    const color = params.get('color') as ColorKey | null;
    return { route: 'product', color: color || undefined };
  }
  if (segments[0] === 'checkout') {
    return { route: 'checkout' };
  }
  if (segments[0] === 'thank-you') {
    return {
      route: 'thank-you',
      orderNumber: segments[1] || params.get('code') || '',
      token: params.get('token') || '',
    };
  }
  if (segments[0] === 'track') {
    return {
      route: 'track',
      orderNumber: params.get('code') || '',
      token: params.get('token') || '',
    };
  }
  if (segments[0] === 'account') {
    const tab = params.get('tab');
    const accountTab =
      tab === 'addresses' || tab === 'orders' || tab === 'wishlist' ? tab : 'profile';
    return { route: 'account', accountTab };
  }
  if (segments[0] === 'policies') {
    const candidate = segments[1] as PolicySlug | undefined;
    const policySlug =
      candidate && VALID_POLICY_SLUGS.includes(candidate) ? candidate : 'privacy';
    return { route: 'policy', policySlug };
  }
  if (segments[0] === 'size-guide') {
    return { route: 'size-guide' };
  }
  if (segments[0] === 'contact') {
    return { route: 'contact' };
  }
  if (segments[0] === 'admin') {
    return { route: 'admin' };
  }
  return { route: 'home' };
}

export default function App() {
  const [locale, setLocale] = useState<Locale>('ar');
  const [storefront, setStorefront] = useState<StorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [parsedRoute, setParsedRoute] = useState<ParsedHash>(() => parseHashLocation());
  const [selectedColor, setSelectedColor] = useState<ColorKey>(
    () => parseHashLocation().color || 'beige',
  );
  const [cart, setCart] = useState<CartItemInput[]>(() => {
    try {
      const saved = window.localStorage.getItem('mips_cart_v1');
      return saved ? (JSON.parse(saved) as CartItemInput[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<ColorKey[]>(() => {
    try {
      const saved = window.localStorage.getItem('mips_wishlist_v1');
      return saved ? (JSON.parse(saved) as ColorKey[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(() => {
    try {
      const saved = window.sessionStorage.getItem('mips_last_order_v1');
      return saved ? (JSON.parse(saved) as OrderRecord) : null;
    } catch {
      return null;
    }
  });

  // Tokens strictly kept in memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerPublicProfile | null>(null);

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    document.documentElement.dir = t.dir;
    document.documentElement.lang = locale;
  }, [locale, t.dir]);

  // Dynamic SEO head sync
  useEffect(() => {
    if (!storefront?.seo) return;
    document.title = pickText(storefront.seo.metaTitle, locale);
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute('content', pickText(storefront.seo.metaDescription, locale));
    }
  }, [storefront?.seo, locale]);

  useEffect(() => {
    try {
      window.localStorage.setItem('mips_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem('mips_wishlist_v1', JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  const fetchStorefront = useCallback(async () => {
    try {
      let loaded: StorefrontPayload | null = null;
      try {
        const res = await fetch('/api/storefront');
        const ctype = res.headers.get('content-type') || '';
        if (res.ok && ctype.includes('application/json')) {
          loaded = (await res.json()) as StorefrontPayload;
        }
      } catch {
        // Static hosting (e.g., Cloudflare Pages) has no /api server
      }

      if (!loaded) {
        try {
          const fsPayload = await fetchFirestoreStorefront<StorefrontPayload>();
          if (fsPayload && fsPayload.product) {
            loaded = fsPayload;
          }
        } catch {
          // Ignore Firestore cold read fallback
        }
      }

      if (!loaded) {
        const fallbackRes = await fetch('/storefront-defaults.json');
        if (fallbackRes.ok) {
          loaded = (await fallbackRes.json()) as StorefrontPayload;
        }
      }

      if (loaded) {
        setStorefront(loaded);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStorefront();
  }, [fetchStorefront]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashLocation();
      setParsedRoute(next);
      if (next.color) {
        setSelectedColor(next.color);
      }
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [parsedRoute.route, parsedRoute.policySlug]);

  const navigateTo = useCallback(
    (route: AppRoute, explicitHash?: string) => {
      window.scrollTo(0, 0);
      if (explicitHash) {
        window.location.hash = explicitHash;
        return;
      }
      switch (route) {
        case 'home':
          window.location.hash = '/';
          break;
        case 'product':
          window.location.hash = `/product?color=${selectedColor}`;
          break;
        case 'checkout':
          window.location.hash = '/checkout';
          break;
        case 'track':
          window.location.hash = '/track';
          break;
        case 'account':
          window.location.hash = '/account';
          break;
        case 'policy':
          window.location.hash = '/policies/privacy';
          break;
        case 'size-guide':
          window.location.hash = '/size-guide';
          break;
        case 'contact':
          window.location.hash = '/contact';
          break;
        case 'admin':
          window.location.hash = '/admin';
          break;
        default:
          window.location.hash = '/';
      }
    },
    [selectedColor],
  );

  const openProductColor = (color?: ColorKey) => {
    const nextColor = color || selectedColor;
    setSelectedColor(nextColor);
    navigateTo('product', `/product?color=${nextColor}`);
  };

  const toggleWishlist = async (colorKey: ColorKey) => {
    const next = wishlist.includes(colorKey)
      ? wishlist.filter((k) => k !== colorKey)
      : [...wishlist, colorKey];
    setWishlist(next);

    if (customerToken) {
      const res = await fetch('/api/account/wishlist', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ wishlist: next }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.customer) setCustomerProfile(data.customer as CustomerPublicProfile);
      }
    }
  };

  const handleCustomerAuthSuccess = (token: string, customer: CustomerPublicProfile) => {
    setCustomerToken(token);
    setCustomerProfile(customer);
    const mergedWishlist = Array.from(new Set([...wishlist, ...customer.wishlist]));
    setWishlist(mergedWishlist);
    if (mergedWishlist.length !== customer.wishlist.length) {
      fetch('/api/account/wishlist', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ wishlist: mergedWishlist }),
      }).catch(() => {});
    }
  };

  const addToCart = (incoming: CartItemInput) => {
    if (!storefront) return;
    const maxAllowed = getEffectiveMaxQuantity(
      storefront.product,
      incoming.colorKey,
      incoming.size,
    );
    if (maxAllowed <= 0) return;

    setCart((prev) => {
      const idx = prev.findIndex(
        (it) => it.colorKey === incoming.colorKey && it.size === incoming.size,
      );
      if (idx === -1) {
        return [
          ...prev,
          { ...incoming, quantity: clampQuantity(incoming.quantity, maxAllowed) },
        ];
      }
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        quantity: clampQuantity(next[idx].quantity + incoming.quantity, maxAllowed),
      };
      return next;
    });
  };

  const orderNowDirect = (incoming: CartItemInput) => {
    if (!storefront) return;
    const maxAllowed = getEffectiveMaxQuantity(
      storefront.product,
      incoming.colorKey,
      incoming.size,
    );
    if (maxAllowed <= 0) return;

    setCart([{ ...incoming, quantity: clampQuantity(incoming.quantity, maxAllowed) }]);
    setCartOpen(false);
    navigateTo('checkout', '/checkout');
  };

  const updateCartItemQty = (colorKey: ColorKey, size: string, nextQty: number) => {
    if (!storefront) return;
    const maxAllowed = getEffectiveMaxQuantity(storefront.product, colorKey, size);
    if (maxAllowed <= 0) return;
    setCart((prev) =>
      prev.map((it) =>
        it.colorKey === colorKey && it.size === size
          ? { ...it, quantity: clampQuantity(nextQty, maxAllowed) }
          : it,
      ),
    );
  };

  const removeCartItem = (colorKey: ColorKey, size: string) => {
    setCart((prev) => prev.filter((it) => !(it.colorKey === colorKey && it.size === size)));
  };

  const handleOrderSuccess = (order: OrderRecord) => {
    setLastOrder(order);
    try {
      window.sessionStorage.setItem('mips_last_order_v1', JSON.stringify(order));
    } catch {
      // Ignore sessionStorage quota errors
    }
    setCart([]);
    fetchStorefront();
    navigateTo(
      'thank-you',
      `/thank-you/${encodeURIComponent(order.orderNumber)}?token=${encodeURIComponent(order.trackingToken)}`,
    );
  };

  if (loading || !storefront) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <p className="text-sm font-medium text-[#5C574F]">MIPS STORE...</p>
      </div>
    );
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const design = storefront.design;
  const theme = design?.theme;
  const ctaRadius =
    theme?.buttonRadius === 'square'
      ? '0.35rem'
      : theme?.buttonRadius === 'rounded'
        ? '0.75rem'
        : '9999px';

  const themeVars = {
    '--theme-canvas': theme?.canvasBg || '#FAF8F1',
    '--theme-surface': theme?.surfaceBg || '#F3EFE2',
    '--theme-ink': theme?.inkColor || '#141413',
    '--theme-dark': theme?.darkBg || '#141413',
    '--theme-border': theme?.borderColor || '#E6DFCE',
    '--theme-accent': theme?.accentColor || '#D9C7A8',
    '--theme-cta-radius': ctaRadius,
  } as React.CSSProperties;

  const homeSections = normalizeHomeSections(design?.sections);

  return (
    <FirestoreErrorBoundary>
    <div
      className="min-h-screen flex flex-col"
      style={{
        ...themeVars,
        backgroundColor: parsedRoute.route === 'admin' ? '#FFFFFF' : 'var(--theme-canvas)',
        color: parsedRoute.route === 'admin' ? '#141413' : 'var(--theme-ink)',
      }}
    >
      <Header
        locale={locale}
        onChangeLocale={setLocale}
        t={t}
        contact={storefront.contact}
        design={design}
        activeRoute={parsedRoute.route}
        onNavigate={navigateTo}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isSignedIn={Boolean(customerToken && customerProfile)}
        onOpenCart={() => setCartOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="flex-1">
        {parsedRoute.route === 'home' &&
          homeSections.map((sec) => {
            if (!sec.enabled) return null;
            switch (sec.id) {
              case 'hero':
                return (
                  <HeroSlider
                    key="hero"
                    slides={storefront.slides}
                    locale={locale}
                    t={t}
                    priceMad={storefront.product.priceMad}
                    compareAtMad={storefront.product.compareAtMad}
                    onSelectColorAndView={openProductColor}
                    showHero={true}
                    showTrustStrip={false}
                  />
                );
              case 'trustStrip':
                return (
                  <HeroSlider
                    key="trustStrip"
                    slides={storefront.slides}
                    locale={locale}
                    t={t}
                    priceMad={storefront.product.priceMad}
                    compareAtMad={storefront.product.compareAtMad}
                    onSelectColorAndView={openProductColor}
                    showHero={false}
                    showTrustStrip={true}
                  />
                );
              case 'quickConfigure':
                return (
                  <QuickConfigureSection
                    key="quickConfigure"
                    product={storefront.product}
                    locale={locale}
                    t={t}
                    copy={design?.copy}
                    onOpenProduct={openProductColor}
                    onNavigate={navigateTo}
                  />
                );
              case 'midBanner':
                return (
                  <MidBannerSection
                    key="midBanner"
                    locale={locale}
                    t={t}
                    copy={design?.copy}
                  />
                );
              case 'detailsSplit':
                return (
                  <DetailsSplitSection
                    key="detailsSplit"
                    product={storefront.product}
                    locale={locale}
                    t={t}
                    copy={design?.copy}
                    onOpenProduct={openProductColor}
                  />
                );
              case 'anglesGallery':
                return (
                  <AnglesGallerySection
                    key="anglesGallery"
                    product={storefront.product}
                    t={t}
                    onOpenProduct={openProductColor}
                  />
                );
              case 'catalog':
                return (
                  <CatalogSection
                    key="catalog"
                    product={storefront.product}
                    categories={storefront.categories}
                    locale={locale}
                    t={t}
                    searchQuery={searchQuery}
                    wishlist={wishlist}
                    onToggleWishlist={toggleWishlist}
                    onOpenProduct={openProductColor}
                  />
                );
              case 'video':
                return (
                  <CraftVideoSection
                    key="video"
                    video={storefront.video}
                    product={storefront.product}
                    locale={locale}
                    t={t}
                    onOpenProduct={openProductColor}
                  />
                );
              case 'stepsGuide':
                return (
                  <StepsGuideSection
                    key="stepsGuide"
                    product={storefront.product}
                    t={t}
                    onOpenProduct={openProductColor}
                  />
                );
              case 'faq':
                return (
                  <FaqSection
                    key="faq"
                    locale={locale}
                    t={t}
                    copy={design?.copy}
                    onNavigate={navigateTo}
                  />
                );
              case 'reviews':
                return (
                  <ReviewsSection
                    key="reviews"
                    reviews={storefront.reviews}
                    product={storefront.product}
                    locale={locale}
                    t={t}
                    onOpenProduct={openProductColor}
                  />
                );
              default:
                return null;
            }
          })}

        {parsedRoute.route === 'product' && (
          <ProductDetailView
            product={storefront.product}
            selectedColor={selectedColor}
            onSelectColor={(color) => {
              setSelectedColor(color);
              window.history.replaceState(null, '', `#/product?color=${color}`);
            }}
            locale={locale}
            t={t}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            reviews={storefront.reviews}
            onReviewSubmitted={fetchStorefront}
            onBackHome={() => navigateTo('home', '/')}
            onAddToCart={addToCart}
            onOrderNow={orderNowDirect}
          />
        )}

        {parsedRoute.route === 'checkout' && (
          <CheckoutView
            items={cart}
            product={storefront.product}
            delivery={storefront.delivery}
            locale={locale}
            t={t}
            customer={customerProfile}
            customerToken={customerToken}
            onUpdateQty={updateCartItemQty}
            onRemoveItem={removeCartItem}
            onBackToStore={() => navigateTo('home', '/')}
            onOrderSuccess={handleOrderSuccess}
          />
        )}

        {parsedRoute.route === 'thank-you' && (
          <ThankYouView
            orderNumber={parsedRoute.orderNumber || ''}
            trackingToken={parsedRoute.token || ''}
            initialOrder={
              lastOrder && lastOrder.orderNumber === parsedRoute.orderNumber
                ? lastOrder
                : null
            }
            locale={locale}
            t={t}
            onTrackOrder={(orderNumber, token) =>
              navigateTo(
                'track',
                `/track?code=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(token)}`,
              )
            }
            onBackToStore={() => navigateTo('home', '/')}
            onOrderCancelled={fetchStorefront}
          />
        )}

        {parsedRoute.route === 'track' && (
          <TrackOrderView
            initialCode={parsedRoute.orderNumber}
            initialToken={parsedRoute.token}
            locale={locale}
            t={t}
            onBackToStore={() => navigateTo('home', '/')}
          />
        )}

        {parsedRoute.route === 'account' && (
          <CustomerAccountView
            locale={locale}
            t={t}
            product={storefront.product}
            delivery={storefront.delivery}
            customerToken={customerToken}
            customer={customerProfile}
            wishlist={wishlist}
            initialTab={parsedRoute.accountTab}
            onAuthSuccess={handleCustomerAuthSuccess}
            onCustomerUpdated={setCustomerProfile}
            onLogout={() => {
              setCustomerToken(null);
              setCustomerProfile(null);
            }}
            onToggleWishlist={toggleWishlist}
            onOpenProduct={openProductColor}
            onTrackOrder={(orderNumber, token) =>
              navigateTo(
                'track',
                `/track?code=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(token)}`,
              )
            }
          />
        )}

        {(parsedRoute.route === 'policy' ||
          parsedRoute.route === 'size-guide' ||
          parsedRoute.route === 'contact') && (
          <LegalAndInfoView
            mode={
              parsedRoute.route === 'size-guide'
                ? 'size-guide'
                : parsedRoute.route === 'contact'
                  ? 'contact'
                  : 'policy'
            }
            activeSlug={parsedRoute.policySlug}
            policies={storefront.policies}
            product={storefront.product}
            contact={storefront.contact}
            locale={locale}
            t={t}
            onNavigate={navigateTo}
            onOpenProduct={() => openProductColor()}
          />
        )}

        {parsedRoute.route === 'admin' && (
          <div className="bg-white min-h-[70vh]">
            <AdminDashboard
              locale={locale}
              t={t}
              adminToken={adminToken}
              onSetAdminToken={setAdminToken}
              onStorefrontUpdated={fetchStorefront}
              onPreviewStore={() => navigateTo('home', '/')}
              fallbackStorefront={storefront}
            />
          </div>
        )}
      </main>

      <Footer
        contact={storefront.contact}
        design={design}
        locale={locale}
        t={t}
        onNavigate={navigateTo}
      />

      {parsedRoute.route !== 'admin' && (
        <FloatingWhatsApp
          contact={storefront.contact}
          enabled={storefront.general.floatingWhatsappEnabled}
          t={t}
          liftAboveStickyBar={parsedRoute.route === 'product'}
        />
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        product={storefront.product}
        locale={locale}
        t={t}
        onUpdateQty={updateCartItemQty}
        onRemoveItem={removeCartItem}
        onProceedCheckout={() => {
          setCartOpen(false);
          navigateTo('checkout', '/checkout');
        }}
      />
    </div>
    </FirestoreErrorBoundary>
  );
}
