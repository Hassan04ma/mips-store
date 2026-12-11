/** Display-only mirror of public.mips_offer_discount (the server recomputes every price at checkout). */
export type Tier={qty:number;total:number}

export function packTotal(unitPrices:number[],tiers:Tier[],beyond:'repeat'|'single'='repeat'){
  const units=[...unitPrices].sort((a,b)=>b-a),n=units.length
  const best=[0],used=[0]
  for(let i=1;i<=n;i++){
    best[i]=best[i-1]+units[i-1];used[i]=used[i-1]
    for(const tier of tiers){
      if(tier.qty>i||(beyond==='single'&&used[i-tier.qty]>0))continue
      const list=units.slice(i-tier.qty,i).reduce((sum,price)=>sum+price,0)
      if(tier.total<list&&best[i-tier.qty]+tier.total<best[i]){best[i]=best[i-tier.qty]+tier.total;used[i]=used[i-tier.qty]+1}
    }
  }
  const list=units.reduce((sum,price)=>sum+price,0)
  return {list,total:best[n],saving:list-best[n]}
}

/** "Add one more pair to pay X" suggestion for the cart, or null. */
export function nextPackHint(pairs:number,unitPrice:number,tiers:Tier[]){
  const next=[...tiers].sort((a,b)=>a.qty-b.qty).find(tier=>tier.qty>pairs)
  if(!next||pairs<1)return null
  const missing=next.qty-pairs
  return {missing,qty:next.qty,total:next.total,saving:next.qty*unitPrice-next.total}
}
