import {headers} from 'next/headers'
import {StatusPage} from '@/app/error-ui/status-page'
export default async function NotFound(){
  const code=(await headers()).get('x-mips-locale')
  return <StatusPage code={404} lang={code==='ar'||code==='en'?code:'fr'}/>
}
