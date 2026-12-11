import 'server-only'
import type {staff} from './db'
import {isOrderStatus} from './orders'

type StaffClient=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
export const canManageOrders=(role:string)=>role==='owner'||role==='fulfillment'
const day=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value:''
export function orderFilters(query:{q?:string|null;status?:string|null;city?:string|null;from?:string|null;to?:string|null}){
  return {q:typeof query.q==='string'?query.q.trim().slice(0,100):'',status:isOrderStatus(query.status)?query.status:'',
    city:typeof query.city==='string'?query.city.trim().replace(/[%_,()*\\]/g,'').slice(0,60):'',from:day(query.from),to:day(query.to)}
}

export function searchOrders(client:StaffClient,filter:{q:string;status:string;city?:string;from?:string;to?:string}){
  let query=client.rpc('mips_order_search',{p_query:filter.q,p_status:filter.status},{count:'exact'})
  // Casablanca is UTC+0/+1: whole days are filtered on the store's calendar day.
  if(filter.city)query=query.ilike('city','%'+filter.city+'%')
  if(filter.from)query=query.gte('created_at',filter.from+'T00:00:00+01:00')
  if(filter.to)query=query.lte('created_at',filter.to+'T23:59:59+01:00')
  return query
    .select('id,created_at,customer,phone,city,address,notes,total,status,carrier_name,tracking_number,fulfillment_note,tracking_code,carrier_tracking_url,status_updated_at,order_items(sku,quantity,price,product_snapshot),order_status_events(status,previous_status,created_at)')
    .order('created_at',{ascending:false}).order('id',{ascending:false})
}

export type OrderMetrics={
  statuses:Record<string,number>
  daily:{day:string;orders:number;revenue:number}[]
}
export type OrderCustomer={phone:string;customer:string;city:string;orders:number;delivered_revenue:number;last_order:string}
