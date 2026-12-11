/** Hosts: the official domain(s) versus Cloudflare preview versions (*.workers.dev). */
export const previewHostPattern=/^[a-z0-9-]+\.mipsstore-ma\.workers\.dev$/

export function isProductionHost(host:string|null|undefined){
  if(!host)return false
  const name=host.split(':')[0].toLowerCase()
  const admin=process.env.ADMIN_HOST?.toLowerCase()
  return name==='mipsstore.com'||name==='www.mipsstore.com'||(Boolean(admin)&&name===admin)
}

export const isPreviewHost=(host:string|null|undefined)=>Boolean(host&&previewHostPattern.test(host.split(':')[0].toLowerCase()))
