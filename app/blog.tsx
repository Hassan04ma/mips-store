import Link from 'next/link'
import {notFound,redirect} from 'next/navigation'
import type {Metadata} from 'next'
import {tr,type Contact,type Lang} from '@/lib/content'
import {hasLanguage,parseBody,postLanguages,type BlogPost,type Inline} from '@/lib/blog'
import {publishedPosts} from '@/lib/blog-store'
import {languages,ogLocale,siteUrl} from '@/lib/seo'
import {V4Shell} from './v4-shell'

const t={
  title:tr('Actualités et conseils','أخبار ونصائح','News and advice'),
  seoTitle:tr('Sabot homme au Maroc : prix, pointure, daim, conseils | MIPS STORE','سابو رجالي في المغرب: الثمن والمقاس وتنظيف الدان | MIPS STORE','Men’s clogs in Morocco: price, size, suede care | MIPS STORE'),
  intro:tr('Prix, pointure en cm, nettoyage du daim, idées de tenues : nos conseils pour choisir et porter un sabot homme au Maroc.','الثمن والمقاس بالسنتيمتر وتنظيف الدان وأفكار التنسيق: نصائحنا لاختيار سابو رجالي في المغرب.','Price, size in cm, suede care and outfit ideas: our advice on choosing men’s clogs in Morocco.'),
  empty:tr('Aucun article pour le moment.','لا توجد مقالات حالياً.','No articles yet.'),
  back:tr('Tous les articles','كل المقالات','All articles'),
  more:tr('À lire aussi','اقرأ أيضاً','Read next'),
  shopTitle:tr('Trouvez votre paire','اختر السابو المناسب لك','Find your pair'),
  shopText:tr('Livraison gratuite partout au Maroc et paiement à la livraison.','توصيل مجاني لكل مدن المغرب والدفع عند الاستلام.','Free delivery across Morocco and cash on delivery.'),
  shop:tr('Voir la collection','شاهد المجموعة','See the collection'),
  home:tr('Accueil','الرئيسية','Home'),
}
const path=(slug?:string)=>'/blog'+(slug?'/'+slug:'')
const day=(value:string,lang:Lang)=>new Intl.DateTimeFormat({fr:'fr-MA',ar:'ar-MA',en:'en-GB'}[lang],{dateStyle:'long',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'))
const absolute=(url:string)=>url.startsWith('/')?siteUrl()+url:url

export async function blogMetadata(lang:Lang,slug?:string):Promise<Metadata>{
  const post=slug?(await publishedPosts()).find(item=>item.slug===slug):undefined
  if(slug&&(!post||!hasLanguage(post,lang)))return {robots:{index:false,follow:true}}
  const title=post?post.title[lang]+' | MIPS STORE':t.seoTitle[lang]
  const description=post?post.excerpt[lang]||post.title[lang]:t.intro[lang]
  const url='/'+lang+path(slug),all=languages(path(slug))
  // Only languages that really exist are announced to search engines.
  const available=post?Object.fromEntries([...postLanguages(post),'x-default' as const].map(code=>[code,all[code]])):all
  const images=[post?.image||'/assets/lifestyle-2.webp']
  return {title:{absolute:title},description,alternates:{canonical:url,languages:available},
    openGraph:{siteName:'MIPS STORE',locale:ogLocale[lang],url,title,description,images,...(post?{type:'article' as const,publishedTime:post.published_on}:{type:'website' as const})},
    twitter:{card:'summary_large_image',title,description,images}}
}

function Text({content,lang}:{content:Inline[];lang:Lang}){
  return content.map((part,index)=>!part.href?part.text:
    part.href.startsWith('/')?<Link key={index} href={'/'+lang+part.href}>{part.text}</Link>:
      <a key={index} href={part.href} target="_blank" rel="noopener noreferrer">{part.text}</a>)
}
function Cards({posts,lang,heading:Heading}:{posts:BlogPost[];lang:Lang;heading:'h2'|'h3'}){
  return <div className="blog-grid">{posts.map(post=><article className="blog-card" key={post.slug}><Link href={'/'+lang+path(post.slug)}>
    {post.image&&<img src={post.image} alt={post.image_alt[lang]} loading="lazy" width={600} height={400}/>}
    <div><time dateTime={post.published_on}>{day(post.published_on,lang)}</time><Heading>{post.title[lang]}</Heading><p>{post.excerpt[lang]}</p></div>
  </Link></article>)}</div>
}
function JsonLd({data}:{data:object}){
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replaceAll('<','\\u003c')}}/>
}

export async function Blog({lang,slug,contact}:{lang:Lang;slug?:string;contact:Contact}){
  const published=await publishedPosts()
  const posts=published.filter(post=>hasLanguage(post,lang)),base='/'+lang
  if(!slug)return <V4Shell lang={lang} path={['blog']} contact={contact} title={t.title[lang]}>
    <p className="blog-intro">{t.intro[lang]}</p>
    {posts.length?<Cards posts={posts} lang={lang} heading="h2"/>:<p>{t.empty[lang]}</p>}
  </V4Shell>
  const post=posts.find(item=>item.slug===slug)
  // The article exists but not in this language: show the list instead of an error (language switch).
  if(!post){if(published.some(item=>item.slug===slug))redirect(base+path());notFound()}
  const others=posts.filter(item=>item.slug!==slug).slice(0,3),url=siteUrl()+base+path(slug)
  return <V4Shell lang={lang} path={['blog',slug]} contact={contact} title={post.title[lang]}>
    <JsonLd data={{'@context':'https://schema.org','@type':'BlogPosting',headline:post.title[lang],description:post.excerpt[lang]||undefined,inLanguage:lang,datePublished:post.published_on,
      mainEntityOfPage:url,...(post.image?{image:[absolute(post.image)]}:{}),author:{'@type':'Organization',name:'MIPS STORE',url:siteUrl()},publisher:{'@id':siteUrl()+'/#organization','@type':'Organization',name:'MIPS STORE',logo:siteUrl()+'/assets/mips-logo-transparent.png'}}}/>
    <JsonLd data={{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:t.home[lang],item:siteUrl()+base},{'@type':'ListItem',position:2,name:t.title[lang],item:siteUrl()+base+path()},{'@type':'ListItem',position:3,name:post.title[lang],item:url}]}}/>
    <article className="blog-article">
      <p className="blog-meta"><Link href={base+path()}>{t.back[lang]}</Link> · <time dateTime={post.published_on}>{day(post.published_on,lang)}</time></p>
      {post.image&&<img className="blog-cover" src={post.image} alt={post.image_alt[lang]||post.title[lang]} width={1200} height={675} fetchPriority="high"/>}
      <div className="blog-body">{parseBody(post.body[lang]).map((block,index)=>block.type==='heading'?<h2 key={index}><Text content={block.content} lang={lang}/></h2>:
        block.type==='list'?<ul key={index}>{block.items.map((item,n)=><li key={n}><Text content={item} lang={lang}/></li>)}</ul>:
          <p key={index}><Text content={block.content} lang={lang}/></p>)}</div>
      <aside className="blog-shop"><div><b>{t.shopTitle[lang]}</b><p>{t.shopText[lang]}</p></div><Link href={base+'#catalog-section'}>{t.shop[lang]}</Link></aside>
    </article>
    {others.length>0&&<section className="blog-more"><h2>{t.more[lang]}</h2><Cards posts={others} lang={lang} heading="h3"/></section>}
  </V4Shell>
}
