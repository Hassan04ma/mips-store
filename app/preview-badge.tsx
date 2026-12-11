import {headers} from 'next/headers'
import {isPreviewHost} from '@/lib/hosts'

/** Visible only on Cloudflare preview versions, never on mipsstore.com. */
export async function PreviewBadge(){
  const request=await headers()
  if(!isPreviewHost(request.get('x-forwarded-host')??request.get('host')))return null
  return <div role="note" data-testid="preview-badge" style={{position:'fixed',insetInlineStart:8,bottom:8,zIndex:2147483001,background:'#111',color:'#fff',
    font:'600 11px/1.3 system-ui,sans-serif',padding:'6px 10px',borderRadius:999,opacity:.85,pointerEvents:'none'}}>
    APERÇU · PREVIEW · معاينة — pixels désactivés
  </div>
}
