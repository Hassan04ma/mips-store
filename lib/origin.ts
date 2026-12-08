export function sameOrigin(req:Request){
  const source=req.headers.get('origin'),host=req.headers.get('host')
  if(!source||!host)return false
  try{
    const origin=new URL(source)
    if(origin.origin!==source)return false
    if(process.env.STORE_EDGE==='cloudflare')return origin.protocol==='https:'&&origin.host===host
    if(process.env.VERCEL)return origin.protocol==='https:'&&origin.host===host
    const configured=process.env.NEXT_PUBLIC_SITE_URL
    return (Boolean(configured)&&new URL(configured!).origin===source)||
      (origin.host===host&&origin.protocol===new URL(req.url).protocol)
  }catch{return false}
}

export function clientIp(req:Request){
  if(process.env.STORE_EDGE==='cloudflare')return req.headers.get('cf-connecting-ip')??'unknown'
  if(process.env.VERCEL)return req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'unknown'
  return 'unknown'
}
