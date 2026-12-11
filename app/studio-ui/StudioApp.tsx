'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection } from './components/CatalogSection';
import { CheckoutView } from './components/CheckoutView';
import { CraftVideoSection } from './components/CraftVideoSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Header, type AppRoute } from './components/Header';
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
import { TrustGrid } from './components/TrustGrid';
import { displayTotal } from './components/OfferPacks';
import { MoreModels } from './components/MoreModels';
import {
  clampQuantity,
  getEffectiveMaxQuantity,
  normalizeHomeSections,
  type CartItemInput,
  type ColorKey,
  type ProductConfig,
  type Locale,
} from './shared/commerce';
import { TRANSLATIONS } from './shared/i18n';


import {syncFavorites,writeWishlist} from '@/app/customer-actions';
import {readFavorites,writeFavorites} from '@/lib/favorites-client';
import {loadCart,storeCart} from '@/lib/browser-cart';
import {colorSlugs,studioColor,studioPrice,studioVariant} from './catalog';
import {track,type TrackingItem} from '@/lib/tracking-shared';
import type {StudioStorefront} from './storefront';
import type {CustomerPublicProfile} from './shared/commerce';

function productPath(locale:Locale,color:ColorKey){
  return `/${locale}/product/${colorSlugs[color]}`;
}

type Props={
  locale:Locale;
  initialPage:string;
  initialColor?:ColorKey;
  storefront:StudioStorefront;
  customer:CustomerPublicProfile|null;
};

function cartOutsideStudio(product:ProductConfig){
  const shown=new Set(product.colors.flatMap(color=>Object.values(color.variants??{}).map(variant=>variant.sku)));
  return loadCart().filter(item=>!shown.has(item.sku));
}

function readStorage(key:string):unknown {
  try{return JSON.parse(window.localStorage.getItem(key)??'null')}catch{return null}
}

export default function StudioApp({locale,initialPage,initialColor,storefront,customer}:Props) {
  const [route,setRoute]=useState<AppRoute>(initialPage as AppRoute);
  const [selectedColor,setSelectedColor]=useState<ColorKey>(initialColor??storefront.product.colors.find(color=>color.enabled)?.key??'beige');
  const [cart,setCart]=useState<CartItemInput[]>([]);
  const [directItems,setDirectItems]=useState<CartItemInput[]|null>(null);
  const [wishlist,setWishlist]=useState<ColorKey[]>(customer?.wishlist??[]);
  const [ready,setReady]=useState(false);
  const [cartOpen,setCartOpen]=useState(false);
  const [searchQuery,setSearchQuery]=useState('');
  const t=TRANSLATIONS[locale];

  useEffect(()=>{
    let active=true;
    queueMicrotask(()=>{
      if(!active)return;
      const variants=storefront.product.colors.flatMap(color=>Object.entries(color.variants??{}).map(([size,variant])=>({size,colorKey:color.key,sku:variant.sku})));
      const savedLines=loadCart();
      const legacy=readStorage('mips_cart_v1');
      const unique=new Map<string,CartItemInput>();
      for(const line of savedLines){
        const item=variants.find(variant=>variant.sku===line.sku);
        if(item)unique.set(item.sku,{colorKey:item.colorKey,size:item.size,quantity:line.qty});
      }
      if(Array.isArray(legacy)){
        for(const item of legacy){
          const variant=variants.find(record=>record.colorKey===item?.colorKey&&record.size===item?.size);
          if(variant&&!unique.has(variant.sku)&&Number.isSafeInteger(item.quantity)&&item.quantity>0){
            unique.set(variant.sku,{colorKey:variant.colorKey,size:variant.size,quantity:clampQuantity(item.quantity,10)});
          }
        }
      }
      setCart([...unique.values()]);
      // Favourites: one list for the whole store (old browser lists are migrated once), merged into the account.
      const local=readFavorites().map(slug=>studioColor(slug)).filter((color):color is ColorKey=>Boolean(color)&&storefront.product.colors.some(item=>item.key===color));
      setWishlist(previous=>[...new Set([...previous,...local])]);
      if(customer){
        syncFavorites(local.map(color=>colorSlugs[color])).then(saved=>{
          if(!active||!saved)return;
          const fromAccount=saved.map(slug=>studioColor(slug)).filter((color):color is ColorKey=>Boolean(color));
          setWishlist(previous=>[...new Set([...previous,...fromAccount])]);
        }).catch(()=>{});
      }
      // Links from the old store pages: /fr?cart=1 opens the cart, /fr?q=… pre-fills the search.
      const params=new URLSearchParams(window.location.search);
      if(params.get('cart')==='1')setCartOpen(true);
      const q=params.get('q');
      if(q)setSearchQuery(q.slice(0,60));
      setReady(true);
    });
    const loadDirect=()=>{
      if(!new URLSearchParams(window.location.search).has('direct')){
        setDirectItems(null);
        return;
      }
      try{
        const raw=JSON.parse(sessionStorage.getItem('mips-studio-direct')??'[]');
        const rows=Array.isArray(raw)?raw.filter(item=>item&&Number.isInteger(item.quantity)&&item.quantity>0&&item.quantity<=10&&studioVariant(storefront.product,item.colorKey,item.size)):[];
        setDirectItems(rows);
      }catch{setDirectItems([]);}
    };
    queueMicrotask(()=>{if(active)loadDirect();});
    const onPop=()=>{
      loadDirect();
      const [, ,screen,color]=window.location.pathname.split('/');
      const selection=studioColor(color??'');
      setRoute((screen||'home') as AppRoute);
      if(selection)setSelectedColor(selection);
    };
    window.addEventListener('popstate',onPop);
    return ()=>{active=false;window.removeEventListener('popstate',onPop);};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per product data; customer is fixed for the page
  },[storefront.product]);

  useEffect(()=>{
    if(!ready)return;
    try{
      if(storefront.configured){
        const lines=cart.flatMap(item=>{
          const variant=studioVariant(storefront.product,item.colorKey,item.size);
          return variant?[{sku:variant.sku,qty:item.quantity}]:[];
        });
        storeCart([...cartOutsideStudio(storefront.product),...lines]);
        window.localStorage.removeItem('mips_cart_v1');
      }
      writeFavorites(wishlist.map(color=>colorSlugs[color]));
    }catch{}
  },[cart,wishlist,ready,storefront.configured,storefront.product]);

  const nonStudioCart=()=>cartOutsideStudio(storefront.product);

  // Marketing events (Meta / TikTok / GA4 / GTM). Ignored when tracking is not configured.
  const trackingItems=(items:CartItemInput[]):TrackingItem[]=>items.flatMap(item=>{
    const variant=studioVariant(storefront.product,item.colorKey,item.size);
    return variant?[{id:variant.sku,quantity:item.quantity,price:variant.price,name:storefront.product.title.fr+' '+colorSlugs[item.colorKey]}]:[];
  });
  useEffect(()=>{
    if(route!=='product')return;
    const color=storefront.product.colors.find(item=>item.key===selectedColor);
    const skus=Object.values(color?.variants??{}).map(variant=>variant.sku);
    if(!skus.length)return;
    const price=studioPrice(storefront.product,selectedColor);
    track('ViewContent',{value:price,contentName:storefront.product.title.fr+' '+colorSlugs[selectedColor],
      items:skus.map(id=>({id,quantity:1,price}))});
  },[route,selectedColor,storefront.product]);
  const checkoutTracked=useRef(false);
  useEffect(()=>{
    if(route!=='checkout'){checkoutTracked.current=false;return;}
    if(!ready||checkoutTracked.current)return;
    const items=trackingItems(directItems??cart);
    if(!items.length)return;
    checkoutTracked.current=true;
    // Same total as the cart (pack offers applied); Purchase still uses the server's final amount.
    const units=items.flatMap(item=>Array.from({length:item.quantity},()=>item.price));
    track('InitiateCheckout',{items,value:storefront.offer?displayTotal(storefront.offer,units).total:units.reduce((sum,price)=>sum+price,0)});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per checkout visit
  },[route,ready,directItems,cart]);
  useEffect(()=>{
    const query=searchQuery.trim();
    if(query.length<2)return;
    const timer=window.setTimeout(()=>track('Search',{searchString:query.slice(0,100)}),900);
    return ()=>window.clearTimeout(timer);
  },[searchQuery]);

  const pathFor=(page:AppRoute,lang:Locale)=>page==='product'
    ?productPath(lang,selectedColor)
    :`/${lang}${page==='home'?'':'/'+page}`;

  const navigateTo=(next:AppRoute,extra?:string)=>{
    const target=next==='track'?'tracking':next==='policy'?'pages/'+(extra?.split('/').at(-1)||'privacy'):next;
    if(['track','account','admin','policy','thank-you'].includes(next)){
      const query=next==='account'&&extra?.startsWith('/account?')?extra.slice('/account'.length):'';
      // Crossing root layouts unloads the storefront stylesheet.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}/${target}${query}`);
      return;
    }
    const path=pathFor(next,locale);
    if(window.location.pathname!==path)window.history.pushState(null,'',path);
    setRoute(next);
    window.scrollTo(0,0);
  };

  const openProductColor=(color?:ColorKey)=>{
    const key=color??selectedColor;
    if(!storefront.product.colors.some(item=>item.key===key&&item.enabled))return;
    setSelectedColor(key);
    const path=productPath(locale,key);
    if(window.location.pathname!==path)window.history.pushState(null,'',path);
    setRoute('product');
    window.scrollTo(0,0);
  };

  const toggleWishlist=async(color:ColorKey)=>{
    const desired=!wishlist.includes(color);
    setWishlist(previous=>desired?[...previous,color]:previous.filter(item=>item!==color));
    if(customer){
      try{
        if(await writeWishlist(colorSlugs[color],desired))return;
      }catch{}
      setWishlist(previous=>desired?previous.filter(item=>item!==color):[...new Set([...previous,color])]);
    }
  };

  const handleOrderSuccess=()=>{
    if(directItems){
      try{sessionStorage.removeItem('mips-studio-direct')}catch{}
    }else{
      try{storeCart(nonStudioCart());window.localStorage.removeItem('mips_cart_v1')}catch{}
      setCart([]);
    }
    // Use the existing receipt layout and its server-owned cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/${locale}/thank-you`);
  };

  const addToCart = (incoming: CartItemInput) => {
    if (!storefront) return;
    const maxAllowed = getEffectiveMaxQuantity(
      storefront.product,
      incoming.colorKey,
      incoming.size,
    );
    if (maxAllowed <= 0) return;
    const added=trackingItems([{...incoming,quantity:clampQuantity(incoming.quantity,maxAllowed)}]);
    if(added.length)track('AddToCart',{items:added,value:added[0].price*added[0].quantity});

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

    const items=[{...incoming,quantity:clampQuantity(incoming.quantity,maxAllowed)}];
    setDirectItems(items);
    try{sessionStorage.setItem('mips-studio-direct',JSON.stringify(items))}catch{}
    setCartOpen(false);
    navigateTo('checkout');
    window.history.replaceState(null,'',`/${locale}/checkout?direct=1`);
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

  const updateDirectItems=(items:CartItemInput[])=>{
    setDirectItems(items);
    try{sessionStorage.setItem('mips-studio-direct',JSON.stringify(items))}catch{}
  };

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
    <div
      className="min-h-screen flex flex-col"
      style={{
        ...themeVars,
        backgroundColor: 'var(--theme-canvas)',
        color: 'var(--theme-ink)',
      }}
    >
      <Header
        locale={locale}
        onChangeLocale={(next) => window.location.assign(pathFor(route, next))}
        t={t}
        contact={storefront.contact}
        design={design}
        activeRoute={route}
        onNavigate={navigateTo}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isSignedIn={Boolean(customer)}
        onOpenCart={() => setCartOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="flex-1">
        {route === 'home' &&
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
                return <TrustGrid key="trustStrip" items={storefront.trust} locale={locale} />;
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
                    sales={storefront.sales}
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
                    reviews={storefront.showcase}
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

        {route === 'product' && storefront.product.colors.some(color=>color.enabled) && (
          <ProductDetailView
            product={storefront.product}
            selectedColor={selectedColor}
            onSelectColor={(color) => {
              setSelectedColor(color);
              window.history.replaceState(null, '', productPath(locale, color));
            }}
            locale={locale}
            t={t}
            wishlist={wishlist}
            onToggleWishlist={toggleWishlist}
            reviews={storefront.reviews}

            onBackHome={() => navigateTo('home', '/')}
            onAddToCart={addToCart}
            offer={storefront.offer}
            whatsapp={storefront.contact.whatsapp?.replace(/\D/g,'')}
            onOrderNow={orderNowDirect}
          />
        )}
        {route === 'product' && (
          <>
            <MoreModels product={storefront.product} current={selectedColor} locale={locale} onOpen={(color)=>{setSelectedColor(color);window.history.pushState(null,'',productPath(locale,color));}} />
            <TrustGrid items={storefront.trust} locale={locale} compact />
            <ReviewsSection id="trust-reviews" reviews={storefront.showcase} product={storefront.product} locale={locale} t={t} onOpenProduct={openProductColor} />
          </>
        )}

        {route === 'checkout' && (
          <CheckoutView
            items={directItems??cart}
            product={storefront.product}
            delivery={storefront.delivery}
            locale={locale}
            t={t}
            customer={customer}
            configured={storefront.configured}
            onUpdateQty={(color,size,qty)=>directItems?
              updateDirectItems(directItems.map(item=>item.colorKey===color&&item.size===size?
                {...item,quantity:clampQuantity(qty,getEffectiveMaxQuantity(storefront.product,color,size))}:item)):
              updateCartItemQty(color,size,qty)}
            onRemoveItem={(color,size)=>directItems?
              updateDirectItems(directItems.filter(item=>item.colorKey!==color||item.size!==size)):
              removeCartItem(color,size)}
            onBackToStore={() => navigateTo('home', '/')}
            onOrderSuccess={handleOrderSuccess}
          />
        )}


        {(route==='size-guide'||route==='contact')&&<LegalAndInfoView
          mode={route}
          policies={[]}
          product={storefront.product}
          contact={storefront.contact}
          locale={locale}
          t={t}
          onNavigate={navigateTo}
          onOpenProduct={openProductColor}
        />}
      </main>

      <Footer
        contact={storefront.contact}
        design={design}
        locale={locale}
        t={t}
        onNavigate={navigateTo}
      />

        <FloatingWhatsApp
          contact={storefront.contact}
          enabled={true}
          t={t}
          liftAboveStickyBar={route === 'product'}
        />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        product={storefront.product}
        locale={locale}
        t={t}
        onUpdateQty={updateCartItemQty}
        onRemoveItem={removeCartItem}
        offer={storefront.offer}
        onProceedCheckout={() => {
          setCartOpen(false);
          setDirectItems(null);
          navigateTo('checkout', '/checkout');
        }}
      />
    </div>
  );
}
