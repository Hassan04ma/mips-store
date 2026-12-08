export type Line={sku:string;qty:number}
const cartKey='mips-next-cart'
export function loadCart():Line[]{
  try{
    const value=JSON.parse(localStorage.getItem(cartKey)??'null')
    if(Array.isArray(value))return value.filter(v=>typeof v?.sku==='string'&&Number.isInteger(v.qty)&&v.qty>0&&v.qty<=10)
    const previous=JSON.parse(localStorage.getItem('mips-basket-v2')??'[]')
    if(!Array.isArray(previous))return []
    return previous.filter(v=>v&&['beige','olive','marron','gris','noir'].includes(v.id)&&[40,41,42,43,44].includes(v.size)&&Number.isInteger(v.qty)&&v.qty>0&&v.qty<=10).map(v=>({sku:'MIPS-'+v.id.toUpperCase()+'-'+v.size,qty:v.qty}))
  }catch{return []}
}
export function storeCart(lines:Line[]){localStorage.setItem(cartKey,JSON.stringify(lines));window.dispatchEvent(new Event('mips-cart'))}
