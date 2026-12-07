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
    for(const status of ['confirmed','shipped','delivered']){
      assert.equal((await db.query('select public.change_order_status($1,$2) result',[delivered,status])).rows[0].result,true)
    }
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[outsider])
    await assert.rejects(db.query("insert into public.product_reviews(user_id,product,rating,body) values($1,'olive',5,'QA review')",[outsider]),/row-level security/)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[shopper])
    const photo=randomUUID()+'.png'
    await assert.rejects(db.query("insert into public.product_reviews(user_id,product,rating,body,photo_path) values($1,'olive',5,'QA review',$2)",[shopper,outsider+'/'+photo]),/review_photo_owner_path/)
    const review=(await db.query("insert into public.product_reviews(user_id,product,rating,body,photo_path) values($1,'olive',5,'QA review',$2) returning id,approved",[shopper,shopper+'/'+photo])).rows[0]
    assert.equal(review.approved,false)
    assert.equal((await db.query('update public.product_reviews set approved=true where id=$1 returning id',[review.id])).rows.length,0)
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner])
    assert.equal((await db.query('update public.product_reviews set approved=true where id=$1 returning approved',[review.id])).rows[0].approved,true)
    await db.exec('reset role')
    assert.equal((await db.query("select public from storage.buckets where id='mips-review-photos'")).rows[0].public,false)
  }finally{await db.close()}
})
