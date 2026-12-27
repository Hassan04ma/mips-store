'use client'
import {useRef,useState} from 'react'
import type {GalleryItem} from '@/lib/content'

type Lang='fr'|'ar'|'en'
const t={
  add:{fr:'Ajouter des photos ou vidéos',ar:'إضافة صور أو فيديوهات',en:'Add photos or videos'},
  hint:{fr:'Plusieurs fichiers à la fois · JPG, PNG, WebP (compressés automatiquement en WebP 1600 px + 800×800) · MP4/WebM ≤ 30 Mo.',
    ar:'عدة ملفات دفعة واحدة · JPG وPNG وWebP (تُضغط تلقائياً إلى WebP بحجم 1600 و800×800) · فيديو MP4/WebM حتى 30 ميغا.',
    en:'Several files at once · JPG, PNG, WebP (compressed to WebP 1600 px + 800×800) · MP4/WebM up to 30 MB.'},
  main:{fr:'Principale',ar:'رئيسية',en:'Main'},hover:{fr:'Survol',ar:'عند التمرير',en:'Hover'},
  setMain:{fr:'Définir principale',ar:'جعلها رئيسية',en:'Set as main'},setHover:{fr:'Image de survol',ar:'صورة التمرير',en:'Set as hover'},
  replace:{fr:'Remplacer',ar:'استبدال',en:'Replace'},remove:{fr:'Supprimer',ar:'حذف',en:'Remove'},
  up:{fr:'Monter',ar:'تقديم',en:'Move up'},down:{fr:'Descendre',ar:'تأخير',en:'Move down'},
  alt:{fr:'Texte alternatif (ALT)',ar:'النص البديل (ALT)',en:'Alt text'},
  save:{fr:'Enregistrer et publier',ar:'حفظ ونشر',en:'Save and publish'},
  uploading:{fr:'Envoi…',ar:'جارٍ الرفع…',en:'Uploading…'},
  unsaved:{fr:'Modifications non enregistrées',ar:'تعديلات غير محفوظة',en:'Unsaved changes'},
  failed:{fr:'Échec de l’envoi de',ar:'فشل رفع',en:'Upload failed for'},
  video:{fr:'Vidéo',ar:'فيديو',en:'Video'},
  preview:{fr:'Aperçu de la page produit',ar:'معاينة صفحة المنتج',en:'Product page preview'},
}

export async function signedUpload(file:Blob,mime:string){
  const sign=await fetch('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mime})})
  if(!sign.ok)throw new Error('sign')
  const {url,publicUrl}=await sign.json() as {url:string;publicUrl:string}
  const put=await fetch(url,{method:'PUT',headers:{'Content-Type':mime,'cache-control':'max-age=31536000'},body:file})
  if(!put.ok)throw new Error('upload')
  return publicUrl
}

/** Browser-side WebP compression: one large image for zoom and one 800×800 square (never cropped). */
export async function compress(file:File){
  const bitmap=await createImageBitmap(file)
  const draw=(width:number,height:number,square:boolean)=>{
    const canvas=document.createElement('canvas')
    const scale=square?Math.min(width/bitmap.width,height/bitmap.height):Math.min(1,width/Math.max(bitmap.width,bitmap.height))
    canvas.width=square?width:Math.round(bitmap.width*scale);canvas.height=square?height:Math.round(bitmap.height*scale)
    const context=canvas.getContext('2d')!
    if(square){context.fillStyle='#ffffff';context.fillRect(0,0,width,height)}
    const w=bitmap.width*scale,h=bitmap.height*scale
    context.drawImage(bitmap,square?(width-w)/2:0,square?(height-h)/2:0,w,h)
    return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('encode')),'image/webp',0.82))
  }
  const [large,thumb]=await Promise.all([draw(1600,1600,false),draw(800,800,true)])
  bitmap.close()
  return {large,thumb}
}

export function GalleryEditor({lang,slug,initial,action,productUrl}:{lang:Lang;slug:string;initial:GalleryItem[];action:(form:FormData)=>void;productUrl:string}){
  const [items,setItems]=useState<GalleryItem[]>(initial)
  const [busy,setBusy]=useState('')
  const [dirty,setDirty]=useState(false)
  const [errors,setErrors]=useState<string[]>([])
  const drag=useRef<number|null>(null)
  const replaceIndex=useRef<number|null>(null)
  const fileInput=useRef<HTMLInputElement>(null)
  const update=(next:GalleryItem[])=>{setItems(next);setDirty(true)}
  const move=(from:number,to:number)=>{if(to<0||to>=items.length||from===to)return;const next=[...items];const [item]=next.splice(from,1);next.splice(to,0,item);update(next)}
  const flag=(index:number,key:'main'|'hover')=>update(items.map((item,i)=>({...item,[key]:i===index})))

  async function upload(files:FileList|null){
    if(!files?.length)return
    const added:GalleryItem[]=[],failed:string[]=[]
    let index=0
    for(const file of Array.from(files).slice(0,20)){
      index++
      setBusy(t.uploading[lang]+' '+index+'/'+Math.min(files.length,20))
      try{
        if(file.type.startsWith('video/')){
          if(!['video/mp4','video/webm'].includes(file.type)||file.size>30_000_000)throw new Error('type')
          added.push({id:crypto.randomUUID(),kind:'video',url:await signedUpload(file,file.type),alt:{fr:'',ar:'',en:''}})
        }else{
          if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('type')
          const {large,thumb}=await compress(file)
          const [url,thumbUrl,original]=await Promise.all([signedUpload(large,'image/webp'),signedUpload(thumb,'image/webp'),signedUpload(file,file.type)])
          added.push({id:crypto.randomUUID(),kind:'image',url,thumb:thumbUrl,original,alt:{fr:'',ar:'',en:''}})
        }
      }catch{failed.push(file.name)}
    }
    setBusy('');setErrors(failed)
    if(!added.length)return
    if(replaceIndex.current!==null){
      const at=replaceIndex.current;replaceIndex.current=null
      update(items.map((item,i)=>i===at?{...added[0],main:item.main,hover:item.hover,alt:item.alt}:item))
    }else{
      const next=[...items,...added]
      if(!next.some(item=>item.main&&item.kind==='image')){const first=next.findIndex(item=>item.kind==='image');if(first>=0)next[first]={...next[first],main:true}}
      update(next.slice(0,40))
    }
  }

  return <form action={action} className="stack" style={{display:'grid',gap:12}} onSubmit={()=>setDirty(false)}>
    <input type="hidden" name="slug" value={slug}/>
    <input type="hidden" name="gallery" value={JSON.stringify(items)}/>
    <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
      <button type="button" className="admin-primary-button" disabled={Boolean(busy)} onClick={()=>{replaceIndex.current=null;fileInput.current?.click()}}>+ {t.add[lang]}</button>
      <input ref={fileInput} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={event=>{void upload(event.target.files);event.target.value=''}}/>
      <a href={productUrl} target="_blank" rel="noopener noreferrer">{t.preview[lang]} ↗</a>
      {busy&&<span role="status">{busy}</span>}
      {dirty&&!busy&&<strong style={{color:'#b96010'}}>{t.unsaved[lang]}</strong>}
    </div>
    <small>{t.hint[lang]}</small>
    {errors.length>0&&<p role="alert" style={{color:'#a33b30',margin:0}}>{t.failed[lang]} : {errors.join(', ')}</p>}
    <ol data-testid={'gallery-'+slug} style={{listStyle:'none',padding:0,margin:0,display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:10}}>
      {items.map((item,index)=><li key={item.id} draggable onDragStart={()=>{drag.current=index}} onDragOver={event=>event.preventDefault()}
        onDrop={()=>{if(drag.current!==null)move(drag.current,index);drag.current=null}}
        style={{border:item.main?'2px solid #1f2937':'1px solid #e5e7eb',borderRadius:12,padding:8,background:'#fff',display:'grid',gap:6,cursor:'grab'}}>
        <div style={{position:'relative',aspectRatio:'1/1',background:'#f5f3ee',borderRadius:8,overflow:'hidden'}}>
          {item.kind==='video'?<video src={item.url} muted preload="metadata" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
            :<img src={item.thumb||item.url} alt={item.alt?.[lang]??''} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}}/>}
          <span style={{position:'absolute',top:4,insetInlineStart:4,display:'flex',gap:4}}>
            <b style={{background:'#111',color:'#fff',borderRadius:6,padding:'1px 6px',fontSize:11}}>{index+1}</b>
            {item.main&&<b style={{background:'#1f2937',color:'#fff',borderRadius:6,padding:'1px 6px',fontSize:11}}>{t.main[lang]}</b>}
            {item.hover&&<b style={{background:'#b96010',color:'#fff',borderRadius:6,padding:'1px 6px',fontSize:11}}>{t.hover[lang]}</b>}
            {item.kind==='video'&&<b style={{background:'#7054a8',color:'#fff',borderRadius:6,padding:'1px 6px',fontSize:11}}>{t.video[lang]}</b>}
          </span>
        </div>
        <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
          <button type="button" aria-label={t.up[lang]} disabled={index===0} onClick={()=>move(index,index-1)}>↑</button>
          <button type="button" aria-label={t.down[lang]} disabled={index===items.length-1} onClick={()=>move(index,index+1)}>↓</button>
          {item.kind==='image'&&!item.main&&<button type="button" onClick={()=>flag(index,'main')}>{t.setMain[lang]}</button>}
          {item.kind==='image'&&!item.hover&&<button type="button" onClick={()=>flag(index,'hover')}>{t.setHover[lang]}</button>}
          <button type="button" onClick={()=>{replaceIndex.current=index;fileInput.current?.click()}}>{t.replace[lang]}</button>
          <button type="button" style={{color:'#a33b30'}} onClick={()=>update(items.filter((_,i)=>i!==index))}>{t.remove[lang]}</button>
        </div>
        <details><summary style={{fontSize:12}}>{t.alt[lang]}</summary>
          {(['fr','ar','en'] as const).map(code=><input key={code} aria-label={t.alt[lang]+' '+code} dir={code==='ar'?'rtl':'ltr'} maxLength={200} placeholder={code.toUpperCase()}
            value={item.alt?.[code]??''} onChange={event=>update(items.map((value,i)=>i===index?{...value,alt:{fr:value.alt?.fr??'',ar:value.alt?.ar??'',en:value.alt?.en??'',[code]:event.target.value}}:value))} style={{width:'100%',marginTop:4}}/>)}
        </details>
      </li>)}
    </ol>
    <div><button className="admin-primary-button" disabled={Boolean(busy)}>{t.save[lang]}</button></div>
  </form>
}
