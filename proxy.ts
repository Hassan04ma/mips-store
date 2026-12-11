import {createServerClient} from '@supabase/ssr'
import {studioColor} from '@/app/studio-ui/catalog'
import {authCookieOptions} from '@/lib/auth-cookies'
import {NextResponse,type NextRequest} from 'next/server'
export async function proxy(request:NextRequest){
  const [,lang,section,slug]=request.nextUrl.pathname.split('/')
  const adminHost=process.env.ADMIN_HOST
  const host=request.nextUrl.hostname
  if(adminHost && host===adminHost && section!=='admin'){
    const target=request.nextUrl.clone()
    target.pathname='/'+(['fr','ar','en'].includes(lang)?lang:'fr')+'/admin'
    return NextResponse.redirect(target)
  }
  if(adminHost && ['mipsstore.com','www.mipsstore.com'].includes(host) && section==='admin'){
    const target=new URL(request.nextUrl.pathname,'https://'+adminHost)
    target.search=request.nextUrl.search
    return NextResponse.redirect(target)
  }
  if (request.nextUrl.pathname === '/') {
    const target = request.nextUrl.clone()
    target.pathname = '/fr'
    return NextResponse.redirect(target)
  }
  // Old store pages now live in the new design: catalogue, offers, categories and search open the
  // catalogue section; the cart opens the cart drawer. Query strings (UTM, fbclid, q) are kept.
  if(process.env.STORE_FRONTEND!=='legacy'&&['fr','ar','en'].includes(lang)&&['shop','offers','categories','search','cart','new','bestsellers'].includes(section??'')){
    const target=request.nextUrl.clone()
    target.pathname='/'+lang
    if(section==='cart')target.searchParams.set('cart','1')
    target.hash=section==='cart'?'':'catalog-section'
    return NextResponse.redirect(target,308)
  }
  request.headers.set('x-mips-locale',lang||'fr')
  request.headers.set('x-mips-section',section??'')
  const designRoute=!section||['checkout','size-guide','contact'].includes(section)||
    (section==='product'&&(!slug||Boolean(studioColor(slug))))
  const studio=process.env.STORE_FRONTEND!=='legacy'&&designRoute
  if(studio)request.headers.set('x-mips-studio','1')
  const urlForStudio=request.nextUrl.clone()
  urlForStudio.pathname='/studio'+request.nextUrl.pathname
  const forward=()=>studio?NextResponse.rewrite(urlForStudio,{request}):NextResponse.next({request})
  // Preview deployments (*.mipsstore-ma.workers.dev) are never indexed, whatever STORE_INDEXING says.
  const preview=/^[a-z0-9-]+\.mipsstore-ma\.workers\.dev$/.test(host)
  const attribution:[string,string,number,boolean][]=[]
  const done=(res:NextResponse)=>{
    if(preview)res.headers.set('X-Robots-Tag','noindex, nofollow')
    for(const [name,value,days,httpOnly] of attribution)res.cookies.set(name,value,{maxAge:days*86400,path:'/',sameSite:'lax',secure:true,httpOnly})
    return res
  }
  let response=forward()
  const params=request.nextUrl.searchParams
  if(!preview&&['mipsstore.com','www.mipsstore.com'].includes(host)){
    // Keeps ad attribution when the visitor browses further: _fbc for Meta matching (same format as the pixel),
    // and the first UTM parameters of the visit (read by the server events, never shown to the visitor).
    const fbclid=params.get('fbclid')
    if(fbclid&&/^[A-Za-z0-9_-]{8,500}$/.test(fbclid)&&!request.cookies.get('_fbc'))
      attribution.push(['_fbc','fb.1.'+Date.now()+'.'+fbclid,90,false])
    const utm=Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(key=>[key,params.get(key)?.slice(0,100)]).filter(([,value])=>value))
    if(Object.keys(utm).length)attribution.push(['mips_utm',JSON.stringify(utm),30,true])
  }
  if(section==='thank-you'){response.headers.set('Cache-Control','private, no-store');return done(response)}
  if(!['admin','account','checkout','product','wishlist'].includes(section))return done(response)
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if(!url||!key)return done(response)
  const client=createServerClient(url,key,{cookieOptions:authCookieOptions(),cookies:{
    getAll:()=>request.cookies.getAll(),
    setAll(items){
      items.forEach(({name,value})=>request.cookies.set(name,value))
      response=forward()
      items.forEach(({name,value,options})=>response.cookies.set(name,value,options))
    }
  }})
  await client.auth.getClaims()
  response.headers.set('Cache-Control','private, no-store')
  return done(response)
}
export const config={matcher:['/','/fr/:path*','/ar/:path*','/en/:path*']}
