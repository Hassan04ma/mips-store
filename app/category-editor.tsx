'use client'
import {useState} from 'react'
import type {Lang} from '@/lib/content'
import {SaveBar,SaveButton,uploadMedia} from '@/app/admin-editor'

type Translation={fr:string;ar:string;en:string}
export type CategoryDraft={slug:string;title:Translation;image:string;active:boolean}

const captions={
  fr:{title:'Nom de la catégorie',slug:'Identifiant (URL)',image:'Image de la catégorie',upload:'Importer une image',change:'Changer l’image',remove:'Supprimer l’image',none:'Aucune image',active:'Publiée',save:'Enregistrer la catégorie',error:'Import impossible. Réessayez.',hint:'JPG, PNG ou WebP. L’image est convertie en WebP 800 × 800.'},
  ar:{title:'اسم التصنيف',slug:'المعرّف (الرابط)',image:'صورة التصنيف',upload:'رفع صورة',change:'تغيير الصورة',remove:'حذف الصورة',none:'لا توجد صورة',active:'منشور',save:'حفظ التصنيف',error:'فشل الرفع، حاول مرة أخرى.',hint:'JPG أو PNG أو WebP. تتحول الصورة إلى WebP بمقاس 800 × 800.'},
  en:{title:'Category name',slug:'Identifier (URL)',image:'Category image',upload:'Upload an image',change:'Change image',remove:'Remove image',none:'No image',active:'Published',save:'Save category',error:'Upload failed. Please retry.',hint:'JPG, PNG or WebP. The image is converted to an 800 × 800 WebP.'},
} as const
const languages=[['fr','Français'],['ar','العربية'],['en','English']] as const

/** Category form with an image that is uploaded to Supabase Storage and saved in categories.image. */
export function CategoryEditor({lang,value,action,isNew}:{lang:Lang;value:CategoryDraft;action:(form:FormData)=>void;isNew?:boolean}){
  const [draft,setDraft]=useState<CategoryDraft>({...value,image:value.image??''})
  const [pending,setPending]=useState(false),[error,setError]=useState('')
  const label=captions[lang]
  return <form className="admin-category-editor panel stack" action={action}>
    <input type="hidden" name="payload" value={JSON.stringify({...draft,image:draft.image||null})}/>
    <div className="admin-category-image">
      <div className="admin-category-preview">{draft.image?<img src={draft.image} alt={draft.title[lang]||draft.slug}/>:<span>{label.none}</span>}</div>
      <div className="stack">
        <strong>{label.image}</strong>
        <small>{label.hint}</small>
        <label className="admin-ghost-button admin-upload-button">{pending?'…':draft.image?label.change:label.upload}
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} hidden onChange={async e=>{
            const file=e.currentTarget.files?.[0];e.currentTarget.value=''
            if(!file)return
            setPending(true);setError('')
            try{const url=await uploadMedia(file);setDraft(prev=>({...prev,image:url}))}catch{setError(label.error)}finally{setPending(false)}
          }}/>
        </label>
        {draft.image&&<button type="button" className="admin-danger-button" onClick={()=>setDraft(prev=>({...prev,image:''}))}>{label.remove}</button>}
        {error&&<p role="alert" className="admin-alert error">{error}</p>}
      </div>
    </div>
    {languages.map(([code,name])=><label key={code}>{label.title} · {name}
      <input required maxLength={1500} dir={code==='ar'?'rtl':'ltr'} value={draft.title[code]} onChange={e=>setDraft(prev=>({...prev,title:{...prev.title,[code]:e.target.value}}))}/></label>)}
    <label>{label.slug}<input required pattern="[a-z0-9-]+" maxLength={80} readOnly={!isNew} value={draft.slug} onChange={e=>setDraft(prev=>({...prev,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'')}))}/></label>
    <label className="admin-product-toggle"><input type="checkbox" checked={draft.active} onChange={e=>setDraft(prev=>({...prev,active:e.target.checked}))}/>{label.active}</label>
    <SaveButton lang={lang} label={label.save} disabled={pending}/>
    <SaveBar lang={lang} label={label.save} busy={pending}/>
  </form>
}
