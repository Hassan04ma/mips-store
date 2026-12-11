// Screens and layout checks of a deployed preview at every target width (run by .github/workflows/preview-audit.yml).
import {chromium} from '@playwright/test'
import {mkdir,writeFile} from 'node:fs/promises'
const base=process.env.AUDIT_URL.replace(/\/$/,'')
const out=process.env.AUDIT_OUT??'audit'
const widths=[320,375,390,430,768,820,1024,1280,1440,1920]
const pages=[['home','/fr'],['home-ar','/ar'],['product','/fr/product/olive'],['account','/fr/account'],['favoris','/fr/wishlist'],['tracking','/fr/tracking'],['checkout','/fr/checkout'],['cart','/fr?cart=1'],['admin','/fr/admin']]
const shots=new Set(['home@390','home@768','home@1440','product@390','product@820','product@1440','account@375','account@1024','account@1440','favoris@390','favoris@1280','tracking@390','tracking@1440','checkout@390','checkout@1280','cart@390','home-ar@390','admin@1440','product@320'])
await mkdir(out+'/screens',{recursive:true})
const browser=await chromium.launch()
const report=[]
for(const width of widths){
  const height=width<768?844:width<1280?1024:900
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<768,hasTouch:width<1024})
  // Never send audit visits to the real ad accounts (production audit): trackers are blocked.
  await context.route(/facebook\.(net|com)|connect\.facebook|tiktok|analytics\.google|google-analytics|googletagmanager|\/api\/track/,route=>route.abort())
  const page=await context.newPage()
  await page.addInitScript(()=>{try{localStorage.setItem('mips_favorites_v2','["olive","beige","noir"]');if(!localStorage.getItem('mips-next-cart'))localStorage.setItem('mips-next-cart','[{"sku":"MIPS-OLIVE-42","qty":2}]')}catch{}})
  for(const [name,path] of pages){
    const response=await page.goto(base+path,{waitUntil:'networkidle',timeout:45000}).catch(error=>({status:()=>'ERR '+error.message.slice(0,80)}))
    await page.waitForTimeout(700)
    const check=await page.evaluate(()=>{
      const doc=document.documentElement
      const clipped=el=>{for(let node=el.parentElement;node&&node!==document.body;node=node.parentElement){if(getComputedStyle(node).overflowX!=='visible')return true}return false}
      const wide=[...document.querySelectorAll('body *')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&getComputedStyle(el).position!=='fixed'&&!clipped(el)}).slice(0,5).map(el=>el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ').slice(0,2).join('.'):'')+' '+Math.round(el.getBoundingClientRect().right))
      const wa=[...document.querySelectorAll('a[href*="wa.me"]')]
      return {overflow:doc.scrollWidth>innerWidth+1,scrollWidth:doc.scrollWidth,wide,
        whatsapp:wa.length,whatsappOk:wa.every(a=>/^https:\/\/wa\.me\/212663368805(\?|$)/.test(a.href)&&a.target==='_blank'),
        oldHeader:Boolean(document.querySelector('header.top')),pixel:typeof window.fbq,badge:/pixels désactivés/.test(document.body.innerText),h1:document.querySelector('h1')?.textContent?.trim().slice(0,60)??null,
        brokenImages:[...document.images].filter(img=>img.complete&&img.naturalWidth===0&&img.loading!=='lazy').map(img=>img.src.slice(-60)).slice(0,3)}
    })
    report.push({page:name,width,status:typeof response?.status==='function'?response.status():null,...check})
    if(shots.has(name+'@'+width))await page.screenshot({path:`${out}/screens/${name}-${width}.jpg`,type:'jpeg',quality:72,fullPage:false})
  }
  await context.close()
}
await browser.close()
await writeFile(out+'/layout.json',JSON.stringify(report,null,1))
const production=!/workers\.dev/.test(base)
// On mipsstore.com the pixel script must exist (blocked network, so fbq is defined but sends nothing) and the preview badge must not.
const problems=report.filter(row=>row.overflow||row.oldHeader||!row.whatsappOk||row.brokenImages.length||(production?row.badge:row.pixel!=='undefined')||!(row.status===200))
console.log(`checked ${report.length} page×width, problems: ${problems.length}`)
for(const row of problems)console.log(JSON.stringify(row))
