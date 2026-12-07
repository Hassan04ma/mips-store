import {sameOrigin} from '@/lib/origin'
import {staff} from '@/lib/db'
const extensions:Record<string,string>={'image/jpeg':'jpg','image/webp':'webp','image/png':'png','video/mp4':'mp4','video/webm':'webm'}
export async function POST(req:Request){
  if(!sameOrigin(req))return Response.json({error:'forbidden'},{status:403})
  const user=await staff()
  if(!user||!['owner','catalog'].includes(user.role))return Response.json({error:'forbidden'},{status:403})
  const params=await req.json().catch(()=>null)
  const ext=extensions[params?.mime]
  if(!ext)return Response.json({error:'invalid'},{status:400})
  const path=crypto.randomUUID()+'.'+ext
  const bucket=user.client.storage.from('mips-media')
  const {data,error}=await bucket.createSignedUploadUrl(path)
  if(error)return Response.json({error:'unavailable'},{status:503})
  return Response.json({url:data.signedUrl,publicUrl:bucket.getPublicUrl(path).data.publicUrl})
}
