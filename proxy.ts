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
  const done=(res:NextResponse)=>{if(preview)res.headers.set('X-Robots-Tag','noindex, nofollow');return res}
  let response=forward()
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
