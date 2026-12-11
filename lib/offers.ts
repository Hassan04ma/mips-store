import 'server-only'
import {cache} from 'react'
import {service} from './db'
import type {Translation} from './content'

export type OfferTier={qty:number;total:number}
export type ActiveOffer={code:string;title:Translation;tiers:OfferTier[];products:string[];combineWithCoupons:boolean}

/** Highest-priority active offer, for display only. Prices are always recomputed on the server at checkout. */
export const activeOffer=cache(async():Promise<ActiveOffer|null>=>{
  const db=service()
  if(!db)return null
  const now=new Date().toISOString()
  const result=await db.from('offers').select('code,title,tiers,products,combine_with_coupons,starts_at,ends_at')
    .eq('active',true).or('starts_at.is.null,starts_at.lte.'+now).or('ends_at.is.null,ends_at.gt.'+now)
    .order('priority',{ascending:false}).order('code').limit(1).maybeSingle()
  if(result.error||!result.data)return null
  const row=result.data as {code:string;title:Translation;tiers:OfferTier[];products:string[];combine_with_coupons:boolean}
  const tiers=(Array.isArray(row.tiers)?row.tiers:[]).filter(tier=>Number.isInteger(tier.qty)&&Number.isInteger(tier.total)).sort((a,b)=>a.qty-b.qty)
  return tiers.length?{code:row.code,title:row.title,tiers,products:row.products??[],combineWithCoupons:row.combine_with_coupons}:null
})
