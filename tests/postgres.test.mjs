import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {test} from 'node:test'
import {PGlite} from '@electric-sql/pglite'

test('Postgres checkout, RLS, idempotency, last-unit protection and inventory restoration',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    for(const file of (await readdir(dir)).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
    await db.exec("insert into public.shipping values('agadir','{\"fr\":\"Agadir\",\"en\":\"Agadir\",\"ar\":\"أكادير\"}',20,null,true); update public.variants set stock=1 where sku='MIPS-OLIVE-41'")
    const id=randomUUID(),sku='MIPS-OLIVE-41'
    const order=(key,expected=240,hash='sha')=>db.query('select public.checkout_cod($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',
      [key,hash,'Test','0612345678','agadir','Test address','',JSON.stringify([{sku,qty:1}]),'',expected])
    await assert.rejects(order(id,220),/price_changed/)
    assert.equal((await order(id)).rows[0].result.total,240)
    assert.equal((await order(id)).rows[0].result.id,id)
    await assert.rejects(order(id,240,'other'),/idempotency_conflict/)
    await assert.rejects(order(randomUUID()),/stock_unavailable/)
    await db.exec('set role anon')
    await assert.rejects(db.query('select * from public.orders'),/permission denied/)
    await assert.rejects(order(randomUUID()),/permission denied/)
    await db.exec('reset role')
    const owner=randomUUID()
    await db.query('insert into auth.users values ($1)',[owner])
    await db.query("insert into public.staff values ($1,'owner')",[owner])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    await db.exec('set role authenticated')
    assert.equal((await db.query("select public.change_order_status($1,'cancelled') result",[id])).rows[0].result,true)
    await assert.rejects(db.query("update public.staff set role='catalog' where id=$1",[owner]),/owner_protected/)
    await db.exec('reset role')
    const shopper=randomUUID(), outsider=randomUUID(), linked=randomUUID()
    await db.query('insert into auth.users values ($1),($2)',[shopper,outsider])
    await db.query('select public.checkout_customer($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[
      linked,'customer-hash','Shopper','0600000000','agadir','Test address','',JSON.stringify([{sku,qty:1}]),'',240,shopper
    ])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await db.exec('set role authenticated')
    assert.equal((await db.query('select id from public.orders where id=$1',[linked])).rows.length,0)
    assert.equal((await db.query('select public.cancel_customer_order($1) result',[linked])).rows[0].result,false)
    await assert.rejects(db.query('insert into public.customer_profiles(user_id) values($1)',[shopper]),/row-level security/)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[shopper])
    assert.equal((await db.query('select id from public.orders where id=$1',[linked])).rows.length,1)
    assert.equal((await db.query('select public.cancel_customer_order($1) result',[linked])).rows[0].result,true)
    assert.equal((await db.query('select public.cancel_customer_order($1) result',[linked])).rows[0].result,false)
    await db.exec('reset role')
    assert.equal((await db.query('select stock from public.variants where sku=$1',[sku])).rows[0].stock,1)
    const delivered=randomUUID()
    await db.query('select public.checkout_customer($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[
      delivered,'review-test','Shopper','0600000000','agadir','Test address','',JSON.stringify([{sku,qty:1}]),'',240,shopper
    ])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    await db.exec('set role authenticated')
    for(const status of ['no_answer','confirmed','preparing','collected','shipped','out_for_delivery','delivered']){
      assert.equal((await db.query('select public.change_order_status($1,$2) result',[delivered,status])).rows[0].result,true)
    }
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await assert.rejects(db.query("insert into public.product_reviews(user_id,product,rating,body) values($1,'olive',5,'QA review')",[outsider]),/row-level security/)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[shopper])
    const photo=randomUUID()+'.png'
    await assert.rejects(db.query("insert into public.product_reviews(user_id,product,rating,body,photo_path) values($1,'olive',5,'QA review',$2)",[shopper,outsider+'/'+photo]),/review_photo_owner_path/)
    const review=(await db.query("insert into public.product_reviews(user_id,product,rating,body,photo_path,author_name) values($1,'olive',5,'QA review',$2,'Salma') returning id,approved,author_name",[shopper,shopper+'/'+photo])).rows[0]
    assert.equal(review.approved,false)
    assert.equal(review.author_name,'Salma')
    assert.equal((await db.query('update public.product_reviews set approved=true where id=$1 returning id',[review.id])).rows.length,0)
    // Customers cannot rewrite their review after submission; staff can.
    assert.equal((await db.query("update public.product_reviews set body='Edited by customer' where id=$1 returning id",[review.id])).rows.length,0)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    assert.equal((await db.query('update public.product_reviews set approved=true where id=$1 returning approved',[review.id])).rows[0].approved,true)
    const edited=(await db.query("update public.product_reviews set rating=4,body='QA review, edited',author_name='Salma R.' where id=$1 returning rating,body,author_name",[review.id])).rows[0]
    assert.deepEqual(edited,{rating:4,body:'QA review, edited',author_name:'Salma R.'})
    const category=(await db.query("update public.categories set image='/assets/real-studio/beige-sides.jpg' where slug='sabots' returning image")).rows[0]
    assert.equal(category.image,'/assets/real-studio/beige-sides.jpg')
    assert.equal((await db.query("update public.categories set image=null where slug='sabots' returning image")).rows[0].image,null)
    await db.exec('reset role')
    assert.equal((await db.query("select public from storage.buckets where id='mips-review-photos'")).rows[0].public,false)
    const launchId=randomUUID(),freshSku='MIPS-NOIR-40'
    const place=(key,qty,expected,hash='launch-qa')=>db.query('select public.checkout_mips($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',[
      key,hash,'MIPS QA launch','0700000000','أيت بوعياش','QA address in Morocco','QA only',JSON.stringify([{sku:freshSku,qty}]),expected,null
    ])
    await db.query('update public.variants set stock=2 where sku=$1',[freshSku])
    await assert.rejects(place(launchId,2,460),/price_changed/)
    await assert.rejects(place(launchId,0,220),/invalid/)
    await db.exec('set role service_role')
    assert.deepEqual((await place(launchId,2,440)).rows[0].result,{id:launchId,total:440,shipping:0})
    assert.equal((await place(launchId,2,440)).rows[0].result.id,launchId)
    await assert.rejects(place(launchId,2,440,'changed'),/idempotency_conflict/)
    await assert.rejects(place(randomUUID(),1,220),/stock_unavailable/)
    assert.equal((await db.query('select stock from public.variants where sku=$1',[freshSku])).rows[0].stock,0)
    const item=(await db.query('select quantity,product_snapshot from public.order_items where order_id=$1',[launchId])).rows[0]
    assert.equal(item.quantity,2)
    assert.equal(item.product_snapshot.size,40)
    assert.equal(item.product_snapshot.image,'/assets/noir-main.jpg')
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await db.exec('set role authenticated')
    assert.equal((await db.query("select * from public.mips_order_search('MIPS QA','new')")).rows.length,0)
    assert.equal((await db.query('select public.mips_order_metrics(7) result')).rows[0].result,null)
    await assert.rejects(db.query("select public.set_order_delivery($1,'QA','123','')",[launchId]),/forbidden/)
    await assert.rejects(place(randomUUID(),1,220),/permission denied/)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    assert.equal((await db.query("select * from public.mips_order_search('أيت','new')")).rows[0].id,launchId)
    assert.equal((await db.query("select * from public.mips_customers() where phone='0700000000'")).rows[0].orders,1)
    for(const days of [7,30,90]){
      const metrics=(await db.query('select public.mips_order_metrics($1) result',[days])).rows[0].result
      assert.equal(metrics.daily.length,days)
      assert.equal(metrics.statuses.new,1)
      assert.equal(metrics.daily.at(-1).revenue,240)
    }
    assert.equal((await db.query("select public.change_order_status($1,'delivered') result",[launchId])).rows[0].result,false)
    assert.equal((await db.query("select public.set_order_delivery($1,'QA carrier','QA123','Test') result",[launchId])).rows[0].result,true)
    for(const status of ['cancelled','cancelled']){
      assert.equal((await db.query('select public.change_order_status($1,$2) result',[launchId,status])).rows[0].result,true)
    }
    await db.exec('reset role')
    assert.equal((await db.query('select stock from public.variants where sku=$1',[freshSku])).rows[0].stock,2)

    const codId=randomUUID(),newItems=JSON.stringify([{sku:freshSku,qty:1}])
    const discounted=(key,expected)=>db.query('select public.checkout_mips_order($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result',[
      key,'ops-qa','MIPS QA operations','0700000001','Agadir','Isolated test address','QA only',newItems,expected,null,'MIPS10'
    ])
    const quote=(coupon)=>db.query('select public.mips_quote($1,$2) result',[newItems,coupon])
    await db.exec('set role service_role')
    assert.deepEqual((await quote('MIPS10')).rows[0].result,{subtotal:220,discount:22,shipping:0,total:198})
    await assert.rejects(quote('INVALID'),/coupon_invalid/)
    await assert.rejects(discounted(codId,220),/price_changed/)
    assert.equal((await discounted(codId,198)).rows[0].result.total,198)
    assert.equal((await discounted(codId,198)).rows[0].result.id,codId)
    assert.equal((await db.query('select stock from public.variants where sku=$1',[freshSku])).rows[0].stock,1)
    await db.exec('reset role')
    await db.exec("update public.shipping set fee=20,free_from=250 where code='morocco'")
    assert.equal((await quote('MIPS10')).rows[0].result.total,218)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await db.exec('set role authenticated')
    await assert.rejects(db.query("select public.record_cod_settlement($1,198,'QA')",[codId]),/forbidden/)
    await assert.rejects(db.exec("insert into public.store_expenses(description,amount_mad) values ('Denied',5)"),/row-level security/)
    assert.equal((await db.query('select * from public.store_audit')).rows.length,0)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    assert.equal((await db.query("select public.record_cod_settlement($1,198,'QA') result",[codId])).rows[0].result,false)
    await db.exec("insert into public.delivery_companies values('qa-carrier','QA Carrier',true)")
    for(const status of ['confirmed','preparing','collected','shipped','out_for_delivery','delivered']){
      assert.equal((await db.query('select public.change_order_status($1,$2) result',[codId,status])).rows[0].result,true)
    }
    assert.equal((await db.query("select public.record_cod_settlement($1,197,'QA') result",[codId])).rows[0].result,false)
    assert.equal((await db.query("select public.record_cod_settlement($1,198,'QA') result",[codId])).rows[0].result,true)
    assert.equal((await db.query("select public.record_cod_settlement($1,198,'QA retry') result",[codId])).rows[0].result,false)
    await db.exec("insert into public.store_expenses(description,amount_mad) values ('QA delivery expense',35)")
    const finance=(await db.query("select public.mips_finance(30) result")).rows[0].result
    assert.equal(finance.settled,198)
    assert.equal(finance.expenses,35)
    assert.equal(finance.profit,finance.revenue-35)
    assert.ok((await db.query("select * from public.store_audit where entity='cod_settlements' and record_key=$1",[codId])).rows.length)
    await db.exec('reset role')
    const refusedId=randomUUID()
    await discounted(refusedId,218)
    await db.exec('set role authenticated')
    for(const status of ['confirmed','preparing','collected','shipped','refused','refused']){
      assert.equal((await db.query('select public.change_order_status($1,$2) result',[refusedId,status])).rows[0].result,true)
    }
    await db.exec('reset role')
    assert.equal((await db.query('select stock from public.variants where sku=$1',[freshSku])).rows[0].stock,1)

    // Owner-only order deletion keeps a backup, restores reserved stock once and clears COD settlements.
    const sold=(await db.query('select coalesce(sum(quantity),0)::int qty from public.order_items where order_id=$1 and sku=$2',[codId,freshSku])).rows[0].qty
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await db.exec('set role authenticated')
    await assert.rejects(db.query('select public.mips_delete_orders($1::uuid[],true)',[[codId]]),/forbidden/)
    await db.exec('reset role')
    await db.exec('set role anon')
    await assert.rejects(db.query('select public.mips_delete_orders($1::uuid[],true)',[[codId]]),/permission denied/)
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    await db.exec('set role authenticated')
    assert.equal((await db.query('select public.mips_delete_orders($1::uuid[],true) result',[[codId,refusedId]])).rows[0].result,2)
    assert.equal((await db.query('select id from public.orders where id = any($1::uuid[])',[[codId,refusedId]])).rows.length,0)
    assert.equal((await db.query('select * from public.deleted_orders where id = any($1::uuid[])',[[codId,refusedId]])).rows.length,2)
    assert.equal((await db.query("select public.mips_finance(30) result")).rows[0].result.settled,0)
    assert.equal((await db.query('delete from public.product_reviews where id=$1 returning id',[review.id])).rows.length,1)
    await db.exec('reset role')
    assert.equal((await db.query('select stock from public.variants where sku=$1',[freshSku])).rows[0].stock,1+sold)
    assert.equal((await db.query('select * from public.cod_settlements where order_id=$1',[codId])).rows.length,0)
    assert.equal((await db.query('select restocked from public.deleted_orders where id=$1',[refusedId])).rows[0].restocked,false)

  }finally{await db.close()}
})

test('Marketing tracking settings are owner-only and the access token is service-role only',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    for(const file of (await readdir(dir)).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
    const owner=randomUUID(),catalog=randomUUID()
    await db.query('insert into auth.users values ($1),($2)',[owner,catalog])
    await db.query("insert into public.staff values ($1,'owner'),($2,'catalog')",[owner,catalog])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    await db.exec('set role authenticated')
    const saved=await db.query("insert into public.marketing_tracking(id,meta_pixel_id,meta_enabled) values(true,'123456789012345',true) on conflict(id) do update set meta_pixel_id=excluded.meta_pixel_id,meta_enabled=excluded.meta_enabled returning meta_pixel_id")
    assert.equal(saved.rows[0].meta_pixel_id,'123456789012345')
    await assert.rejects(db.query("update public.marketing_tracking set meta_pixel_id='not-a-pixel'"),/check constraint/)
    await assert.rejects(db.query('select * from public.marketing_secrets'),/permission denied/)
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[catalog])
    await db.exec('set role authenticated')
    assert.equal((await db.query('select * from public.marketing_tracking')).rows.length,0)
    assert.equal((await db.query("update public.marketing_tracking set meta_enabled=false returning id")).rows.length,0)
    await db.exec('reset role; set role anon')
    await assert.rejects(db.query('select * from public.marketing_tracking'),/permission denied/)
    await db.exec('reset role; set role service_role')
    await db.query("insert into public.marketing_secrets values ('meta_capi_token','v1.aaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbb','abcd')")
    assert.equal((await db.query('select meta_enabled from public.marketing_tracking')).rows[0].meta_enabled,true)
  }finally{
    await db.close()
  }
})

test('Order tracking codes, status history and private phone lookup',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    const files=(await readdir(dir)).sort()
    const before=files.filter(file=>file<'20261211000000')
    for(const file of before)await db.exec(await readFile(new URL(file,dir),'utf8'))
    // An order created before the feature receives a code during the migration.
    const legacy=randomUUID()
    await db.query("insert into public.orders(id,request_hash,created_at,customer,phone,city,address,notes,subtotal,shipping,discount,total,status) values($1,'h','2026-12-01T10:00:00Z','Sara Alaoui','0612345678','Agadir','Rue 1','',440,0,0,440,'delivered')",[legacy])
    for(const file of files.filter(file=>file>='20261211000000'))await db.exec(await readFile(new URL(file,dir),'utf8'))
    const old=await db.query('select tracking_code,status from public.orders where id=$1',[legacy])
    assert.match(old.rows[0].tracking_code,/^MIPS-2026-\d{6}$/)
    assert.equal(old.rows[0].status,'delivered')

    const fresh=randomUUID(),other=randomUUID()
    await db.query("insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total) values($1,'h2','Sara','0612345678','Agadir','Rue 1','',220,0,0,220),($2,'h3','Omar','0700000000','Fès','Rue 2','',220,0,0,220)",[fresh,other])
    const codes=(await db.query('select tracking_code from public.orders order by created_at')).rows.map(row=>row.tracking_code)
    assert.equal(new Set(codes).size,3)
    const code=(await db.query('select tracking_code from public.orders where id=$1',[fresh])).rows[0].tracking_code
    await assert.rejects(db.query("update public.orders set tracking_code='MIPS-2026-999999' where id=$1",[fresh]),/tracking_code_immutable/)
    await assert.rejects(db.query("insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total,tracking_code) values($1,'h4','X','0600000000','A','Rue 3','',1,0,0,1,$2)",[randomUUID(),code]),/duplicate key/)

    const staffId=randomUUID()
    await db.query('insert into auth.users values ($1)',[staffId])
    await db.query("insert into public.staff values ($1,'fulfillment')",[staffId])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[staffId])
    await db.exec('set role authenticated')
    assert.equal((await db.query("select public.change_order_status($1,'confirmed') as ok",[fresh])).rows[0].ok,true)
    assert.equal((await db.query("select public.set_order_delivery($1,'Amana','CB1','','https://amana.ma/t/CB1') as ok",[fresh])).rows[0].ok,true)
    await assert.rejects(db.query("select public.set_order_delivery($1,'Amana','CB1','','javascript:alert(1)')",[fresh]),/invalid_details/)
    assert.equal((await db.query("select count(*)::int as n from public.mips_order_search($1,'')",[code])).rows[0].n,1)
    assert.equal((await db.query("select count(*)::int as n from public.mips_order_search('+212 612 345 678','')")).rows[0].n,2)
    const history=(await db.query('select status,previous_status,actor from public.order_status_events where order_id=$1 order by id',[fresh])).rows
    assert.deepEqual(history.map(row=>row.status),['new','confirmed'])
    assert.equal(history[1].actor,staffId)
    await assert.rejects(db.query("select public.mips_track_orders('0612345678',$1)",[code]),/permission denied/)
    await db.exec('reset role; set role anon')
    await assert.rejects(db.query('select * from public.order_status_events'),/permission denied/)
    await db.exec('reset role; set role service_role')
    const found=(await db.query("select public.mips_track_orders('+212612345678',$1) as r",[code.toLowerCase()])).rows[0].r
    assert.equal(found.length,2,'all orders of that phone, newest first')
    assert.equal(found[0].tracking_code,code)
    assert.equal(found[0].matched,true)
    assert.equal(found[0].carrier_tracking_url,'https://amana.ma/t/CB1')
    assert.equal(found[0].phone,undefined,'no phone in the response')
    assert.equal(found[0].address,undefined,'no address in the response')
    assert.deepEqual(found[0].events.map(event=>event.status),['new','confirmed'])
    const omarCode=(await db.query('select tracking_code from public.orders where id=$1',[other])).rows[0].tracking_code
    assert.deepEqual((await db.query("select public.mips_track_orders('0612345678',$1) as r",[omarCode])).rows[0].r,[],'another customer code does not unlock this phone')
    assert.deepEqual((await db.query("select public.mips_track_orders('0612345678','') as r")).rows[0].r,[],'phone alone shows nothing')
  }finally{
    await db.close()
  }
})

test('Pack offers: server pricing, coupon rule, checkout v2 and offers admin access',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    for(const file of (await readdir(dir)).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
    await db.exec("update public.variants set price=220,stock=10,active=true")
    const quote=async(items,coupon='')=>(await db.query('select public.mips_quote_v2($1::jsonb,$2) as q',[JSON.stringify(items),coupon])).rows[0].q
    assert.equal((await quote([{sku:'MIPS-NOIR-40',qty:1}])).total,220)
    assert.equal((await quote([{sku:'MIPS-NOIR-40',qty:1},{sku:'MIPS-BEIGE-42',qty:1}])).total,399)
    assert.equal((await quote([{sku:'MIPS-NOIR-40',qty:1},{sku:'MIPS-BEIGE-42',qty:1},{sku:'MIPS-OLIVE-44',qty:1}])).total,499)
    assert.equal((await quote([{sku:'MIPS-MARRON-43',qty:6}])).total,998)
    await assert.rejects(quote([{sku:'MIPS-NOIR-40',qty:2}],'MIPS10'),/coupon_not_combinable/)
    assert.equal((await quote([{sku:'MIPS-NOIR-40',qty:1}],'MIPS10')).total,198)
    // The live checkout function is unchanged until the new storefront is published.
    assert.equal((await db.query("select public.mips_quote('[{\"sku\":\"MIPS-NOIR-40\",\"qty\":2}]','') as q")).rows[0].q.total,440)

    const id=randomUUID(),items=JSON.stringify([{sku:'MIPS-NOIR-40',qty:1},{sku:'MIPS-BEIGE-42',qty:2}])
    const placed=(await db.query("select public.checkout_mips_order_v2($1,'h','Sara Alaoui','0611112222','Agadir','Rue test 12','',$2::jsonb,499,null,'') as r",[id,items])).rows[0].r
    assert.equal(placed.total,499)
    assert.match(placed.tracking_code,/^MIPS-\d{4}-\d{6}$/)
    const again=(await db.query("select public.checkout_mips_order_v2($1,'h','Sara Alaoui','0611112222','Agadir','Rue test 12','',$2::jsonb,499,null,'') as r",[id,items])).rows[0].r
    assert.equal(again.total,499)
    assert.deepEqual((await db.query("select sku,stock from public.variants where sku in ('MIPS-NOIR-40','MIPS-BEIGE-42') order by sku")).rows,[{sku:'MIPS-BEIGE-42',stock:8},{sku:'MIPS-NOIR-40',stock:9}])
    const row=(await db.query('select subtotal,discount,total,offer_code from public.orders where id=$1',[id])).rows[0]
    assert.deepEqual(row,{subtotal:660,discount:161,total:499,offer_code:'packs-2026'})
    await assert.rejects(db.query("select public.checkout_mips_order_v2($1,'h2','Omar','0700001111','Fès','Rue 2 test','','[{\"sku\":\"MIPS-NOIR-40\",\"qty\":2}]'::jsonb,440,null,'')",[randomUUID()]),/price_changed/)

    await assert.rejects(db.query(`update public.offers set tiers='[{"qty":1,"total":5}]'`),/invalid_tiers/)
    const owner=randomUUID(),fulfil=randomUUID()
    await db.query('insert into auth.users values ($1),($2)',[owner,fulfil])
    await db.query("insert into public.staff values ($1,'owner'),($2,'fulfillment')",[owner,fulfil])
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[fulfil])
    await db.exec('set role authenticated')
    assert.equal((await db.query('select * from public.offers')).rows.length,0,'fulfillment staff cannot see offers')
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    await db.exec('set role authenticated')
    assert.equal((await db.query("update public.offers set active=false where code='packs-2026' returning code")).rows.length,1)
    await db.exec('reset role; set role anon')
    await assert.rejects(db.query('select * from public.offers'),/permission denied/)
  }finally{await db.close()}
})

test('Customer account: addresses with one default, 7-day return requests and store replies to reviews',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;
    grant usage on schema auth to authenticated;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    for(const file of (await readdir(dir)).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
    const [sara,omar,owner]=[randomUUID(),randomUUID(),randomUUID()]
    await db.query('insert into auth.users values ($1),($2),($3)',[sara,omar,owner])
    await db.query("insert into public.staff values ($1,'owner')",[owner])
    const fresh=randomUUID(),old=randomUUID(),pending=randomUUID()
    const order=(id,status,days)=>db.query(`insert into public.orders(id,request_hash,customer,phone,city,address,notes,subtotal,shipping,discount,total,status,customer_id,status_updated_at)
      values ($1::uuid,$5::text,'Sara','0611112222','Agadir','Rue 1','',220,0,0,220,$2,$3::uuid,now()-make_interval(days=>$4::int))`,[id,status,sara,days,'hash-'+id])
    await order(fresh,'delivered',2);await order(old,'delivered',9);await order(pending,'shipped',1)
    await db.query("insert into public.product_reviews(user_id,product,rating,body,approved) values ($1,'noir',5,'Très confortable',true)",[sara])

    const as=async user=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);await db.exec('set role authenticated')}
    await as(sara)
    const a1=(await db.query("insert into public.customer_addresses(user_id,city,address,label,phone) values ($1,'Agadir','Rue 1 Talborjt','Maison','0611112222') returning id",[sara])).rows[0].id
    const a2=(await db.query("insert into public.customer_addresses(user_id,city,address,label) values ($1,'Rabat','Avenue 2','Travail') returning id",[sara])).rows[0].id
    assert.equal((await db.query('select public.set_default_address($1) as ok',[a1])).rows[0].ok,true)
    assert.equal((await db.query('select public.set_default_address($1) as ok',[a2])).rows[0].ok,true)
    assert.deepEqual((await db.query('select id from public.customer_addresses where is_default')).rows,[{id:a2}],'only one default address')

    await db.query("insert into public.return_requests(order_id,user_id,kind,reason,exchange_size) values ($1,$2,'exchange','size','42')",[fresh,sara])
    await assert.rejects(db.query("insert into public.return_requests(order_id,user_id,kind,reason) values ($1,$2,'return','other')",[fresh,sara]),/duplicate key/,'one open request per order')
    await assert.rejects(db.query("insert into public.return_requests(order_id,user_id,kind,reason) values ($1,$2,'return','size')",[old,sara]),/row-level security/,'more than 7 days after delivery')
    await assert.rejects(db.query("insert into public.return_requests(order_id,user_id,kind,reason) values ($1,$2,'return','size')",[pending,sara]),/row-level security/,'not delivered yet')
    await assert.rejects(db.query("insert into public.return_requests(order_id,user_id,kind,reason,status) values ($1,$2,'return','size','approved')",[fresh,sara]),/row-level security|duplicate key/)
    assert.equal((await db.query("update public.return_requests set status='approved' returning id")).rows.length,0,'customers cannot approve their own request')
    assert.equal((await db.query("update public.product_reviews set reply='Merci' returning id")).rows.length,0,'customers cannot reply as the store')

    await as(omar)
    assert.equal((await db.query('select * from public.return_requests')).rows.length,0)
    assert.equal((await db.query('select * from public.customer_addresses')).rows.length,0)
    assert.equal((await db.query('select public.set_default_address($1) as ok',[a1])).rows[0].ok,false)
    await assert.rejects(db.query("insert into public.return_requests(order_id,user_id,kind,reason) values ($1,$2,'return','size')",[fresh,omar]),/row-level security/)

    await as(owner)
    assert.equal((await db.query("update public.return_requests set status='approved',staff_note='Échange 42 confirmé' returning status")).rows[0].status,'approved')
    assert.equal((await db.query("update public.product_reviews set reply='Merci Sara !',replied_at=now() returning reply")).rows[0].reply,'Merci Sara !')
    await db.exec('reset role')
    assert.ok((await db.query("select count(*)::int as n from public.store_audit where entity='return_requests'")).rows[0].n>=1,'return changes are audited')
    await db.query("insert into public.settings(key,value) values ('whatsapp_templates','{}'::jsonb)")
  }finally{await db.close()}
})

test('Blog articles: staff only, one address per article, audited',async()=>{
  const db=new PGlite()
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid,bucket_id text); alter table storage.objects enable row level security;`)
    const dir=new URL('../supabase/migrations/',import.meta.url)
    for(const file of (await readdir(dir)).sort())await db.exec(await readFile(new URL(file,dir),'utf8'))
    // Applying the file a second time changes nothing.
    await db.exec(await readFile(new URL('20261227120000_blog_posts.sql',dir),'utf8'))
    const [owner,catalog,fulfillment,shopper]=Array.from({length:4},()=>randomUUID())
    await db.query('insert into auth.users values ($1),($2),($3),($4)',[owner,catalog,fulfillment,shopper])
    await db.query("insert into public.staff values ($1,'owner'),($2,'catalog'),($3,'fulfillment')",[owner,catalog,fulfillment])
    const as=async user=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);await db.exec('set role authenticated')}
    const text=fr=>JSON.stringify({fr,ar:'',en:''})
    const add=(slug,title='Titre')=>db.query('insert into public.blog_posts(slug,title,body,active) values ($1,$2,$3,true)',[slug,text(title),text('Texte')])
    await as(owner);await add('premier-article')
    await assert.rejects(add('premier-article'),/duplicate key/)
    await assert.rejects(add('Mauvaise adresse'),/check constraint/)
    await assert.rejects(add('sans-titre',''),/check constraint/)
    await as(catalog)
    assert.equal((await db.query("update public.blog_posts set active=false where slug='premier-article' returning slug")).rows.length,1)
    for(const user of [fulfillment,shopper]){
      await as(user)
      assert.equal((await db.query('select * from public.blog_posts')).rows.length,0)
      await assert.rejects(add('intrus'),/row-level security/)
    }
    await db.exec('reset role; set role anon')
    await assert.rejects(db.query('select * from public.blog_posts'),/permission denied/)
    await db.exec('reset role; set role service_role')
    assert.equal((await db.query('select * from public.blog_posts')).rows.length,1)
    await assert.rejects(db.query('delete from public.blog_posts'),/permission denied/)
    await db.exec('reset role')
    assert.equal((await db.query("select count(*)::int as n from public.store_audit where entity='blog_posts'")).rows[0].n,2)
  }finally{await db.close()}
})
