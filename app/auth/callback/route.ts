import {NextResponse} from 'next/server'
import {session} from '@/lib/db'
import {isLang} from '@/lib/content'

export async function GET(request:Request){
  const url=new URL(request.url)
  const requested=url.searchParams.get('lang')??''
  const page='/'+(isLang(requested)?requested:'fr')+'/account'
  const client=await session(),code=url.searchParams.get('code')
  if(!client||!code)return NextResponse.redirect(new URL(page+'?error=1',url))
  const result=await client.auth.exchangeCodeForSession(code)
  if(result.error||!result.data.user)return NextResponse.redirect(new URL(page+'?error=1',url))
  const response=NextResponse.redirect(new URL(page,url))
  if(url.searchParams.get('recovery')==='1')response.cookies.set('mips-recovery',result.data.user.id,{maxAge:600,httpOnly:true,secure:url.protocol==='https:',sameSite:'lax',path:'/'})
  return response
}
