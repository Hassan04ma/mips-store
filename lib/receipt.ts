import 'server-only'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {cookies} from 'next/headers'
import {service} from './db'
import type {Translation} from './content'

export const receiptCookie='mips-order-receipt'
export const receiptLifetime=1800
const signature=(value:string,secret:string)=>createHmac('sha256',secret).update('receipt:'+value).digest('base64url')
export function signReceipt(id:string,secret:string){
  const value=id+'.'+(Math.floor(Date.now()/1000)+receiptLifetime)
  return value+'.'+signature(value,secret)
}

export async function readReceipt(){
  const token=(await cookies()).get(receiptCookie)?.value
  const secret=process.env.ORDER_IP_SECRET, db=service()
  if(!token||!secret||!db)return null
  const [id,expires,mac,extra]=token.split('.')
  if(extra!==undefined||!/^[a-f0-9-]{36}$/.test(id)||!/^\d{10}$/.test(expires)||!mac||!/^[A-Za-z0-9_-]{43}$/.test(mac))return null
  if(Number(expires)<Date.now()/1000||!timingSafeEqual(Buffer.from(mac),Buffer.from(signature(id+'.'+expires,secret))))return null
  const result=await db.from('orders').select('id,tracking_code,customer,phone,city,address,subtotal,total,status,discount,shipping,offer_code,order_items(sku,price,quantity,product_snapshot)').eq('id',id).maybeSingle()
  if(result.error)throw new Error('Order confirmation unavailable')
  return result.data as {id:string;tracking_code:string|null;city:string|null;address:string|null;subtotal:number;offer_code:string|null;customer:string;phone:string;total:number;status:string;discount:number;shipping:number;order_items:{sku:string;price:number;quantity:number;product_snapshot:{title:Translation;color:Translation;image:string|null;size:number}}[]}|null
}
