import {words} from './content'

export const orderStatuses=['new','no_answer','confirmed','preparing','collected','shipped','out_for_delivery','delivered','returned','cancelled','refused'] as const
export type OrderStatus=typeof orderStatuses[number]
export const orderTransitions:Record<OrderStatus,OrderStatus[]>={
  new:['no_answer','confirmed','cancelled'],
  no_answer:['new','confirmed','cancelled'],
  confirmed:['preparing','cancelled'],
  preparing:['collected','cancelled'],
  collected:['shipped','returned'],
  shipped:['out_for_delivery','returned','refused'],
  out_for_delivery:['delivered','returned','refused'],
  delivered:['returned'],
  returned:[],
  cancelled:[],
  refused:[],
}
export const isOrderStatus=(value:unknown):value is OrderStatus=>orderStatuses.some(status=>status===value)
export const orderLabel=(status:string)=>isOrderStatus(status)?words[status]:words.error

export type Order={
  id:string;created_at:string;customer:string;phone:string;city:string;address:string;notes:string;
  total:number;status:OrderStatus;carrier_name:string|null;tracking_number:string|null;fulfillment_note:string|null;
  order_items:{sku:string;quantity:number;price:number}[]
}
