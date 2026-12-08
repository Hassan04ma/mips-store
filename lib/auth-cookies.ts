export function authCookieOptions(){
  return {httpOnly:true,secure:process.env.STORE_EDGE==='cloudflare'||Boolean(process.env.VERCEL)||
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://')===true}
}
