// Same pattern as lib/hosts.ts (kept local: this file is also loaded directly by node --test).
const previewHostPattern=/^[a-z0-9-]+\.mipsstore-ma\.workers\.dev$/

export function sameOrigin(req:Request){
  const source=req.headers.get('origin'),host=req.headers.get('host')
  if(!source)return false
  try{
    const origin=new URL(source)
    if(origin.origin!==source)return false
    const configured=process.env.NEXT_PUBLIC_SITE_URL
    // The Workers adapter may omit Host when converting a request.
    if(process.env.STORE_EDGE==='cloudflare'){
      const allowed=['https://mipsstore.com',configured,process.env.ADMIN_HOST?'https://'+process.env.ADMIN_HOST:undefined]
        .filter((value):value is string=>Boolean(value))
      if(origin.protocol!=='https:')return false
      if(allowed.some(value=>new URL(value).origin===source))return true
      // Cloudflare preview versions: only the preview host that is serving this very request.
      try{return previewHostPattern.test(origin.hostname)&&new URL(req.url).host===origin.host}catch{return false}
    }
    if(!host)return false
    if(process.env.VERCEL)return origin.protocol==='https:'&&origin.host===host
    return (Boolean(configured)&&new URL(configured!).origin===source)||
      (origin.host===host&&origin.protocol===new URL(req.url).protocol)
  }catch{return false}
}

export function clientIp(req:Request){
  if(process.env.STORE_EDGE==='cloudflare')return req.headers.get('cf-connecting-ip')??'unknown'
  if(process.env.VERCEL)return req.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim()||'unknown'
  return 'unknown'
}
