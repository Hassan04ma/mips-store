'use client'
import {useState} from 'react'
import {type Lang,isVideo} from '@/lib/content'
import {SaveBar,SaveButton,uploadMedia,type Choice} from '@/app/admin-editor'
type Translation={fr:string;ar:string;en:string}
export type ProductDraft={slug:string;category:string;title:Translation;description:Translation;seo_title:Translation;seo_description:Translation;tags:string[];media:string[];featured?:boolean;new_arrival?:boolean;active:boolean}
const languages=['fr','ar','en'] as const
const captions={
 fr:{info:'Informations du produit',title:'Nom du produit',description:'Description',media:'Images et vidéos',upload:'Importer des fichiers',hint:'Images converties en WebP 800 × 800 px, fond blanc, sans déformer le produit.',seo:'Référencement Google',seoTitle:'Titre SEO',seoDesc:'Meta description',tags:'Tags / mots-clés (virgules)',category:'Catégorie',slug:'URL du produit',publish:'Publier le produit',featured:'Produit vedette',newArrival:'Nouveauté',status:'Publication',variants:'Prix, pointures, couleurs et stock',manage:'Gérer les variantes et le stock',save:'Enregistrer le produit',error:'Import impossible. Vérifiez le stockage et réessayez.',cover:'Principale'},
 ar:{info:'معلومات المنتوج',title:'اسم المنتوج',description:'الوصف',media:'الصور والفيديوهات',upload:'رفع الملفات',hint:'الصور كتتحول لـWebP بمقاس 800 × 800 مع خلفية بيضاء بلا تشويه.',seo:'SEO ومحركات البحث',seoTitle:'عنوان SEO',seoDesc:'وصف Meta',tags:'الكلمات المفتاحية (بفواصل)',category:'التصنيف',slug:'رابط المنتوج',publish:'نشر المنتوج',featured:'منتوج مميز',newArrival:'منتوج جديد',status:'النشر',variants:'الثمن والمقاسات والألوان والمخزون',manage:'إدارة المقاسات والمخزون',save:'حفظ المنتوج',error:'فشل الرفع، تأكد من التخزين وحاول مرة أخرى.',cover:'الرئيسية'},
 en:{info:'Product details',title:'Product name',description:'Description',media:'Images and videos',upload:'Upload files',hint:'Images are converted to white-background 800 × 800 WebP without distortion.',seo:'Google SEO',seoTitle:'SEO title',seoDesc:'Meta description',tags:'Tags / keywords (commas)',category:'Category',slug:'Product URL',publish:'Publish product',featured:'Featured',newArrival:'New arrival',status:'Publishing',variants:'Prices, sizes, colours and stock',manage:'Manage variants and stock',save:'Save product',error:'Upload failed. Check media storage and retry.',cover:'Cover'}
} as const
const empty:Translation={fr:'',ar:'',en:''}
export function ProductEditor({lang,value,action,categories=[]}:{lang:Lang;value:ProductDraft;action:(form:FormData)=>void;categories?:Choice[]}){
 const [draft,setDraft]=useState<ProductDraft>({...value,seo_title:value.seo_title??{...empty},seo_description:value.seo_description??{...empty},tags:value.tags??[],media:value.media??[]})
 const [locale,setLocale]=useState<Lang>(lang),[pending,setPending]=useState(false),[error,setError]=useState('')
 const [tagText,setTagText]=useState((value.tags??[]).join(', '))
 const label=captions[lang],media=draft.media.filter(Boolean)
 const setField=<K extends keyof ProductDraft>(key:K,value:ProductDraft[K])=>setDraft(prev=>({...prev,[key]:value}))
 const setTranslation=(key:'title'|'description'|'seo_title'|'seo_description',value:string)=>setDraft(prev=>({...prev,[key]:{...prev[key],[locale]:value}}))
 const shift=(index:number,delta:number)=>{const next=[...media];const other=index+delta;if(other<0||other>=media.length)return;[next[index],next[other]]=[next[other],next[index]];setField('media',next)}
 return <form className="admin-product-editor" action={action}>
  <input type="hidden" name="payload" value={JSON.stringify({...draft,media})}/>
  <div className="admin-product-primary">
   <SaveButton lang={lang} label={label.save} disabled={pending} className="admin-product-submit admin-save-button"/>
   <section className="admin-product-card"><h2>{label.info}</h2>
    <div className="admin-product-locales">{languages.map(code=><button type="button" key={code} onClick={()=>setLocale(code)} aria-pressed={locale===code} className={locale===code?'current':''}>{code==='fr'?'Français':code==='ar'?'العربية':'English'}</button>)}</div>
    <label>{label.title}<input required maxLength={1500} dir={locale==='ar'?'rtl':'ltr'} value={draft.title[locale]} onChange={e=>setTranslation('title',e.target.value)}/></label>
    <label>{label.description}<textarea required rows={5} dir={locale==='ar'?'rtl':'ltr'} value={draft.description[locale]} onChange={e=>setTranslation('description',e.target.value)}/></label>
   </section>
   <section className="admin-product-card"><h2>{label.media}</h2><p className="admin-product-help">{label.hint}</p>
    <label className="admin-product-upload"><strong>{pending?'…':label.upload}</strong><small>JPG, PNG, WebP, MP4, WebM · {media.length}/100</small>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" disabled={pending} onChange={async e=>{
       const list=Array.from(e.currentTarget.files??[]);e.currentTarget.value='';if(!list.length)return
       setPending(true);setError('')
       try{if(media.length+list.length>100)throw new Error('limit')
         for(const file of list){const url=await uploadMedia(file);setDraft(prev=>({...prev,media:[...prev.media,url]}))}
       }catch{setError(label.error)}finally{setPending(false)}
      }}/>
    </label>
    {error&&<p role="alert" className="admin-alert error">{error}</p>}
    <div className="admin-product-photos">{media.map((src,index)=><div className="admin-product-photo" key={src+index}>
      {isVideo(src)?<video muted src={src} preload="metadata"/>:<img src={src} alt={label.media+' '+(index+1)} loading="lazy"/>}
      {index===0&&<small>{label.cover}</small>}
      <div><button type="button" disabled={index===0} aria-label="Move earlier" onClick={()=>shift(index,-1)}>←</button>
      <button type="button" disabled={index===media.length-1} aria-label="Move later" onClick={()=>shift(index,1)}>→</button>
      <button type="button" aria-label="Remove" onClick={()=>setField('media',media.filter((_,i)=>i!==index))}>×</button></div>
     </div>)}</div>
   </section>
   <section className="admin-product-card"><h2>{label.seo}</h2>
     <label>{label.seoTitle}<input maxLength={160} dir={locale==='ar'?'rtl':'ltr'} value={draft.seo_title[locale]} onChange={e=>setTranslation('seo_title',e.target.value)}/></label>
     <p className="admin-product-help">{draft.seo_title[locale].length}/160</p>
     <label>{label.seoDesc}<textarea rows={3} maxLength={320} dir={locale==='ar'?'rtl':'ltr'} value={draft.seo_description[locale]} onChange={e=>setTranslation('seo_description',e.target.value)}/></label>
     <label>{label.tags}<input value={tagText} onChange={e=>{setTagText(e.target.value);setField('tags',e.target.value.split(',').map(x=>x.trim()).filter(Boolean))}}/></label>
     <div className="admin-product-seo-preview"><small>mipsstore.com / {locale} / product / {draft.slug||'…'}</small><strong>{draft.seo_title[locale]||draft.title[locale]||'MIPS STORE'}</strong><p>{draft.seo_description[locale]||draft.description[locale]}</p></div>
   </section>
  </div>
  <aside className="admin-product-aside">
   <section className="admin-product-card"><h2>{label.status}</h2>
    <label className="admin-product-toggle"><input type="checkbox" checked={draft.active} onChange={e=>setField('active',e.target.checked)}/>{label.publish}</label>
    <label className="admin-product-toggle"><input type="checkbox" checked={Boolean(draft.featured)} onChange={e=>setField('featured',e.target.checked)}/>{label.featured}</label>
    <label className="admin-product-toggle"><input type="checkbox" checked={Boolean(draft.new_arrival)} onChange={e=>setField('new_arrival',e.target.checked)}/>{label.newArrival}</label>
   </section>
   <section className="admin-product-card">
    <label>{label.slug}<input required pattern="[a-z0-9-]+" maxLength={80} value={draft.slug} onChange={e=>setField('slug',e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))}/></label>
    <label>{label.category}{categories.length?<select required value={draft.category} onChange={e=>setField('category',e.target.value)}>
      {draft.category&&!categories.some(choice=>choice.value===draft.category)&&<option value={draft.category}>{draft.category}</option>}
      {categories.map(choice=><option key={choice.value} value={choice.value}>{choice.label}</option>)}
    </select>:<input required value={draft.category} onChange={e=>setField('category',e.target.value)}/>}</label>
    <a href={'/'+lang+'/product/'+draft.slug} target="_blank" rel="noopener noreferrer">Aperçu ↗</a>
   </section>
   <section className="admin-product-card"><h2>{label.variants}</h2><a href={'/'+lang+'/admin?tab=variants'}>{label.manage} ↗</a></section>
   <SaveButton lang={lang} label={label.save} disabled={pending} className="admin-product-submit admin-save-button"/>
  </aside>
  <SaveBar lang={lang} label={label.save} busy={pending}/>
 </form>
}
