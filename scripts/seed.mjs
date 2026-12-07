import {writeFileSync} from 'node:fs'
import {seedCategory,seedProducts,seedVariants,defaultHome,defaultContact} from '../lib/content.ts'
const lit=s=>"'"+String(s).replaceAll("'","''")+"'"
const j=v=>lit(JSON.stringify(v))+'::jsonb'
const rows=[
 'insert into public.categories values ('+[lit(seedCategory.slug),j(seedCategory.title),'true'].join(',')+');',
 ...seedProducts.map(p=>'insert into public.products values ('+[lit(p.slug),lit(p.category),j(p.title),j(p.description),j(p.media),'true'].join(',')+');'),
 ...seedVariants.map(v=>'insert into public.variants values ('+[lit(v.sku),lit(v.product),j(v.color),v.size,v.price,'null',0,'true'].join(',')+');'),
 "insert into public.settings values ('home',"+j(defaultHome)+"),('contact',"+j(defaultContact)+");"
]
writeFileSync(new URL('../supabase/migrations/20261207010300_signature_catalog.sql',import.meta.url),rows.join('\n')+'\n')
