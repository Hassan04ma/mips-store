/** Pure helpers for tracking (no database, no framework imports) so they can be unit tested. */
import type {TrackingEventName,TrackingPayload} from './tracking-shared'

export type ServerContext={ip:string|null;userAgent:string|null;cookies:Map<string,string>;url:string|null;production?:boolean}
export type CustomerData={phone?:string;city?:string}


const encoder=new TextEncoder()
function keyMaterial(){
  const secret=process.env.MARKETING_SECRET_KEY||process.env.ORDER_IP_SECRET
  if(!secret||secret.length<16)throw new Error('encryption_unavailable')
  return secret
}
async function aesKey(){
  const base=await crypto.subtle.importKey('raw',encoder.encode(keyMaterial()),'HKDF',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encoder.encode('mips-store'),info:encoder.encode('marketing-capi-token-v1')},
    base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const unb64=(text:string)=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))

export async function encryptSecret(plain:string){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aesKey(),encoder.encode(plain)))
  return 'v1.'+b64(iv)+'.'+b64(sealed)
}
export async function decryptSecret(token:string){
  const [version,iv,sealed]=token.split('.')
  if(version!=='v1'||!iv||!sealed)throw new Error('secret_format')
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},await aesKey(),unb64(sealed))
  return new TextDecoder().decode(plain)
}


async function sha256(value:string){
  const digest=await crypto.subtle.digest('SHA-256',encoder.encode(value))
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
}

export async function metaEventBody(name:TrackingEventName,eventId:string,payload:TrackingPayload,context:ServerContext,customer?:CustomerData){
  const user:Record<string,unknown>={}
  if(context.ip&&context.ip!=='unknown')user.client_ip_address=context.ip
  if(context.userAgent)user.client_user_agent=context.userAgent.slice(0,512)
  const fbp=context.cookies.get('_fbp'),fbc=context.cookies.get('_fbc')
  if(fbp&&/^fb\.\d\.\d+\.\d+$/.test(fbp))user.fbp=fbp
  if(fbc&&/^fb\.\d\.\d+\.[\w-]{1,500}$/.test(fbc))user.fbc=fbc
  if(customer?.phone){
    const digits=customer.phone.replace(/\D/g,'').replace(/^0/,'212')
    if(/^212[5-7]\d{8}$/.test(digits))user.ph=[await sha256(digits)]
  }
  if(customer?.city){
    const city=customer.city.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z]/g,'')
    if(city)user.ct=[await sha256(city)]
  }
  if(customer)user.country=[await sha256('ma')]
  const items=payload.items??[]
  const custom:Record<string,unknown>={currency:'MAD'}
  if(items.length){
    custom.content_ids=items.map(item=>item.id)
    custom.contents=items.map(item=>({id:item.id,quantity:item.quantity,item_price:item.price}))
    custom.content_type='product'
    custom.num_items=items.reduce((sum,item)=>sum+item.quantity,0)
  }
  if(typeof payload.value==='number')custom.value=payload.value
  if(payload.orderId)custom.order_id=payload.orderId
  if(payload.searchString)custom.search_string=payload.searchString.slice(0,100)
  if(payload.contentName)custom.content_name=payload.contentName.slice(0,200)
  // First UTM parameters of the visit (cookie set by the proxy on the official domain).
  try{
    const utm=JSON.parse(context.cookies.get('mips_utm')??'{}') as Record<string,unknown>
    for(const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(typeof utm[key]==='string')custom[key]=(utm[key] as string).slice(0,100)
  }catch{}
  return {
    event_name:name,event_time:Math.floor(Date.now()/1000),event_id:eventId,action_source:'website',
    ...(context.url&&/^https:\/\//.test(context.url)?{event_source_url:context.url.slice(0,1000)}:{}),
    user_data:user,custom_data:custom,
  }
}

