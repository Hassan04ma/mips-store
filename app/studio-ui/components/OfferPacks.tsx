'use client';
import {nextPackHint,packTotal,type Tier} from '@/lib/offer-pricing';
import type {Locale} from '../shared/commerce';

export type StudioOffer={code:string;tiers:Tier[];products:string[]}|null|undefined;

const copy={
  fr:{title:'Offre packs — mélangez couleurs et pointures',pair:(n:number)=>n===1?'1 paire':`${n} paires`,save:(n:number)=>`Économisez ${n} MAD`,
    popular:'Le plus choisi',free:'Livraison gratuite · Paiement à la livraison',auto:'La remise s’applique automatiquement au panier.',
    hint:(m:number,q:number,t:number,s:number)=>`Ajoutez ${m===1?'1 paire':m+' paires'} pour passer à ${q} paires à ${t} MAD (−${s} MAD).`,
    saved:'Vous économisez',choose:'Choisir'},
  ar:{title:'عرض الأزواج — اختر ألواناً ومقاسات مختلفة',pair:(n:number)=>n===1?'زوج واحد':n===2?'زوجان':`${n} أزواج`,save:(n:number)=>`وفّر ${n} درهم`,
    popular:'الأكثر طلباً',free:'توصيل مجاني · الدفع عند الاستلام',auto:'يُطبَّق التخفيض تلقائياً في السلة.',
    hint:(m:number,q:number,t:number,s:number)=>`أضف ${m===1?'زوجاً واحداً':m+' أزواج'} لتحصل على ${q} أزواج بـ${t} درهم (وفّر ${s} درهم).`,
    saved:'وفّرت',choose:'اختيار'},
  en:{title:'Pack offer — mix colours and sizes',pair:(n:number)=>n===1?'1 pair':`${n} pairs`,save:(n:number)=>`Save ${n} MAD`,
    popular:'Most chosen',free:'Free delivery · Cash on delivery',auto:'The discount is applied automatically in the cart.',
    hint:(m:number,q:number,t:number,s:number)=>`Add ${m===1?'1 more pair':m+' more pairs'} to get ${q} pairs for ${t} MAD (−${s} MAD).`,
    saved:'You save',choose:'Choose'},
};

/** Pack cards on the product page. Selecting a card sets the quantity; prices are recomputed on the server. */
export function OfferPacks({offer,unitPrice,locale,quantity,maxQuantity,onChoose}:{offer:StudioOffer;unitPrice:number;locale:Locale;quantity:number;maxQuantity:number;onChoose:(qty:number)=>void}){
  if(!offer?.tiers.length||unitPrice<=0)return null;
  const c=copy[locale];
  const options=[{qty:1,total:unitPrice},...offer.tiers.filter(tier=>tier.total<tier.qty*unitPrice)].slice(0,4);
  const popular=options.at(-1)?.qty;
  return <section data-testid="offer-packs" aria-label={c.title} className="space-y-2">
    <p className="text-xs font-bold uppercase tracking-wide text-[#141413]">{c.title}</p>
    <div role="radiogroup" className="grid grid-cols-3 gap-2">
      {options.map(option=>{
        const selected=quantity===option.qty;
        const saving=option.qty*unitPrice-option.total;
        const disabled=option.qty>maxQuantity;
        return <button key={option.qty} type="button" role="radio" aria-checked={selected} disabled={disabled} onClick={()=>onChoose(option.qty)}
          className={`relative rounded-xl border px-2 py-3 text-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${selected?'border-[#141413] bg-[#141413] text-white':'border-[#E6DFCE] bg-white text-[#141413] hover:border-[#141413]'}`}>
          {option.qty===popular&&option.qty>1&&<span className={`absolute -top-2 inset-x-0 mx-auto w-max rounded-full px-2 py-0.5 text-[10px] font-bold ${selected?'bg-[#E7D8C3] text-[#141413]':'bg-[#141413] text-white'}`}>{c.popular}</span>}
          <span className="block text-xs font-semibold">{c.pair(option.qty)}</span>
          <span className="block text-lg font-extrabold tabular-nums">{option.total} MAD</span>
          <span className={`block text-[11px] font-semibold ${saving>0?(selected?'text-[#E7D8C3]':'text-[#2F6B3A]'):'opacity-0'}`}>{saving>0?c.save(saving):'·'}</span>
        </button>;
      })}
    </div>
    <p className="text-[11px] text-[#6E655A]">{c.auto} {c.free}</p>
  </section>;
}

/** Cart / checkout summary helper: savings line and the next-pack suggestion (display only). */
export function OfferCartSummary({offer,unitPrices,locale}:{offer:StudioOffer;unitPrices:number[];locale:Locale}){
  if(!offer?.tiers.length||!unitPrices.length)return null;
  const c=copy[locale];
  const {saving}=packTotal(unitPrices,offer.tiers);
  const hint=nextPackHint(unitPrices.length,Math.max(...unitPrices),offer.tiers);
  return <div data-testid="offer-cart-summary" className="space-y-1.5">
    {saving>0&&<p className="flex justify-between text-sm font-semibold text-[#2F6B3A]"><span>{c.saved}</span><span className="tabular-nums">−{saving} MAD</span></p>}
    {hint&&<p className="rounded-lg bg-[#F3EFE2] px-3 py-2 text-xs font-semibold text-[#141413]">{c.hint(hint.missing,hint.qty,hint.total,hint.saving)}</p>}
  </div>;
}

export function displayTotal(offer:StudioOffer,unitPrices:number[]){
  const list=unitPrices.reduce((sum,price)=>sum+price,0);
  if(!offer?.tiers.length)return {list,total:list,saving:0};
  return packTotal(unitPrices,offer.tiers);
}
