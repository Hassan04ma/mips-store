export function sameOrigin(req:Request){
  const source=req.headers.get('origin'),host=req.headers.get('host')
  if(!source||!host)return false
  try{
    const origin=new URL(source)
    const scheme=process.env.VERCEL?'https:':new URL(req.url).protocol
    return origin.host===host && origin.protocol===scheme && origin.origin===source
  }catch{return false}
}
