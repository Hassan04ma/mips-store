'use client'
import {useRef,useState} from 'react'
import {useFormStatus} from 'react-dom'
import {useRouter} from 'next/navigation'
import {words,type Lang} from '@/lib/content'
type Data=string|number|boolean|null|Data[]|{[key:string]:Data}
type RecordData={ [key:string]:Data }
export type Choice={value:string;label:string}
const labels:Record<string,[string,string,string]>={
  featured:['Sélection','مختار','Featured'],new_arrival:['Nouveauté','وصل حديثاً','New arrival'],estimate:['Délai estimé','مدة التوصيل','Delivery estimate'],body:['Contenu','المحتوى','Body'],approved:['Validé','تمت مراجعته','Approved'],announcements:['Annonces supplémentaires','إعلانات إضافية','Additional announcements'],fr:['Français','الفرنسية','French'],ar:['Arabe','العربية','Arabic'],en:['Anglais','الإنجليزية','English'],
  faq:['Questions fréquentes','الأسئلة الشائعة','Frequently asked questions'],trust:['Éléments de confiance (6 max.)','عناصر الثقة (6 كحد أقصى)','Trust items (6 max.)'],question:['Question','السؤال','Question'],answer:['Réponse','الجواب','Answer'],mobileImage:['Image mobile','صورة الهاتف','Mobile image'],mobilePosition:['Cadrage mobile','اقتصاص الهاتف','Mobile crop'],cta:['Texte du bouton','نص الزر','Button label'],href:['Lien interne','الرابط الداخلي','Internal link'],top:['Haut','الأعلى','Top'],center:['Centre','الوسط','Centre'],bottom:['Bas','الأسفل','Bottom'],
  slug:['Identifiant','المعرّف','Identifier'],category:['Catégorie','التصنيف','Category'],title:['Titre','العنوان','Title'],
  description:['Description','الوصف','Description'],media:['Médias','الوسائط','Media'],active:['Publié','منشور','Published'],
  sku:['SKU','رمز المنتج','SKU'],product:['Produit','المنتج','Product'],color:['Couleur','اللون','Colour'],
  size:['Pointure','المقاس','Size'],price:['Prix (MAD)','الثمن (درهم)','Price (MAD)'],
  old_price:['Ancien prix','الثمن السابق','Previous price'],stock:['Stock','المخزون','Stock'],code:['Code','الرمز','Code'],
  city:['Ville','المدينة','City'],fee:['Frais (MAD)','التوصيل (درهم)','Fee (MAD)'],
  free_from:['Gratuit dès (MAD)','مجاني ابتداء من','Free from (MAD)'],percent:['Réduction (%)','التخفيض (%)','Discount (%)'],
  email:['E-mail','البريد','Email'],announcement:['Annonce','الإعلان','Announcement'],slides:['Diapositives','الشرائح','Slides'],
  video:['Vidéo','الفيديو','Video'],story:['Description','الوصف','Story'],image:['Image','الصورة','Image'],
  text:['Texte','النص','Text'],role:['Rôle','الصلاحية','Role'],id:['Identifiant utilisateur','معرّف المستخدم','User ID'],
  catalog:['Catalogue','الكتالوغ','Catalog'],fulfillment:['Commandes','الطلبات','Fulfillment'],
  upload:['Envoyer un média','رفع ملف','Upload media'],up:['Monter','إلى الأعلى','Move up'],down:['Descendre','إلى الأسفل','Move down']
}
const savingText={fr:'Enregistrement…',ar:'جارٍ الحفظ…',en:'Saving…'}
const uploadingText={fr:'Envoi du média en cours…',ar:'جارٍ رفع الملف…',en:'Uploading media…'}
/** Save button that reports its pending state. Rendered inside a <form>. */
export function SaveButton({lang,label,disabled,className='admin-primary-button admin-save-button'}:{lang:Lang;label?:string;disabled?:boolean;className?:string}){
  const {pending}=useFormStatus()
  return <button type="submit" disabled={disabled||pending} aria-busy={pending} className={className}>{pending?savingText[lang]:label??words.save[lang]}</button>
}
/** Sticky bar kept visible at the bottom of the screen while the form is on screen. */
export function SaveBar({lang,label,busy}:{lang:Lang;label?:string;busy?:boolean}){
  return <div className="admin-save-bar">{busy&&<span className="admin-save-hint">{uploadingText[lang]}</span>}<SaveButton lang={lang} label={label} disabled={busy}/></div>
}
export function RecordEditor({lang,value,action,kind,options}:{lang:Lang;value:RecordData;action:(form:FormData)=>void;kind:string;options?:Record<string,Choice[]>}){
  const [data,set]=useState(value),[notice,setNotice]=useState('')
  const busy=useRef(false)
  const [uploading,setUploading]=useState(false)
  const i=lang==='fr'?0:lang==='ar'?1:2
  const label=(key:string)=>labels[key]?.[i]??key
  async function upload(file:File|undefined,change:(url:string)=>void){
    if(!file||busy.current)return
    busy.current=true;setUploading(true)
    try{change(await uploadMedia(file));setNotice('✓')}catch{setNotice(words.error[lang])}
    finally{busy.current=false;setUploading(false)}
  }
  function editor(key:string,v:Data,change:(next:Data)=>void){
    if(typeof v==='boolean')return <label><span>{label(key)}</span><input type="checkbox" checked={v} onChange={e=>change(e.target.checked)}/></label>
    if(typeof v==='number'||v===null)return <label>{label(key)}<input type="number" value={v??''} onChange={e=>change(e.target.value===''?null:Number(e.target.value))}/></label>
    if(Array.isArray(v)){
      if(key==='media')return <div className="stack"><label>{label(key)}<textarea value={v.join('\n')} onChange={e=>change(e.target.value.split('\n'))}/></label>
        <label>{label('upload')}<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={e=>void upload(e.target.files?.[0],url=>change([...v.filter(Boolean),url]))}/></label></div>
      return <fieldset className="stack"><legend>{label(key)}</legend>{v.map((item,index)=><details key={index}><summary>{label(key)} {index+1}</summary>
        {editor(key,item,next=>change(v.map((it,n)=>n===index?next:it)))}
        {[[-1,'up'],[1,'down']] .map(([delta,axis])=><button key={String(axis)} type="button" disabled={index+Number(delta)<0||index+Number(delta)>=v.length} onClick={()=>{const next=[...v],other=index+Number(delta);[next[index],next[other]]=[next[other],next[index]];change(next)}}>{label(String(axis))}</button>)}
        <button type="button" disabled={['slides','faq'].includes(key)&&v.length<=1} onClick={()=>change(v.filter((_,n)=>n!==index))}>{words.remove[lang]}</button></details>)}
        {v.length<(key==='slides'?8:key==='faq'?12:6)&&<button type="button" onClick={()=>{const tr={fr:'',ar:'',en:''};change([...v,key==='slides'?{title:tr,text:tr,image:'',mobileImage:'',mobilePosition:'bottom',cta:tr,href:'/shop'}:key==='faq'?{question:tr,answer:tr}:key==='trust'?{title:tr,text:tr}:tr])}}>+</button>}</fieldset>
    }
    if(typeof v==='object')return <fieldset className="form-fields"><legend>{label(key)}</legend>{Object.entries(v).map(([sub,val])=><div key={sub}>{editor(sub,val,next=>change({...v,[sub]:next}))}</div>)}</fieldset>
    if(key==='mobilePosition')return <label>{label(key)}<select value={v} onChange={e=>change(e.target.value)}>{['top','center','bottom'].map(position=><option key={position} value={position}>{label(position)}</option>)}</select></label>
    if(typeof v==='string'&&options?.[key])return <label>{label(key)}<select required value={v} onChange={e=>change(e.target.value)}>
      <option value="" disabled>—</option>
      {v&&!options[key].some(choice=>choice.value===v)&&<option value={v}>{v}</option>}
      {options[key].map(choice=><option key={choice.value} value={choice.value}>{choice.label}</option>)}
    </select></label>
    if(key==='role')return <label>{label(key)}<select value={v} onChange={e=>change(e.target.value)}><option value="catalog">{label('catalog')}</option><option value="fulfillment">{label('fulfillment')}</option></select></label>
    return <label>{label(key)}{['fr','ar','en'].includes(key)?<textarea dir={key==='ar'?'rtl':'ltr'} value={v} onChange={e=>change(e.target.value)}/>:<input value={v} onChange={e=>change(e.target.value)}/>}
      {['video','image','mobileImage'].includes(key)&&<><span>{label('upload')}</span><input type="file" accept={key==='video'?'video/mp4,video/webm':'image/jpeg,image/png,image/webp'} onChange={e=>void upload(e.target.files?.[0],change)}/></>}
    </label>
  }
  const normalized=kind==='products'?{...data,media:(data.media as Data[]).filter(Boolean)}:data
  return <form className="panel stack" action={action}>
    <input type="hidden" name="payload" value={JSON.stringify(normalized)}/>
    <SaveButton lang={lang} disabled={uploading}/>
    {Object.entries(data).map(([key,v])=><div key={key}>{editor(key,v,next=>set({...data,[key]:next}))}</div>)}
    <span role="status">{notice}</span>
    <SaveBar lang={lang} busy={uploading}/>
  </form>
}

async function normalizePhoto(file:File):Promise<File>{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))return file
  const image=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas');canvas.width=800;canvas.height=800
    const ctx=canvas.getContext('2d')
    if(!ctx)throw new Error('Image unavailable')
    ctx.fillStyle='#fff';ctx.fillRect(0,0,800,800)
    const scale=Math.min(800/image.width,800/image.height)
    const w=image.width*scale,h=image.height*scale
    ctx.drawImage(image,(800-w)/2,(800-h)/2,w,h)
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Conversion failed')),'image/webp',.88))
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'})
  }finally{image.close()}
}
export async function uploadMedia(original:File):Promise<string>{
  if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(original.type)||original.size>50*1024*1024)throw new Error('Invalid file')
  const file=await normalizePhoto(original)
  if(file.size>30000000)throw new Error('File exceeds storage bucket limit')
  const response=await fetch('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mime:file.type})})
  if(!response.ok)throw new Error('Unable to create media upload')
  const {url,publicUrl}=await response.json()
  const payload=new FormData()
  payload.set('cacheControl','3600')
  payload.set('',file)
  const uploaded=await fetch(url,{method:'PUT',body:payload})
  if(!uploaded.ok)throw new Error('Unable to upload media')
  return publicUrl
}
export function MediaUpload({lang}:{lang:Lang}){
  const router=useRouter()
  const [pending,setPending]=useState(false),[error,setError]=useState(false)
  return <div className="admin-panel stack"><label>{labels.upload[lang==='fr'?0:lang==='ar'?1:2]}<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" disabled={pending} onChange={async e=>{
    const files=Array.from(e.currentTarget.files??[])
    e.currentTarget.value=''
    if(!files.length)return
    setPending(true)
    setError(false)
    try{for(const file of files)await uploadMedia(file);router.refresh()}catch{setError(true)}finally{setPending(false)}
  }}/></label>{error&&<p role="alert">{words.error[lang]}</p>}</div>
}
