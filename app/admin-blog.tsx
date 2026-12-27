import {tr,type Lang} from '@/lib/content'
import type {staff} from '@/lib/db'
import {defaultPosts,isPublished,mergePosts,today,type BlogPost} from '@/lib/blog'
import {blogColumns,blogMigration,isMissingTable} from '@/lib/blog-store'
import {siteUrl} from '@/lib/seo'
import {BlogEditor} from './admin-blog-editor'
import {deleteBlogPost} from './blog-actions'

type Client=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
const blank=()=>({fr:'',ar:'',en:''})

export async function BlogSection({lang,client}:{lang:Lang;client:Client}){
  const {data,error}=await client.from('blog_posts').select(blogColumns).order('published_on',{ascending:false}).limit(500)
  const missing=isMissingTable(error?.code)
  if(error&&!missing)return <p className="admin-alert error" role="alert">{tr('Les articles n’ont pas pu être chargés. Actualisez la page.','تعذر تحميل المقالات. حدّث الصفحة.','The articles could not be loaded. Refresh the page.')[lang]}</p>
  const posts=mergePosts((data??[]) as BlogPost[]),day=today()
  return <div className="admin-editor-list">
    {missing&&<p className="admin-alert error" role="alert">{tr('Les articles sont visibles sur le site, mais pas encore modifiables : appliquez '+blogMigration+' dans Supabase.','المقالات ظاهرة في الموقع لكن لا يمكن تعديلها بعد: طبّق '+blogMigration+' في Supabase.','Articles are visible on the site but cannot be edited yet: apply '+blogMigration+' in Supabase.')[lang]}</p>}
    {!missing&&<details className="admin-add-record"><summary>{tr('Écrire un article','كتابة مقال','Write an article')[lang]} +</summary>
      <BlogEditor lang={lang} isNew post={{slug:'',title:blank(),excerpt:blank(),body:blank(),image:'',image_alt:blank(),active:false,published_on:day}}/></details>}
    {posts.map(post=>{
      const live=isPublished(post,day)
      return <details key={post.slug}><summary className="admin-record-summary"><span className="admin-summary-row">
        <span className="admin-thumb">{post.image?<img src={post.image} alt="" loading="lazy" width={48} height={48}/>:<span aria-hidden="true">—</span>}</span>
        <span className="admin-summary-text"><b>{post.title[lang]||post.title.fr}</b><small dir="ltr">{post.published_on} · /blog/{post.slug}</small></span>
        <span className={'admin-status '+(live?'status-delivered':'status-new')}>{(live?tr('Publié','منشور','Published'):post.active?tr('Programmé','مجدول','Scheduled'):tr('Masqué','مخفي','Hidden'))[lang]}</span>
      </span></summary>
        {live&&<p><a href={siteUrl()+'/'+(post.title[lang]&&post.body[lang]?lang:'fr')+'/blog/'+post.slug} target="_blank" rel="noopener noreferrer">{tr('Voir l’article','عرض المقال','View article')[lang]} ↗</a></p>}
        {!missing&&<BlogEditor key={JSON.stringify(post)} lang={lang} post={post}/>}
        {!missing&&!defaultPosts.some(item=>item.slug===post.slug)&&<form className="blog-editor-delete" action={deleteBlogPost.bind(null,lang,post.slug)}>
          <label><input type="checkbox" name="confirm" value="yes" required/>{tr('Oui, supprimer définitivement cet article','نعم، احذف هذا المقال نهائياً','Yes, permanently delete this article')[lang]}</label>
          <button className="admin-logout">{tr('Supprimer','حذف','Delete')[lang]}</button></form>}
      </details>
    })}
  </div>
}
