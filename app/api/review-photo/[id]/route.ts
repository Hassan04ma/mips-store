import {z} from 'zod'
import {service,staff} from '@/lib/db'

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params
  const db=service()
  const unavailable=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
  if(!db||!z.uuid().safeParse(id).success)return unavailable()
  const {data}=await db.from('product_reviews').select('photo_path,approved').eq('id',id).maybeSingle()
  if(!data?.photo_path)return unavailable()
  if(!data.approved){
    const viewer=await staff()
    if(!viewer||!['owner','catalog'].includes(viewer.role))return unavailable()
  }
  const file=await db.storage.from('mips-review-photos').download(data.photo_path)
  if(file.error||!file.data)return unavailable()
  const mime=data.photo_path.endsWith('.png')?'image/png':data.photo_path.endsWith('.webp')?'image/webp':'image/jpeg'
  return new Response(file.data,{headers:{'Content-Type':mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
}
