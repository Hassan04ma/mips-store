import {createServerClient} from '@supabase/ssr'
import {NextResponse,type NextRequest} from 'next/server'
export async function proxy(request:NextRequest){
  request.headers.set('x-mips-locale',request.nextUrl.pathname.split('/')[1]||'fr')
  let response=NextResponse.next({request})
  const section=request.nextUrl.pathname.split('/')[2]
  if(section==='thank-you'){response.headers.set('Cache-Control','private, no-store');return response}
  if(!['admin','account','checkout','product'].includes(section))return response
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if(!url||!key)return response
  const client=createServerClient(url,key,{cookies:{
    getAll:()=>request.cookies.getAll(),
    setAll(items){
      items.forEach(({name,value})=>request.cookies.set(name,value))
      response=NextResponse.next({request})
      items.forEach(({name,value,options})=>response.cookies.set(name,value,options))
    }
  }})
  await client.auth.getClaims()
  response.headers.set('Cache-Control','private, no-store')
  return response
}
export const config={matcher:['/fr/:path*','/ar/:path*','/en/:path*']}
