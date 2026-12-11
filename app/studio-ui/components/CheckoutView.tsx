import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import {getColorVariant,getEffectiveMaxQuantity,pickText,sortCitiesForLocale,type CartItemInput,type ColorKey,type CustomerPublicProfile,type DeliverySettings,type Locale,type ProductConfig} from '../shared/commerce';
import {commerce,orderId} from '@/lib/commerce-client';
import {checkoutCopy} from '@/lib/checkout';
import {studioPrice,studioVariant} from '../catalog';
import type {Translations} from '../shared/i18n';

interface CheckoutViewProps {
  items:CartItemInput[];
  product:ProductConfig;
  delivery:DeliverySettings;
  locale:Locale;
  t:Translations;
  customer:CustomerPublicProfile|null;
  configured:boolean;
  onUpdateQty:(color:ColorKey,size:string,qty:number)=>void;
  onRemoveItem:(color:ColorKey,size:string)=>void;
  onBackToStore:()=>void;
  onOrderSuccess:()=>void;
}

const retryQuote={en:'Retry price calculation',fr:'Recalculer le total',ar:'إعادة حساب المجموع'};
const otherCity={en:'Other locality',fr:'Autre localité',ar:'مدينة أو منطقة أخرى'};
const couponCopy={
  label:{fr:'Code promo',ar:'رمز التخفيض',en:'Promo code'},apply:{fr:'Appliquer',ar:'تطبيق',en:'Apply'},remove:{fr:'Retirer',ar:'إزالة',en:'Remove'},
  invalid:{fr:'Code promo invalide ou expiré.',ar:'رمز التخفيض غير صالح أو منتهي.',en:'Invalid or expired promo code.'},
  combine:{fr:'Ce code ne se cumule pas avec l’offre packs déjà appliquée.',ar:'لا يمكن الجمع بين هذا الرمز وعرض الأزواج المطبق.',en:'This code cannot be combined with the pack offer already applied.'},
  offer:{fr:'Remise offre packs',ar:'تخفيض عرض الأزواج',en:'Pack offer discount'},coupon:{fr:'Remise code promo',ar:'تخفيض الرمز',en:'Promo code discount'},
};

export const CheckoutView:React.FC<CheckoutViewProps>=({items,product,delivery,locale,t,customer,configured,onUpdateQty,onRemoveItem,onBackToStore,onOrderSuccess})=>{
  const saved=customer?.addresses[0];
  const [fullName,setFullName]=useState(customer?.fullName??'');
  const [phone,setPhone]=useState(customer?.phone??'');
  const [cityId,setCityId]=useState('');
  const [customCity,setCustomCity]=useState(saved?.cityId??'');
  const [address,setAddress]=useState(saved?.address??'');
  const [note,setNote]=useState('');
  const [errorMsg,setErrorMsg]=useState('');
  const [revision,refreshQuote]=useState(0);
  const [priced,setPriced]=useState<{key:string;subtotal:number;discount:number;offer_discount?:number;coupon_discount?:number;shipping:number;total:number}|null>(null);
  const [couponInput,setCouponInput]=useState('');
  const [coupon,setCoupon]=useState('');
  const [quoteError,setQuoteError]=useState<{key:string;code:string}|null>(null);
  const [submitting,setSubmitting]=useState(false);
  const inFlight=useRef(false);
  const isRtl=locale==='ar';
  const sortedCities=sortCitiesForLocale(delivery.cities,locale);
  const lines=items.map(item=>({sku:studioVariant(product,item.colorKey,item.size)?.sku??'',qty:item.quantity}))
    .sort((a,b)=>a.sku.localeCompare(b.sku));
  const quoteKey=JSON.stringify({action:'quote',items:lines,...(coupon?{coupon}:{})});
  const currentQuote=priced?.key===quoteKey&&quoteError?.key!==quoteKey?priced:null;
  const currentError=quoteError?.key===quoteKey?quoteError.code:null;
  const hasItems=items.length>0;
  const subtotal=items.reduce((total,item)=>total+item.quantity*studioPrice(product,item.colorKey,item.size),0);

  useEffect(()=>{
    if(!configured||!hasItems)return;
    let active=true;
    commerce(JSON.parse(quoteKey)).then(data=>{
      if(active){
        setQuoteError(null);
        setPriced({key:quoteKey,...data});
      }
    }).catch(error=>{
      if(active)setQuoteError({key:quoteKey,code:error instanceof Error?error.message:''});
    });
    return ()=>{active=false;};
  },[configured,hasItems,quoteKey,revision]);

  const handleSelectSavedAddress=(id:string)=>{
    const selected=customer?.addresses.find(item=>item.id===id);
    if(!selected)return;
    setCityId('other');
    setCustomCity(selected.cityId);
    setAddress(selected.address);
    setPhone(selected.phone||customer?.phone||'');
  };

  const handleSubmit=async(event:React.FormEvent)=>{
    event.preventDefault();
    if(!configured||inFlight.current)return;
    const city=cityId==='other'?customCity:delivery.cities.find(item=>item.id===cityId)?.city[locale]??'';
    if(!currentQuote||!lines.length||lines.some(item=>!item.sku))return;
    const payload={action:'order',customer:fullName,phone,city,address,notes:note,items:lines,expected:currentQuote.total,...(coupon?{coupon}:{})};
    setErrorMsg('');
    inFlight.current=true;
    setSubmitting(true);
    try{
      const {id,key}=await orderId(payload);
      await commerce({...payload,id});
      try{sessionStorage.removeItem(key)}catch{}
      onOrderSuccess();
    }catch(error){
      const code=error instanceof Error?error.message:'';
      const messages:Record<string,string>={stock_unavailable:checkoutCopy.stock_unavailable[locale],price_changed:checkoutCopy.price_changed[locale],rate_limited:checkoutCopy.rate_limited[locale]};
      setErrorMsg(messages[code]??t.checkout.errors.generic);
      if(['price_changed','stock_unavailable','delivery_unavailable'].includes(code)){
        setPriced(null);
        refreshQuote(previous=>previous+1);
      }
    }finally{
      inFlight.current=false;
      setSubmitting(false);
    }
  };

  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5C574F] hover:text-[#111111] cursor-pointer"
        >
          {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t.pdp.backToCatalog}</span>
        </button>
      </div>

      <div className="mb-8">
        <p className="text-xs font-semibold text-[#6E655A] mb-1">
          {customer ? `${t.checkout.signedInBadge} · ${customer.fullName}` : t.checkout.guestBadge}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111]">
          {t.checkout.title}
        </h1>
        <p className="text-sm text-[#5C574F] mt-1">{t.checkout.subtitle}</p>
        {!customer && (
          <a href={`/${locale}/account?next=checkout`} data-testid="checkout-sign-in" className="inline-block mt-2 text-xs font-semibold underline underline-offset-4 text-[#141413]">
            {locale === 'ar' ? 'لديك حساب؟ سجّل الدخول لملء معلوماتك تلقائياً' : locale === 'en' ? 'Have an account? Sign in to fill in your details' : 'Déjà client ? Connectez-vous pour remplir vos informations'}
          </a>
        )}
      </div>

      {items.length === 0 ? (
        <div className="p-10 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg text-center space-y-4">
          <p className="text-base font-semibold text-[#111111]">{t.checkout.emptyCartError}</p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-6 py-3 bg-[#111111] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {t.cart.browseClogs}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-5 bg-white border border-[#EAE2D6] rounded-lg p-5 sm:p-7"
          >
            {customer && customer.addresses.length > 0 && (
              <div>
                <label htmlFor="saved-address-select" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.savedAddressesLabel}
                </label>
                <select
                  id="saved-address-select"
                  onChange={(e) => handleSelectSavedAddress(e.target.value)}
                  className="w-full h-[42px] px-3.5 text-sm bg-[#F7F4EF] border border-[#DED4C4] rounded-md text-[#111111]"
                >
                  {customer.addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label} — {addr.address}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.fullName} *
                </label>
                <input
                  id="checkout-name"
                  autoComplete="name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.checkout.fullNamePlaceholder}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
                />
              </div>


            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.phone} *
                </label>
                <input
                  id="checkout-phone"
                  autoComplete="tel"
                  inputMode="tel"
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.checkout.phonePlaceholder}
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] font-mono-num focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label htmlFor="checkout-city" className="block text-xs font-semibold text-[#111111] mb-1.5">
                  {t.checkout.city} *
                </label>
                <select
                  id="checkout-city"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  required
                  className="w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="" disabled>{locale==='ar'?'اختر المدينة':locale==='fr'?'Choisir une ville':'Select your city'}</option>
                  {sortedCities.filter(c=>c.id!=='other').map((c) => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.city, locale)} —{' '}
                      {c.freeDelivery ? t.checkout.free : `${c.feeMad} ${t.catalog.mad}`}
                      {c.estimatedDays && c.estimatedDays !== 'Configurable in Admin'
                        ? ` (${c.estimatedDays})`
                        : ''}
                    </option>
                  ))}
                  <option value="other">{otherCity[locale]}</option>
                </select>
                {cityId==='other'&&<input aria-label={otherCity[locale]} value={customCity} onChange={event=>setCustomCity(event.target.value)} required maxLength={80} className="mt-2 w-full h-[42px] px-3.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111]"/>}
              </div>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.address} *
              </label>
              <textarea
                id="checkout-address"
                autoComplete="street-address"
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.checkout.addressPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label htmlFor="checkout-note" className="block text-xs font-semibold text-[#111111] mb-1.5">
                {t.checkout.note}
              </label>
              <input
                id="checkout-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.checkout.notePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DED4C4] rounded-md text-[#111111] focus:outline-none focus:border-[#111111]"
              />
            </div>

            {/* Cash on Delivery Only Box */}
            <div className="p-4 bg-[#F7F4EF] border border-[#EAE2D6] rounded-md flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#111111]">{t.checkout.paymentCodOnly}</p>
                <p className="text-xs text-[#5C574F] mt-0.5">{t.checkout.paymentCodDesc}</p>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-medium rounded-md">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting||!configured||!currentQuote||!hasItems}
              className="w-full py-3.5 px-6 bg-[#111111] text-white text-sm font-semibold rounded-md hover:bg-[#2A2825] disabled:bg-[#8A8277] transition-colors cursor-pointer"
            >
              {submitting
                ? t.checkout.submitting
                : `${t.checkout.confirmOrder} · ${currentQuote?.total??subtotal} ${t.catalog.mad}`}
            </button>
          </form>

          {/* Summary with Product Image & Live Editable Quantity */}
          <aside className="lg:col-span-5 bg-[#F7F4EF] border border-[#EAE2D6] rounded-lg p-5 sm:p-6 space-y-5">
            <h2 className="text-base font-bold text-[#111111]">{t.checkout.summaryTitle}</h2>

            <div className="space-y-4">
              {items.map((item) => {
                const color = getColorVariant(product, item.colorKey);
                if (!color) return null;
                const maxAllowed = getEffectiveMaxQuantity(product, item.colorKey, item.size);
                const img =
                  color.images[0]?.thumb || color.images[0]?.url ||
                  '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.webp';

                return (
                  <div
                    key={`${item.colorKey}-${item.size}`}
                    className="flex gap-3.5 pb-4 border-b border-[#DED4C4]"
                  >
                    <img
                      src={img}
                      alt={pickText(color.name, locale)}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 object-cover rounded-md bg-white border border-[#DED4C4] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#111111]">
                            {pickText(product.title, locale)}
                          </p>
                          <p className="text-xs text-[#5C574F] mt-0.5">
                            {t.cart.color}: {pickText(color.name, locale)} · {t.cart.size}: {item.size}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.colorKey, item.size)}
                          aria-label={`${t.cart.remove} ${pickText(color.name, locale)} ${item.size}`}
                          className="text-[#8A8277] hover:text-[#111111] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center bg-white border border-[#DED4C4] rounded-md">
                          <button
                            type="button"
                            aria-label={`Decrease checkout quantity ${pickText(color.name, locale)}`}
                            disabled={item.quantity <= 1}
                            onClick={() => onUpdateQty(item.colorKey, item.size, item.quantity - 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#BDB6AC] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            data-testid="checkout-item-qty"
                            className="w-8 text-center text-xs font-bold tabular-nums"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase checkout quantity ${pickText(color.name, locale)}`}
                            disabled={item.quantity >= maxAllowed}
                            onClick={() => onUpdateQty(item.colorKey, item.size, item.quantity + 1)}
                            className="w-8 h-8 flex items-center justify-center text-[#111111] disabled:text-[#BDB6AC] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-[#111111] tabular-nums">
                          {item.quantity * studioPrice(product,item.colorKey,item.size)} {t.catalog.mad}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="checkout-coupon" className="text-xs font-semibold text-[#5C574F]">{couponCopy.label[locale]}</label>
              <div className="flex gap-2">
                <input id="checkout-coupon" value={coupon||couponInput} onChange={event=>{setCoupon('');setCouponInput(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,'').slice(0,30));}}
                  dir="ltr" autoComplete="off" className="flex-1 min-w-0 rounded-md border border-[#DED4C4] bg-white px-3 py-2 text-sm uppercase" placeholder="MIPS10"/>
                {coupon?<button type="button" onClick={()=>{setCoupon('');setCouponInput('');}} className="rounded-md border border-[#111111] px-3 text-xs font-semibold cursor-pointer">{couponCopy.remove[locale]}</button>
                  :<button type="button" disabled={couponInput.length<2} onClick={()=>setCoupon(couponInput)} className="rounded-md bg-[#111111] px-3 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer">{couponCopy.apply[locale]}</button>}
              </div>
            </div>
            {currentError&&<div role="alert" className="space-y-2 text-xs text-red-700"><p>{currentError==='stock_unavailable'?t.checkout.errors.outOfStock:currentError==='coupon_invalid'?couponCopy.invalid[locale]:currentError==='coupon_not_combinable'?couponCopy.combine[locale]:t.checkout.errors.generic}</p>
              {coupon&&['coupon_invalid','coupon_not_combinable'].includes(currentError)?<button type="button" className="underline" onClick={()=>{setCoupon('');setCouponInput('');}}>{couponCopy.remove[locale]}</button>
              :<button type="button" className="underline" onClick={()=>{setPriced(null);refreshQuote(previous=>previous+1);}}>{retryQuote[locale]}</button>}</div>}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[#5C574F]">
                <span>{t.checkout.subtotal}</span>
                <span className="font-semibold text-[#111111] tabular-nums">
                  {currentQuote?.subtotal??subtotal} {t.catalog.mad}
                </span>
              </div>

              {(currentQuote?.offer_discount??0)>0&&<div data-testid="checkout-offer-discount" className="flex items-center justify-between text-[#2F6B3A] font-semibold">
                <span>{couponCopy.offer[locale]}</span><span className="tabular-nums">−{currentQuote?.offer_discount} {t.catalog.mad}</span></div>}
              {(currentQuote?.coupon_discount??0)>0&&<div className="flex items-center justify-between text-[#2F6B3A] font-semibold">
                <span>{couponCopy.coupon[locale]}</span><span className="tabular-nums">−{currentQuote?.coupon_discount} {t.catalog.mad}</span></div>}
              <div className="flex items-center justify-between text-[#5C574F]">
                <span>{t.checkout.shipping}</span>
                <span className="font-semibold text-[#111111] tabular-nums">
                  {currentQuote?currentQuote.shipping===0?t.checkout.free:`${currentQuote.shipping} ${t.catalog.mad}`:'—'}
                </span>
              </div>

              <div className="pt-3 border-t border-[#DED4C4] flex items-center justify-between">
                <span className="font-bold text-[#111111]">{t.checkout.total}</span>
                <span
                  data-testid="checkout-total"
                  className="text-xl font-bold text-[#111111] tabular-nums"
                >
                  {currentQuote?`${currentQuote.total} ${t.catalog.mad}`:'—'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};
