'use client'
import {startTransition,useActionState,useState} from 'react'
import {tr,type Lang} from '@/lib/content'
import type {BlogPost} from '@/lib/blog'
import {compress,signedUpload} from './admin-gallery-editor'
import {saveBlogPost,type BlogError} from './blog-actions'

const languages=['fr','ar','en'] as const
const t={
  names:{fr:tr('Français (obligatoire)','الفرنسية (إجباري)','French (required)'),ar:tr('Arabe (facultatif)','العربية (اختياري)','Arabic (optional)'),en:tr('Anglais (facultatif)','الإنجليزية (اختياري)','English (optional)')},
  title:tr('Titre','العنوان','Title'),excerpt:tr('Résumé affiché dans Google (1 ou 2 phrases)','ملخص يظهر في جوجل (جملة أو جملتان)','Summary shown in Google (1 or 2 sentences)'),body:tr('Texte de l’article','نص المقال','Article text'),
  help:tr('Laissez une ligne vide entre deux paragraphes. Sous-titre : « ## Mon sous-titre ». Liste : « - élément ». Lien : « [texte](/product/noir) ».',
    'اترك سطراً فارغاً بين الفقرات. عنوان فرعي: «## العنوان». قائمة: «- عنصر». رابط: «[النص](/product/noir)».',
    'Leave an empty line between paragraphs. Subheading: “## My heading”. List: “- item”. Link: “[text](/product/noir)”.'),
  alt:tr('Description de la photo pour Google','وصف الصورة لجوجل','Photo description for Google'),
  image:tr('Photo principale','الصورة الرئيسية','Main photo'),choose:tr('Choisir une photo','اختر صورة','Choose a photo'),remove:tr('Retirer la photo','حذف الصورة','Remove photo'),
  uploading:tr('Envoi de la photo…','جارٍ رفع الصورة…','Uploading photo…'),uploadError:tr('La photo n’a pas pu être envoyée. Utilisez une image JPG, PNG ou WebP et réessayez.','تعذر رفع الصورة. استعمل صورة JPG أو PNG أو WebP وحاول من جديد.','The photo could not be uploaded. Use a JPG, PNG or WebP image and try again.'),
  date:tr('Date de publication','تاريخ النشر','Publication date'),active:tr('Visible sur le site','ظاهر في الموقع','Visible on the site'),
  save:tr('Enregistrer','حفظ','Save'),saving:tr('Enregistrement…','جارٍ الحفظ…','Saving…'),
}
const errors:Record<BlogError,ReturnType<typeof tr>>={
  session:tr('Session expirée. Copiez votre texte, puis reconnectez-vous.','انتهت الجلسة. انسخ النص ثم سجّل الدخول من جديد.','Session expired. Copy your text, then sign in again.'),
  forbidden:tr('Action non autorisée pour votre rôle.','هذا الإجراء غير مسموح لصلاحيتك.','This action is not allowed for your role.'),
  title:tr('Écrivez un titre en français.','اكتب عنواناً بالفرنسية.','Write a title in French.'),
  body:tr('Écrivez le texte en français.','اكتب النص بالفرنسية.','Write the text in French.'),
  language:tr('En arabe et en anglais, remplissez le titre et le texte, ou laissez les deux vides.','في العربية والإنجليزية، املأ العنوان والنص معاً أو اتركهما فارغين.','For Arabic and English, fill in both the title and the text, or leave both empty.'),
  length:tr('Un texte est trop long (titre : 160 caractères, résumé : 320).','أحد النصوص طويل جداً (العنوان: 160 حرفاً، الملخص: 320).','One text is too long (title: 160 characters, summary: 320).'),
  image:tr('Cette photo ne peut pas être utilisée. Choisissez-en une autre.','لا يمكن استعمال هذه الصورة. اختر صورة أخرى.','This photo cannot be used. Choose another one.'),
  date:tr('Choisissez une date de publication valide.','اختر تاريخ نشر صحيحاً.','Choose a valid publication date.'),
  exists:tr('Un article avec ce titre existe déjà. Changez le titre français.','يوجد مقال بهذا العنوان. غيّر العنوان الفرنسي.','An article with this title already exists. Change the French title.'),
  migration:tr('Le blog n’est pas encore activé dans la base de données.','لم يتم تفعيل المدونة بعد في قاعدة البيانات.','The blog is not yet enabled in the database.'),
  database:tr('L’article n’a pas été enregistré. Réessayez.','لم يتم حفظ المقال. حاول مرة أخرى.','The article was not saved. Try again.'),
}

export function BlogEditor({lang,post,isNew}:{lang:Lang;post:BlogPost;isNew?:boolean}){
  const [value,setValue]=useState(post)
  const [upload,setUpload]=useState<'idle'|'busy'|'error'>('idle')
  const [state,submit,pending]=useActionState(saveBlogPost.bind(null,lang,isNew?null:post.slug),{})
  const write=(key:'title'|'excerpt'|'body'|'image_alt',code:Lang,text:string)=>setValue(previous=>({...previous,[key]:{...previous[key],[code]:text}}))
  async function choose(file?:File){
    if(!file)return
    setUpload('busy')
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('type')
      const image=await signedUpload((await compress(file)).large,'image/webp')
      setValue(previous=>({...previous,image}))
      setUpload('idle')
    }catch{setUpload('error')}
  }
  // onSubmit instead of a form action: React would otherwise reset the fields after an error.
  return <form className="blog-editor" onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);startTransition(()=>submit(form))}}>
    {languages.map(code=><details key={code} open={code==='fr'||code===lang}><summary>{t.names[code][lang]}</summary>
      <div className="blog-editor-fields" dir={code==='ar'?'rtl':'ltr'}>
        <label>{t.title[lang]}<input name={'title_'+code} value={value.title[code]} maxLength={160} required={code==='fr'} onChange={event=>write('title',code,event.target.value)}/></label>
        <label>{t.excerpt[lang]}<textarea name={'excerpt_'+code} rows={2} maxLength={320} value={value.excerpt[code]} onChange={event=>write('excerpt',code,event.target.value)}/></label>
        <label>{t.body[lang]}<textarea name={'body_'+code} rows={14} maxLength={30000} required={code==='fr'} value={value.body[code]} onChange={event=>write('body',code,event.target.value)}/></label>
        <label>{t.alt[lang]}<input name={'image_alt_'+code} value={value.image_alt[code]} maxLength={200} onChange={event=>write('image_alt',code,event.target.value)}/></label>
      </div></details>)}
    <p className="blog-editor-help">{t.help[lang]}</p>
    <fieldset><legend>{t.image[lang]}</legend>
      {value.image&&<img src={value.image} alt="" width={240} height={160}/>}
      <input type="hidden" name="image" value={value.image}/>
      <label>{t.choose[lang]}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={upload==='busy'} onChange={event=>{void choose(event.target.files?.[0]);event.target.value=''}}/></label>
      {value.image&&<button type="button" onClick={()=>setValue(previous=>({...previous,image:''}))}>{t.remove[lang]}</button>}
      {upload!=='idle'&&<p role={upload==='error'?'alert':'status'}>{(upload==='error'?t.uploadError:t.uploading)[lang]}</p>}
    </fieldset>
    <div className="blog-editor-row">
      <label>{t.date[lang]}<input type="date" name="published_on" required value={value.published_on} onChange={event=>setValue({...value,published_on:event.target.value})}/></label>
      <label className="blog-editor-check"><input type="checkbox" name="active" checked={value.active} onChange={event=>setValue({...value,active:event.target.checked})}/>{t.active[lang]}</label>
    </div>
    {state.error&&<p className="admin-alert error" role="alert">{errors[state.error][lang]}</p>}
    <button className="admin-primary-button" disabled={pending||upload==='busy'}>{(pending?t.saving:t.save)[lang]}</button>
  </form>
}
