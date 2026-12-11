'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {loadCart,storeCart} from '@/lib/browser-cart'

/** Puts the lines of a previous order back in the cart (current prices and stock are checked again at checkout). */
export function ReorderButton({lang,lines,label,done}:{lang:string;lines:{sku:string;qty:number;available:boolean}[];label:string;done:string}){
  const [added,setAdded]=useState(false)
  const router=useRouter()
  const usable=lines.filter(line=>line.available)
  return <button type="button" className="acct-button secondary" data-testid="reorder" disabled={!usable.length} onClick={()=>{
    const cart=loadCart()
    for(const line of usable){
      const existing=cart.find(item=>item.sku===line.sku)
      if(existing)existing.qty=Math.min(10,existing.qty+line.qty);else cart.push({sku:line.sku,qty:Math.min(10,line.qty)})
    }
    storeCart(cart);setAdded(true)
    router.push('/'+lang+'/checkout')
  }}>{added?done:label}</button>
}

export function PrintButton({label}:{label:string}){
  return <button type="button" className="acct-link" onClick={()=>window.print()}>{label}</button>
}
