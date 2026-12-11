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
  // After confirming the email the customer goes back to checkout or the store (recovery stays on the account page).
  const recovery=url.searchParams.get('recovery')==='1',next=url.searchParams.get('next')
  const home='/'+(isLang(requested)?requested:'fr')
  const response=NextResponse.redirect(new URL(recovery?page:next==='checkout'?home+'/checkout':next==='account'?page:home,url))
  if(recovery)response.cookies.set('mips-recovery',result.data.user.id,{maxAge:600,httpOnly:true,secure:url.protocol==='https:',sameSite:'lax',path:'/'})
  return response
}
