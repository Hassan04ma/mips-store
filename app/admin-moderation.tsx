'use client'
import {useEffect,useState} from 'react'
import {useFormStatus} from 'react-dom'
import {tr,type Lang} from '@/lib/content'

const text={
  remove:tr('Supprimer','حذف','Delete'),
  confirm:tr('Confirmer la suppression','تأكيد الحذف','Confirm deletion'),
  cancel:tr('Annuler','إلغاء','Cancel'),
  working:tr('Suppression…','جارٍ الحذف…','Deleting…'),
  irreversible:tr('Cette action est définitive.','هذا الإجراء نهائي.','This cannot be undone.'),
  selected:tr('sélectionné(s)','محدد(ة)','selected'),
  selectAll:tr('Tout sélectionner sur cette page','تحديد الكل في هذه الصفحة','Select all on this page'),
  deleteSelected:tr('Supprimer la sélection','حذف المحدد','Delete selected'),
  approve:tr('Approuver','الموافقة','Approve'),
  hide:tr('Refuser / masquer','رفض / إخفاء','Reject / hide'),
  approveSelected:tr('Approuver la sélection','الموافقة على المحدد','Approve selected'),
  hideSelected:tr('Refuser la sélection','رفض المحدد','Reject selected'),
  published:tr('Publié','منشور','Published'),
  pending:tr('À modérer','بانتظار المراجعة','Pending review'),
  empty:tr('Aucun avis pour le moment.','لا توجد تعليقات حالياً.','No reviews yet.'),
  restock:tr('Remettre les articles en stock (commandes non annulées)','إرجاع المنتجات إلى المخزون (للطلبات غير الملغاة)','Return items to stock (orders not already cancelled)'),
  backup:tr('Une copie de sauvegarde de chaque commande est conservée.','يتم الاحتفاظ بنسخة احتياطية من كل طلبية.','A backup copy of each order is kept.'),
}

/** Two-step delete: the first click asks for confirmation, the second submits with confirm=yes. Must sit inside a <form>. */
export function ConfirmDelete({lang,count,label,disabled,op}:{lang:Lang;count?:number;label?:string;disabled?:boolean;op?:string}){
  const [asking,setAsking]=useState(false)
  const {pending}=useFormStatus()
  if(!asking)return <button type="button" className="admin-danger-button" disabled={disabled||pending} onClick={()=>setAsking(true)}>{label??text.remove[lang]}</button>
  return <span className="admin-confirm" role="group">
    <span>{text.irreversible[lang]}{count!==undefined&&count>1?' ('+count+')':''}</span>
    <input type="hidden" name="confirm" value="yes"/>
    <button type="submit" name={op?'op':undefined} value={op} className="admin-danger-button solid" disabled={pending}>{pending?text.working[lang]:text.confirm[lang]}</button>
    <button type="button" className="admin-ghost-button" disabled={pending} onClick={()=>setAsking(false)}>{text.cancel[lang]}</button>
  </span>
}

function useSelection(formId:string){
  const [count,setCount]=useState(0),[total,setTotal]=useState(0)
  useEffect(()=>{
    const boxes=()=>Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name=ids][form="${formId}"]`))
    const update=()=>{const list=boxes();setTotal(list.length);setCount(list.filter(box=>box.checked).length)}
    update()
    document.addEventListener('change',update)
    return ()=>document.removeEventListener('change',update)
  },[formId])
  const toggleAll=(checked:boolean)=>{
    document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name=ids][form="${formId}"]`).forEach(box=>{box.checked=checked})
    document.dispatchEvent(new Event('change'))
  }
  return {count,total,toggleAll}
}

/** Toolbar for bulk order deletion. Order checkboxes elsewhere on the page join this form through the form="" attribute. */
export function OrderBulkBar({lang,action,back}:{lang:Lang;action:(form:FormData)=>void;back:string}){
  const formId='orders-bulk'
  const {count,total,toggleAll}=useSelection(formId)
  return <form id={formId} action={action} className="admin-panel admin-bulk-bar">
    <input type="hidden" name="back" value={back}/>
    <label className="admin-bulk-all"><input type="checkbox" checked={total>0&&count===total} disabled={!total} onChange={e=>toggleAll(e.target.checked)}/>{text.selectAll[lang]}</label>
    <strong>{count} {text.selected[lang]}</strong>
    <label className="admin-bulk-restock"><input type="checkbox" name="restock" defaultChecked/>{text.restock[lang]}</label>
    <ConfirmDelete lang={lang} count={count} label={text.deleteSelected[lang]} disabled={!count}/>
    <small>{text.backup[lang]}</small>
  </form>
}

/** Delete button for a single order. */
export function OrderDelete({lang,action,id,back}:{lang:Lang;action:(form:FormData)=>void;id:string;back:string}){
  return <form action={action} className="admin-order-delete">
    <input type="hidden" name="ids" value={id}/><input type="hidden" name="back" value={back}/>
    <label><input type="checkbox" name="restock" defaultChecked/>{text.restock[lang]}</label>
    <ConfirmDelete lang={lang}/>
  </form>
}

type Review={id:string;product:string;rating:number;body:string;approved:boolean;photo_path:string|null;created_at:string}

function QuickAction({lang,action,id,op,label}:{lang:Lang;action:(form:FormData)=>void;id:string;op:'approve'|'hide'|'delete';label?:string}){
  return <form action={action} className="admin-inline-form">
    <input type="hidden" name="ids" value={id}/>{op!=='delete'&&<input type="hidden" name="op" value={op}/>}
    {op==='delete'?<ConfirmDelete lang={lang} op="delete"/>:<QuickButton label={label??''} primary={op==='approve'}/>}
  </form>
}
function QuickButton({label,primary}:{label:string;primary?:boolean}){
  const {pending}=useFormStatus()
  return <button type="submit" disabled={pending} className={primary?'admin-primary-button':'admin-ghost-button'}>{pending?'…':label}</button>
}
function BulkButton({op,label,disabled,primary}:{op:string;label:string;disabled:boolean;primary?:boolean}){
  const {pending}=useFormStatus()
  return <button type="submit" name="op" value={op} disabled={disabled||pending} className={primary?'admin-primary-button':'admin-ghost-button'}>{label}</button>
}

export function ReviewModeration({lang,reviews,action}:{lang:Lang;reviews:Review[];action:(form:FormData)=>void}){
  const formId='reviews-bulk'
  const {count,total,toggleAll}=useSelection(formId)
  return <>
    <form id={formId} action={action} className="admin-panel admin-bulk-bar">
      <label className="admin-bulk-all"><input type="checkbox" checked={total>0&&count===total} disabled={!total} onChange={e=>toggleAll(e.target.checked)}/>{text.selectAll[lang]}</label>
      <strong>{count} {text.selected[lang]}</strong>
      <BulkButton op="approve" label={text.approveSelected[lang]} disabled={!count} primary/>
      <BulkButton op="hide" label={text.hideSelected[lang]} disabled={!count}/>
      <ConfirmDelete lang={lang} count={count} label={text.deleteSelected[lang]} disabled={!count} op="delete"/>
    </form>
    {!reviews.length&&<p className="admin-empty-state">{text.empty[lang]}</p>}
    <section className="admin-reviews-grid">{reviews.map(r=><article className="admin-review-card" key={r.id}>
      <div className="admin-review-top">
        <label className="admin-select-item"><input type="checkbox" name="ids" value={r.id} form={formId} aria-label={r.product}/><b>{r.product}</b></label>
        <span className={'admin-status '+(r.approved?'status-delivered':'status-new')}>{r.approved?text.published[lang]:text.pending[lang]}</span>
      </div>
      <h3>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)} <small>{r.rating}/5</small></h3>
      <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString(lang)}</time>
      <p>{r.body}</p>
      {r.photo_path&&<a href={'/api/review-photo/'+r.id}><img src={'/api/review-photo/'+r.id} alt="" width="180" height="180"/></a>}
      <div className="admin-review-actions">
        {r.approved?<QuickAction lang={lang} action={action} id={r.id} op="hide" label={text.hide[lang]}/>:<QuickAction lang={lang} action={action} id={r.id} op="approve" label={text.approve[lang]}/>}
        {!r.approved&&<QuickAction lang={lang} action={action} id={r.id} op="hide" label={text.hide[lang]}/>}
        <QuickAction lang={lang} action={action} id={r.id} op="delete"/>
      </div>
    </article>)}</section>
  </>
}
