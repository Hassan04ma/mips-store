import {staff} from '@/lib/db'
import {canManageOrders,orderFilters} from '@/lib/admin-orders'
import {isLang,type Lang} from '@/lib/content'
import {orderLabel,type Order} from '@/lib/orders'

type ExportOrder=Omit<Order,'order_items'|'fulfillment_note'>

function csv(value:string|number|null){
  if(value===null)return '""'
  const text=String(value)
  const safe=typeof value==='string'&&/^[\s\u0000-\u001f]*[=+@\-]/u.test(text)?"'"+text:text
  return '"'+safe.replaceAll('"','""')+'"'
}
const line=(values:(string|number|null)[])=>values.map(csv).join(',')+'\r\n'

export async function GET(request:Request){
  const user=await staff()
  if(!user||!canManageOrders(user.role))return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}})
  const params=new URL(request.url).searchParams
  const locale=params.get('lang')??'fr'
  const lang:Lang=isLang(locale)?locale:'fr'
  const filter=orderFilters({q:params.get('q'),status:params.get('status')})
  const batchSize=500
  const query=()=>user.client.rpc('mips_order_search',{p_query:filter.q,p_status:filter.status})
    .select('id,tracking_code,created_at,customer,phone,city,address,notes,status,total,carrier_name,tracking_number')
    .order('created_at',{ascending:false}).order('id',{ascending:false})
  const first=await query().range(0,batchSize-1)
  if(first.error)return new Response(null,{status:503})
  const encoder=new TextEncoder()
  let next:ExportOrder[]=Array.isArray(first.data)?first.data:[],offset=batchSize,header=true
  const body=new ReadableStream({
    async pull(controller){
      if(header){
        header=false
        controller.enqueue(encoder.encode('\ufeff'+line(['Reference','Tracking code','Created (UTC)','Customer','Phone','City','Address','Notes','Status','Total (MAD)','Carrier','Tracking'])))
      }
      if(next.length){
        controller.enqueue(encoder.encode(next.map(o=>line([
          o.id,o.tracking_code??null,o.created_at,o.customer,o.phone,o.city,o.address,o.notes,orderLabel(o.status)[lang],o.total,o.carrier_name,o.tracking_number,
        ])).join('')))
      }
      if(next.length<batchSize){controller.close();return}
      const result=await query().range(offset,offset+batchSize-1)
      if(result.error){controller.error(new Error('Unable to complete order export'));return}
      offset+=batchSize
      next=Array.isArray(result.data)?result.data:[]
    },
  })
  return new Response(body,{headers:{
    'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="mips-orders.csv"',
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  }})
}
