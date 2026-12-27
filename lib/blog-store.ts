import 'server-only'
import {service} from './db'
import {defaultPosts,isPublished,mergePosts,type BlogPost} from './blog'

export const blogMigration='20261227120000_blog_posts.sql'
export const isMissingTable=(code?:string)=>['42P01','PGRST205'].includes(code??'')
export const blogColumns='slug,title,excerpt,body,image,image_alt,active,published_on'

/** Articles visitors can read. Without the blog table (migration not applied yet) the built-in articles are shown. */
export async function publishedPosts():Promise<BlogPost[]>{
  const db=service()
  if(!db)return defaultPosts.filter(post=>isPublished(post))
  const {data,error}=await db.from('blog_posts').select(blogColumns).order('published_on',{ascending:false}).limit(500)
  if(error){
    // An unknown failure must not bring back an article the store has hidden, nor answer 404 to search engines.
    if(!isMissingTable(error.code)){console.error('Blog unavailable',{code:error.code});throw new Error('Blog unavailable')}
    return defaultPosts.filter(post=>isPublished(post))
  }
  return mergePosts(data as BlogPost[]).filter(post=>isPublished(post))
}
