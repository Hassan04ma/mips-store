import 'server-only'
import type {staff} from './db'
import {isOrderStatus} from './orders'

type StaffClient=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
export const canManageOrders=(role:string)=>role==='owner'||role==='fulfillment'
export function orderFilters(query:{q?:string|null;status?:string|null}){
  return {q:typeof query.q==='string'?query.q.trim().slice(0,100):'',status:isOrderStatus(query.status)?query.status:''}
}

export function searchOrders(client:StaffClient,filter:ReturnType<typeof orderFilters>){
  return client.rpc('mips_order_search',{p_query:filter.q,p_status:filter.status},{count:'exact'})
    .select('id,created_at,customer,phone,city,address,notes,total,status,carrier_name,tracking_number,fulfillment_note,tracking_code,carrier_tracking_url,status_updated_at,order_items(sku,quantity,price,product_snapshot),order_status_events(status,previous_status,created_at)')
    .order('created_at',{ascending:false}).order('id',{ascending:false})
}

export type OrderMetrics={
  statuses:Record<string,number>
  daily:{day:string;orders:number;revenue:number}[]
}
export type OrderCustomer={phone:string;customer:string;city:string;orders:number;delivered_revenue:number;last_order:string}
