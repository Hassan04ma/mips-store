import {expect,test} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {randomInt,randomUUID} from 'node:crypto'

const connected=process.env.MIPS_TEST_DB==='1'
const hero='/assets/editorial/hero-duo-architectural.webp'

function testDatabase(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL
  if(url!=='http://127.0.0.1:54321')throw new Error('Studio checkout requires the isolated local test database')
  return createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY??'',{auth:{persistSession:false}})
}

test('AI Studio art, language direction, responsive layout and carousel',async({page,request},info)=>{
  await page.clock.install()
  await page.goto('/en')
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  await expect(page.getByRole('heading',{level:1})).toContainText('Architectural Suede & Cork Icons')
  await expect(page.locator(`img[src="${hero}"]:visible`).first()).toBeVisible()
  const initial=await page.getByRole('heading',{level:1}).textContent()
  await page.clock.runFor(10000)
  await expect(page.getByRole('heading',{level:1})).not.toHaveText(initial??'')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect((await request.get(hero)).ok()).toBe(true)
  await page.goto('/ar')
  await expect(page.locator('html')).toHaveAttribute('dir','rtl')
  await expect(page.getByRole('heading',{level:1})).toContainText('راحة الجلد والفلين')
  await page.goto('/fr')
  await expect(page.locator('html')).toHaveAttribute('dir','ltr')
  await expect(page.locator('html')).toHaveAttribute('lang','fr')
  await page.screenshot({path:`screenshots/studio-${info.project.name}.png`})
})

test('Studio COD verifies live price, signed receipt and private tracking',async({page,request},info)=>{
  test.skip(!connected||info.project.name!=='mobile','Uses synthetic inventory in isolated local Postgres')
  const db=testDatabase()
  const sku='MIPS-BEIGE-42'
  const old=await db.from('variants').select('price,stock').eq('sku',sku).single()
  expect(old.error).toBeNull()
  const phone='070'+randomInt(1000000,10000000)
  let staffId=''
  try{
    expect((await db.from('variants').update({price:231,stock:3}).eq('sku',sku)).error).toBeNull()
    await page.goto('/en/product/beige')
    await page.getByRole('radio',{name:'42',exact:true}).click()
    await page.getByRole('button',{name:'Increase quantity',exact:true}).click()
    await page.getByRole('button',{name:/order now/i}).filter({visible:true}).last().click()
    await expect(page).toHaveURL(/\/en\/checkout\?direct=1$/)
    // Two pairs: the pack price (399) is computed by the server and shown as a discount line.
    await expect(page.getByTestId('checkout-total')).toContainText('399')
    await expect(page.getByTestId('checkout-offer-discount')).toContainText('63')
    // The optional promo code field is back (store v4); left empty, the quoted pack price is charged.
    await expect(page.getByLabel('Promo Code')).toHaveValue('')
    await page.getByLabel(/full name/i).fill('MIPS Studio QA')
    await page.getByLabel(/phone number/i).fill(phone)
    await page.getByLabel('City',{exact:false}).first().selectOption('other')
    await page.getByLabel('Other locality').fill('Aït Baha')
    await page.getByLabel(/delivery address/i).fill('Synthetic address for QA only')
    const response=page.waitForResponse(res=>res.url().endsWith('/api/commerce')&&res.request().postDataJSON()?.action==='order')
    await page.getByRole('button',{name:/Confirm Order/i}).click()
    const result=await response
    expect(result.status()).toBe(201)
    await expect(page).toHaveURL(/\/en\/thank-you$/)
    const stored=await db.from('orders').select('id,tracking_code,total,shipping,discount,coupon_code,city,order_items(sku,quantity)').eq('phone',phone).single()
    expect(stored.error).toBeNull()
    expect(stored.data).toMatchObject({total:399,shipping:0,discount:63,coupon_code:null,city:'Aït Baha',order_items:[{sku,quantity:2}]})
    const orderId=stored.data!.id
    const code=stored.data!.tracking_code as string
    expect(code).toMatch(/^MIPS-\d{4}-\d{6}$/)
    await expect(page.getByText(orderId)).toBeVisible()
    await expect(page.getByTestId('receipt-tracking-code')).toContainText(code)
    await expect(page.getByTestId('receipt-totals')).toContainText('399')
    await expect(page.getByRole('link',{name:'Track my orders',exact:true})).toHaveAttribute('href','/en/tracking?code='+code)
    const contact=decodeURIComponent((await page.getByTestId('receipt-whatsapp').getAttribute('href'))!.split('?text=')[1])
    expect(contact).toContain(code)
    expect(contact).toContain('#'+orderId.replace(/-/g,'').slice(0,8).toUpperCase())
    // The confirmation message lists the order (product, size, quantity, total, city) with official product and tracking links.
    for(const part of ['I confirm my order','Aït Baha','Qty 2','399 MAD','/en/product/','/en/tracking?code='+code])expect(contact).toContain(part)
    await expect(page.getByTestId('receipt-whatsapp')).toHaveAttribute('target','_blank')
    await expect(page.getByRole('link',{name:'Back to the shop'})).toHaveAttribute('href','/en')
    // Refreshing the Thank You page keeps the receipt and must not record a second Purchase.
    await page.reload()
    await expect(page.getByTestId('receipt-tracking-code')).toContainText(code)
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mips_tracked_orders')??'[]'))).toEqual([orderId])
    expect((await db.from('variants').select('stock').eq('sku',sku).single()).data?.stock).toBe(1)
    // Tracking requires the checkout phone number as well as the reference.
    const anonymous=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',id:orderId}})
    expect(anonymous.ok()).toBe(false)
    const tracking=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',id:orderId,phone}})
    expect(tracking.ok()).toBe(true)
    expect(await tracking.json()).toMatchObject({status:'new'})
    // Tracking code + phone in any Moroccan format, and never with a wrong phone.
    const international='+212'+phone.slice(1)
    const byCode=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',code,phone:international}})
    expect(byCode.ok()).toBe(true)
    const body=await byCode.json()
    expect(body.orders[0]).toMatchObject({tracking_code:code,status:'new',matched:true,total:399})
    expect(body.orders[0].phone).toBeUndefined()
    const wrong=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',code,phone:'0699999999'}})
    expect(wrong.status()).toBe(404)
    const phoneOnly=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',phone}})
    expect(phoneOnly.status()).toBe(400)
    // Staff updates (through the same RPCs as the admin) are visible to the customer with their date.
    const staffEmail='mips-fulfil-'+randomUUID()+'@example.com',staffPassword=randomUUID()+'-Aa1'
    const staffUser=await db.auth.admin.createUser({email:staffEmail,password:staffPassword,email_confirm:true,role:'authenticated'})
    expect(staffUser.error).toBeNull()
    staffId=staffUser.data.user!.id
    expect((await db.from('staff').insert({id:staffId,role:'fulfillment'})).error).toBeNull()
    const staffClient=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}})
    expect((await staffClient.auth.signInWithPassword({email:staffEmail,password:staffPassword})).error).toBeNull()
    expect((await staffClient.rpc('change_order_status',{p_id:orderId,p_status:'confirmed'})).data).toBe(true)
    expect((await staffClient.rpc('set_order_delivery',{p_id:orderId,p_carrier:'Amana',p_tracking:'CB123',p_note:'',p_url:'https://example.com/track/CB123'})).data).toBe(true)
    const history=await staffClient.from('order_status_events').select('status,actor').eq('order_id',orderId).order('id')
    expect(history.data?.map(row=>row.status)).toEqual(['new','confirmed'])
    expect(history.data?.[1].actor).toBe(staffId)
    expect((await staffClient.rpc('mips_order_search',{p_query:code,p_status:''}).select('id')).data).toEqual([{id:orderId}])
    await page.goto('/en/tracking?code='+code)
    await expect(page.getByLabel('Tracking number or reference')).toHaveValue(code)
    await page.getByLabel('Phone number').fill(phone)
    await page.getByRole('button',{name:'Track my order'}).click()
    const card=page.getByTestId('tracked-order')
    await expect(card).toContainText(code)
    await expect(card).toContainText('Order confirmed')
    await expect(card).toContainText('Amana')
    await expect(card).toContainText('CB123')
    await expect(card.getByRole('link',{name:/Track with carrier/})).toHaveAttribute('href','https://example.com/track/CB123')
    await page.getByRole('tab',{name:'Phone number only'}).click()
    await expect(page.getByRole('note')).toContainText('WhatsApp')
    await expect(page.getByTestId('whatsapp-orders-request')).toHaveAttribute('href',/^https:\/\/wa\.me\/212\d{9}\?text=/)
    // Opening the tracking page never fires Purchase again.
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mips_tracked_orders')??'[]'))).toEqual([orderId])
    expect((await request.get('/api/admin/orders/export')).status()).toBe(403)
  }finally{
    if(old.data)await db.from('variants').update(old.data).eq('sku',sku)
    if(staffId){await db.from('staff').delete().eq('id',staffId);await db.auth.admin.deleteUser(staffId)}
  }
})


test('all five colors and sizes support choosing and adding an item',async({page},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses synthetic inventory in isolated local Postgres')
  const db=testDatabase()
  const products=['noir','marron','gris','beige','olive']
  const baseline=await db.from('variants').select('sku,stock').in('product',products)
  expect(baseline.error).toBeNull()
  test.setTimeout(60000)
  try{
    expect((await db.from('variants').update({stock:7}).in('product',products)).error).toBeNull()
    for(const color of products){
      await page.goto('/en/product/'+color)
      for(const size of [40,41,42,43,44]){
        const option=page.getByRole('radio',{name:String(size),exact:true})
        await expect(option).toBeEnabled()
        await option.click()
        await expect(option).toHaveAttribute('aria-checked','true')
      }
    }
    await page.getByRole('button',{name:'Add to Cart',exact:true}).click()
    await page.getByRole('button',{name:/Cart \(1\)/i}).click()
    await expect(page.getByRole('button',{name:'Proceed to Checkout'})).toBeVisible()
    await page.getByRole('button',{name:'Proceed to Checkout'}).click()
    await expect(page.getByTestId('checkout-total')).toContainText('220')
  }finally{
    for(const row of baseline.data??[])await db.from('variants').update({stock:row.stock}).eq('sku',row.sku)
  }
})

test('owner manages a carrier, expenses and audit from the dashboard',async({page},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses a synthetic owner in isolated local Postgres')
  const db=testDatabase()
  const password=randomUUID()+'-QA1'
  const email='mips-ops-'+randomUUID()+'@example.com'
  const created=await db.auth.admin.createUser({email,password,email_confirm:true,role:'authenticated'})
  expect(created.error).toBeNull()
  expect((await db.from('staff').insert({id:created.data.user!.id,role:'owner'})).error).toBeNull()
  await page.goto('/en/admin')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Delivery companies',exact:true}).click()
  const carrier=page.locator('form').filter({has:page.getByRole('heading',{name:'New delivery company'})})
  const code='qa-'+randomInt(1000000,10000000)
  await carrier.getByLabel('Code').fill(code)
  await carrier.getByLabel('Name').fill('QA delivery company '+code)
  await carrier.getByRole('button',{name:'Save'}).click()
  await expect(page.getByRole('heading',{name:'QA delivery company '+code})).toBeVisible()
  await page.getByRole('link',{name:'Finance and COD',exact:true}).click()
  await expect(page.getByTestId('finance-v2')).toBeVisible()
  await expect(page.getByText('COD to collect (all dates)')).toBeVisible()
  await expect(page.getByTestId('finance-net')).toContainText('Net profit')
  const expense=page.locator('form').filter({has:page.getByLabel('Category')})
  await expense.getByLabel('Category').selectOption('ads')
  await expense.getByLabel('Description').fill('QA expense '+code)
  await expense.getByLabel('Amount (MAD)').fill('31')
  await expense.getByRole('button',{name:'Save'}).click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  await expect.poll(async()=>(await db.from('store_expenses').select('category,amount_mad').eq('description','QA expense '+code)).data).toEqual([{category:'ads',amount_mad:31}])
  await expect(page.getByTestId('finance-v2')).toContainText('Ads (Meta, TikTok…)')
  // Purchase costs are owner-only and feed the net profit.
  const costs=page.getByTestId('finance-costs')
  const field=costs.locator('input[name="cost:MIPS-NOIR-40"]')
  await field.fill('95')
  await costs.getByRole('button',{name:'Save'}).click()
  await expect.poll(async()=>(await db.from('product_costs').select('unit_cost_mad').eq('sku','MIPS-NOIR-40').maybeSingle()).data).toEqual({unit_cost_mad:95})
  await expect(page.locator('input[name="cost:MIPS-NOIR-40"]')).toHaveValue('95')
  await db.from('product_costs').delete().eq('sku','MIPS-NOIR-40')
  await db.from('store_expenses').delete().eq('description','QA expense '+code)
  await page.getByRole('link',{name:'Audit log',exact:true}).click()
  await expect(page.getByText('delivery_companies',{exact:false}).filter({hasText:code})).toBeVisible()
})

test('owner saves catalog and homepage, deletes test orders with restock and moderates reviews',async({page},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses a synthetic owner in isolated local Postgres')
  test.setTimeout(90000)
  const db=testDatabase()
  const code='qa'+randomInt(1000000,10000000)
  const owner=await db.auth.admin.createUser({email:'mips-owner-'+code+'@example.com',password:code+'-Owner1',email_confirm:true,role:'authenticated'})
  expect(owner.error).toBeNull()
  expect((await db.from('staff').insert({id:owner.data.user!.id,role:'owner'})).error).toBeNull()
  await page.goto('/en/admin')
  await page.getByLabel('E-mail').fill('mips-owner-'+code+'@example.com')
  await page.getByLabel('Password').fill(code+'-Owner1')
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible()

  // Stock edit is saved through the sticky bar, persists after reload and reaches the database.
  await page.goto('/en/admin?tab=variants')
  const variant=page.locator('details').filter({has:page.locator('summary',{hasText:'MIPS-BEIGE-40 ·'})})
  await variant.locator('summary').click()
  await variant.getByLabel('Stock',{exact:true}).fill('17')
  await expect(variant.locator('.admin-save-bar button')).toBeVisible()
  await variant.locator('.admin-save-bar button').click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  expect((await db.from('variants').select('stock').eq('sku','MIPS-BEIGE-40').single()).data?.stock).toBe(17)
  await page.reload()
  await page.locator('details').filter({has:page.locator('summary',{hasText:'MIPS-BEIGE-40 ·'})}).locator('summary').click()
  await expect(page.locator('details[open]').getByLabel('Stock',{exact:true})).toHaveValue('17')

  // The AI Studio homepage defaults (video filename with dots) now validate and save.
  await page.goto('/en/admin?tab=studio_home')
  await page.locator('.admin-save-bar button').click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  expect((await db.from('settings').select('key').eq('key','studio_home')).data?.length).toBe(1)

  // Two QA orders reserve stock; bulk deletion restores it exactly once and keeps backups.
  const sku='MIPS-NOIR-41'
  expect((await db.from('variants').update({stock:3}).eq('sku',sku)).error).toBeNull()
  const ids=[randomUUID(),randomUUID()]
  for(const id of ids){
    expect((await db.from('orders').insert({id,request_hash:'qa-'+id,customer:'MIPS QA delete '+code,phone:'0700000000',city:'Oujda',address:'QA only',notes:'QA ONLY',subtotal:220,shipping:0,discount:0,total:220})).error).toBeNull()
    expect((await db.from('order_items').insert({order_id:id,sku,quantity:1,price:220})).error).toBeNull()
  }
  await page.goto('/en/admin?tab=orders&q='+encodeURIComponent('MIPS QA delete '+code))
  await expect(page.locator('.admin-order-card')).toHaveCount(2)
  await page.getByLabel('Select all on this page').check()
  await expect(page.locator('.admin-bulk-bar')).toContainText('2 selected')
  await page.getByRole('button',{name:'Delete selected'}).click()
  await page.locator('.admin-bulk-bar').getByRole('button',{name:'Confirm deletion'}).click()
  await expect(page.getByText('2 item(s) deleted.')).toBeVisible()
  expect((await db.from('orders').select('id').in('id',ids)).data).toEqual([])
  expect((await db.from('variants').select('stock').eq('sku',sku).single()).data?.stock).toBe(5)
  expect((await db.from('deleted_orders').select('id,restocked').in('id',ids)).data?.every(row=>row.restocked)).toBe(true)

  // Reviews: a delivered customer posts one, the owner approves it, then deletes it.
  const customer=await db.auth.admin.createUser({email:'mips-customer-'+code+'@example.com',password:code+'-Buyer1',email_confirm:true,role:'authenticated'})
  expect(customer.error).toBeNull()
  const delivered=randomUUID()
  expect((await db.from('orders').insert({id:delivered,request_hash:'qa-'+delivered,customer:'MIPS QA review '+code,phone:'0700000001',city:'Oujda',address:'QA only',notes:'QA ONLY',subtotal:220,shipping:0,discount:0,total:220,status:'delivered'})).error).toBeNull()
  expect((await db.from('order_items').insert({order_id:delivered,sku:'MIPS-OLIVE-42',quantity:1,price:220})).error).toBeNull()
  expect((await db.from('orders').update({customer_id:customer.data.user!.id}).eq('id',delivered)).error).toBeNull()
  const shopper=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}})
  expect((await shopper.auth.signInWithPassword({email:'mips-customer-'+code+'@example.com',password:code+'-Buyer1'})).error).toBeNull()
  const posted=await shopper.from('product_reviews').insert({user_id:customer.data.user!.id,product:'olive',rating:5,body:'QA review '+code}).select('id').single()
  expect(posted.error).toBeNull()
  await page.goto('/en/admin?tab=reviews')
  const card=page.locator('.admin-review-card').filter({hasText:'QA review '+code})
  await card.getByRole('button',{name:'Approve'}).click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  expect((await db.from('product_reviews').select('approved').eq('id',posted.data!.id).single()).data?.approved).toBe(true)
  await page.locator('.admin-review-card').filter({hasText:'QA review '+code}).getByRole('button',{name:'Delete',exact:true}).click()
  await page.locator('.admin-review-card').filter({hasText:'QA review '+code}).getByRole('button',{name:'Confirm deletion'}).click()
  await expect(page.getByText('1 item(s) deleted.')).toBeVisible()
  expect((await db.from('product_reviews').select('id').eq('id',posted.data!.id)).data).toEqual([])
})

async function signInOwner(page:import('@playwright/test').Page,db:ReturnType<typeof testDatabase>,code:string){
  const owner=await db.auth.admin.createUser({email:'mips-owner-'+code+'@example.com',password:code+'-Owner1',email_confirm:true,role:'authenticated'})
  expect(owner.error).toBeNull()
  expect((await db.from('staff').insert({id:owner.data.user!.id,role:'owner'})).error).toBeNull()
  await page.goto('/en/admin')
  await page.getByLabel('E-mail').fill('mips-owner-'+code+'@example.com')
  await page.getByLabel('Password').fill(code+'-Owner1')
  await page.getByRole('button',{name:'Sign in'}).click()
  await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible()
}

test('product photos come only from products.media and follow the chosen colour',async({page},info)=>{
  test.skip(!connected,'Uses synthetic catalog media in isolated local Postgres')
  const db=testDatabase()
  const saved=await db.from('products').select('slug,media').in('slug',['gris','olive'])
  expect(saved.error).toBeNull()
  const grey=['/assets/gris-cote.jpg','/assets/gris-dessus.jpg']
  const olive=['/assets/olive-dessous.jpg','/assets/olive-cote.jpg','/assets/olive-dessus.jpg']
  try{
    expect((await db.from('products').update({media:grey}).eq('slug','gris')).error).toBeNull()
    expect((await db.from('products').update({media:olive}).eq('slug','olive')).error).toBeNull()
    await page.goto('/en/product/gris')
    const main=page.getByTestId('pdp-main-image')
    await expect(main).toHaveAttribute('src',grey[0])
    const thumbs=page.getByTestId('pdp-thumbnails').locator('img')
    await expect(thumbs).toHaveCount(2)
    expect(await thumbs.evaluateAll(list=>list.map(img=>img.getAttribute('src')))).toEqual(grey)
    // Built-in design images must not come back once the product has its own media.
    await expect(page.locator('img[src*="/assets/real-studio/grey-sides.webp"]')).toHaveCount(0)
    await page.getByTestId('pdp-thumbnails').locator('button').nth(1).click()
    await expect(main).toHaveAttribute('src',grey[1])
    // Switching colour resets the gallery to the new colour's first photo and brings it into view.
    await page.getByRole('radio',{name:/olive/i}).click()
    await expect(main).toHaveAttribute('src',olive[0])
    await expect(thumbs).toHaveCount(3)
    await expect(page).toHaveURL(/\/en\/product\/olive$/)
    await expect(page.getByTestId('pdp-gallery')).toBeInViewport()
    // Deleting every photo in the admin leaves no stale picture on the storefront.
    expect((await db.from('products').update({media:[]}).eq('slug','gris')).error).toBeNull()
    await page.goto('/en/product/gris')
    await expect(page.getByTestId('pdp-thumbnails')).toHaveCount(0)
    await expect(page.locator('img[src*="gris"],img[src*="grey"]')).toHaveCount(0)
    if(info.project.name==='mobile'){
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
      await page.screenshot({path:'screenshots/pdp-mobile.png',fullPage:false})
    }
  }finally{
    for(const row of saved.data??[])await db.from('products').update({media:row.media}).eq('slug',row.slug)
  }
})

test('customer reviews: submit from the product page, approve, edit and display with stars and photo name',async({page,browser},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses synthetic customers in isolated local Postgres')
  test.setTimeout(90000)
  const db=testDatabase()
  const code='qa'+randomInt(1000000,10000000)
  const customer=await db.auth.admin.createUser({email:'mips-buyer-'+code+'@example.com',password:code+'-Buyer12',email_confirm:true,role:'authenticated'})
  expect(customer.error).toBeNull()
  const order=randomUUID()
  expect((await db.from('orders').insert({id:order,request_hash:'qa-'+order,customer:'MIPS QA review '+code,phone:'0700000002',city:'Oujda',address:'QA only',notes:'QA ONLY',subtotal:220,shipping:0,discount:0,total:220,status:'delivered',customer_id:customer.data.user!.id})).error).toBeNull()
  expect((await db.from('order_items').insert({order_id:order,sku:'MIPS-BEIGE-41',quantity:1,price:220})).error).toBeNull()
  try{
    // Anonymous visitors are told to sign in.
    await page.goto('/en/product/beige')
    await page.getByLabel('Review',{exact:true}).fill('QA anonymous '+code)
    await page.getByRole('button',{name:'Submit Review'}).click()
    await expect(page.getByRole('status').filter({hasText:'Sign in to your customer account'})).toBeVisible()
    // The delivered customer signs in, then posts a review with a name and a photo.
    await page.goto('/en/account')
    await page.getByLabel('Email').fill('mips-buyer-'+code+'@example.com')
    await page.getByLabel('Password').fill(code+'-Buyer12')
    await page.locator('form').filter({has:page.getByLabel('Password')}).getByRole('button',{name:'Sign in'}).click()
    await expect(page.getByLabel('Password')).toHaveCount(0)
    await page.goto('/en/product/beige')
    await page.getByRole('radio',{name:'4 / 5'}).click()
    await page.getByLabel('Your first name (optional)').fill('Salma')
    await page.getByLabel('Review',{exact:true}).fill('QA review '+code+' — very comfortable')
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')
    await page.locator('input[name=photo]').setInputFiles({name:'clog.png',mimeType:'image/png',buffer:png})
    await page.getByRole('button',{name:'Submit Review'}).click()
    await expect(page.getByRole('status').filter({hasText:'will be published after approval'})).toBeVisible()
    const stored=await db.from('product_reviews').select('*').eq('user_id',customer.data.user!.id).single()
    expect(stored.error).toBeNull()
    expect(stored.data).toMatchObject({product:'beige',rating:4,author_name:'Salma',approved:false})
    expect(stored.data!.photo_path).toBeTruthy()
    // Pending reviews are not public.
    await expect(page.getByTestId('pdp-reviews')).not.toContainText('QA review '+code)

    const admin=await browser.newPage()
    await signInOwner(admin,db,code)
    await admin.goto('/en/admin?tab=reviews')
    const card=()=>admin.locator('.admin-review-card').filter({hasText:'QA review '+code})
    await expect(card()).toContainText('Salma')
    await card().getByRole('button',{name:'Approve'}).click()
    await expect(admin.getByText('Changes saved.')).toBeVisible()
    await card().getByText('Edit',{exact:true}).click()
    await card().getByLabel('Display name').fill('Salma R.')
    await card().getByLabel('Comment').fill('QA review '+code+' — edited by staff')
    await card().getByLabel('Rating').selectOption('5')
    await card().getByRole('button',{name:'Save review'}).click()
    // The "saved" banner is already on screen from the approval: wait for the database instead.
    await expect.poll(async()=>(await db.from('product_reviews').select('rating,body,author_name,approved').eq('id',stored.data!.id).single()).data)
      .toEqual({rating:5,body:'QA review '+code+' — edited by staff',author_name:'Salma R.',approved:true})

    await page.goto('/en/product/beige')
    const reviews=page.getByTestId('pdp-reviews')
    await expect(reviews).toContainText('QA review '+code+' — edited by staff')
    await expect(reviews).toContainText('Salma R.')
    await expect(page.getByTestId('pdp-review-summary')).toContainText('review')
    const photo=reviews.getByRole('img',{name:'Customer photo'})
    await expect(photo).toBeVisible()
    expect((await page.request.get(await photo.getAttribute('src')??'')).ok()).toBe(true)
    await page.goto('/en')
    await expect(page.getByTestId('home-reviews')).toContainText('Salma R.')

    await admin.goto('/en/admin?tab=reviews')
    await card().getByRole('button',{name:'Delete',exact:true}).click()
    await card().getByRole('button',{name:'Confirm deletion'}).click()
    await expect(admin.getByText('1 item(s) deleted.')).toBeVisible()
    await page.goto('/en/product/beige')
    await expect(page.getByTestId('pdp-reviews')).not.toContainText('QA review '+code)
  }finally{
    await db.from('product_reviews').delete().eq('user_id',customer.data.user!.id)
    await db.from('order_items').delete().eq('order_id',order)
    await db.from('orders').delete().eq('id',order)
  }
})

test('admin shows product and category thumbnails, saves category images and hides raw stock text',async({page},info)=>{
  test.skip(!connected,'Uses a synthetic owner in isolated local Postgres')
  test.setTimeout(90000)
  const db=testDatabase()
  const code='qa'+randomInt(1000000,10000000)
  await signInOwner(page,db,code)
  // Dashboard: the low-stock block is a short summary with a stock link, not a list of raw SKUs.
  await expect(page.locator('.admin-low-stock')).toBeVisible()
  await expect(page.locator('.admin-low-stock').getByRole('link',{name:/Manage stock/})).toBeVisible()
  await expect(page.locator('.admin-content')).not.toContainText(/MIPS-[A-Z]+-\d\d · /)
  // Products: each row has a thumbnail from products.media.
  await page.goto('/en/admin?tab=products')
  const noir=page.locator('.admin-editor-list>details').filter({has:page.locator('summary',{hasText:'noir'})})
  const media=(await db.from('products').select('media').eq('slug','noir').single()).data?.media as string[]
  await expect(noir.locator('summary .admin-thumb img')).toHaveAttribute('src',media.find(url=>!/\.(mp4|webm)$/.test(url))!)
  // Categories: upload, save, see the thumbnail, then remove the image again.
  await page.goto('/en/admin?tab=categories')
  const category=()=>page.locator('.admin-editor-list>details').filter({has:page.locator('summary',{hasText:'sabots'})})
  await category().locator('summary').click()
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64')
  await category().locator('input[type=file]').setInputFiles({name:'category.png',mimeType:'image/png',buffer:png})
  await expect(category().locator('.admin-category-preview img')).toHaveAttribute('src',/\/storage\/v1\/object\/public\/mips-media\/.+\.webp$/)
  await category().getByRole('button',{name:'Save category'}).first().click()
  await expect(page.getByText('Changes saved.')).toBeVisible()
  const image=(await db.from('categories').select('image').eq('slug','sabots').single()).data?.image
  expect(image).toMatch(/mips-media\/.+\.webp$/)
  await expect(category().locator('summary .admin-thumb img')).toHaveAttribute('src',image)
  await category().evaluate(el=>{(el as HTMLDetailsElement).open=true})
  await category().getByRole('button',{name:'Remove image'}).click()
  await category().getByRole('button',{name:'Save category'}).first().click()
  await expect.poll(async()=>(await db.from('categories').select('image').eq('slug','sabots').single()).data?.image).toBeNull()
  await expect(category().locator('summary .admin-thumb img')).toHaveCount(0)
  if(info.project.name==='mobile'){
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
    await page.goto('/en/admin?tab=products')
    await page.screenshot({path:'screenshots/admin-products-mobile.png'})
  }
})


test('Pack offers are priced on the server: 1 pair 220, 2 pairs 399, 3 pairs 499, mixed colours and sizes',async({request,page},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses synthetic inventory in isolated local Postgres')
  const db=testDatabase()
  const skus=['MIPS-NOIR-40','MIPS-OLIVE-44','MIPS-GRIS-41']
  const baseline=await db.from('variants').select('sku,price,stock').in('sku',skus)
  expect(baseline.error).toBeNull()
  for(const sku of skus)expect((await db.from('variants').update({price:220,stock:5}).eq('sku',sku)).error).toBeNull()
  try{
  const quote=async(items:{sku:string;qty:number}[],coupon='')=>{
    const response=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'quote',items,...(coupon?{coupon}:{})}})
    return {status:response.status(),body:await response.json()}
  }
  expect((await quote([{sku:'MIPS-NOIR-40',qty:1}])).body).toMatchObject({subtotal:220,discount:0,total:220,shipping:0})
  expect((await quote([{sku:'MIPS-NOIR-40',qty:1},{sku:'MIPS-OLIVE-44',qty:1}])).body).toMatchObject({subtotal:440,offer_discount:41,total:399,offer:'packs-2026'})
  expect((await quote([{sku:'MIPS-NOIR-40',qty:1},{sku:'MIPS-OLIVE-44',qty:1},{sku:'MIPS-GRIS-41',qty:1}])).body).toMatchObject({subtotal:660,offer_discount:161,total:499})
  expect((await quote([{sku:'MIPS-NOIR-40',qty:2},{sku:'MIPS-GRIS-41',qty:2}])).body).toMatchObject({total:719})
  const stacked=await quote([{sku:'MIPS-NOIR-40',qty:2}],'MIPS10')
  expect(stacked.status).toBe(409)
  expect(stacked.body.error).toBe('coupon_not_combinable')
  expect((await quote([{sku:'MIPS-NOIR-40',qty:1}],'MIPS10')).body).toMatchObject({coupon_discount:22,total:198})
  // The product page shows the three packs.
  await page.goto('/fr/product/noir')
  const packs=page.getByTestId('offer-packs')
  await expect(packs).toContainText('399 MAD')
  await expect(packs).toContainText('499 MAD')
  await packs.getByRole('radio',{name:/3 paires/}).click()
  await expect(page.getByTestId('pdp-quantity')).toHaveText('3')
  }finally{
    for(const row of baseline.data??[])await db.from('variants').update({price:row.price,stock:row.stock}).eq('sku',row.sku)
  }
})

test('guest favourites: old browser lists are migrated once, link to the new product pages and feed the cart',async({page},info)=>{
  await page.addInitScript(()=>{
    if(sessionStorage.getItem('mips-qa-seeded'))return
    sessionStorage.setItem('mips-qa-seeded','1')
    localStorage.setItem('mips_wishlist_v1','["black","olive"]')
    localStorage.setItem('mips-device-wishlist','["olive","noir","../old-product"]')
  })
  await page.goto('/fr/wishlist')
  const list=page.getByTestId('favorites-list')
  await expect(list.locator('.fav-card')).toHaveCount(2)
  await expect(page.getByTestId('favorite-noir')).toBeVisible()
  await expect(page.getByTestId('favorite-olive')).toBeVisible()
  for(const href of await list.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('href'))))expect(href).toMatch(/^\/fr\/product\/(noir|olive)$/)
  expect(await page.evaluate(()=>[localStorage.getItem('mips_favorites_v2'),localStorage.getItem('mips_wishlist_v1'),localStorage.getItem('mips-device-wishlist')])).toEqual(['["noir","olive"]',null,null])
  const noir=page.getByTestId('favorite-noir')
  const sizes=await noir.getByRole('combobox').locator('option:not([disabled]):not([value=""])').evaluateAll(options=>options.map(option=>option.getAttribute('value')))
  if(sizes.length>1){
    await noir.getByRole('button',{name:'Ajouter au panier'}).click()
    await expect(noir.getByRole('alert')).toContainText('Choisissez une pointure')
  }
  const size=sizes[0]
  if(size){
    await noir.getByRole('combobox').selectOption(size)
    await noir.getByRole('button',{name:'Ajouter au panier'}).click()
    await expect(noir.getByRole('status')).toContainText('Ajouté au panier')
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mips-next-cart')??'[]').length)).toBe(1)
  }
  await page.getByTestId('favorite-olive').getByRole('button',{name:'Supprimer des favoris'}).click()
  await expect(list.locator('.fav-card')).toHaveCount(1)
  await page.reload()
  await expect(page.getByTestId('favorites-list').locator('.fav-card')).toHaveCount(1)
  // Favourites have their own page in every language and direction; the sign-in page no longer shows them.
  await page.goto('/ar/wishlist')
  await expect(page.locator('html')).toHaveAttribute('dir','rtl')
  await expect(page.getByTestId('favorite-noir')).toBeVisible()
  await expect(page.getByRole('button',{name:'أضف إلى السلة'})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  if(info.project.name==='mobile')await expect(page.getByTestId('favorite-noir').locator('img').first()).toBeVisible()
})

test('customer account: old account and new account, favourites sync, orders, addresses and returns',async({page},info)=>{
  test.skip(!connected||info.project.name!=='desktop','Uses synthetic customers in isolated local Postgres')
  const db=testDatabase()
  const code='qa'+randomInt(1000000,10000000)
  const email='mips-account-'+code+'@example.com',password=code+'-Account12'
  const customer=await db.auth.admin.createUser({email,password,email_confirm:true,role:'authenticated'})
  expect(customer.error).toBeNull()
  const user=customer.data.user!.id
  const order=randomUUID()
  try{
    // "Old" account: a favourite saved on the server before this version, a profile and a delivered order.
    expect((await db.from('customer_wishlist').insert({user_id:user,product:'beige'})).error).toBeNull()
    expect((await db.from('customer_profiles').upsert({user_id:user,name:'Sara QA',phone:'0611112222'})).error).toBeNull()
    expect((await db.from('orders').insert({id:order,request_hash:'qa-'+order,customer:'Sara QA '+code,phone:'0611112222',city:'Agadir',address:'QA only',notes:'QA ONLY',
      subtotal:220,shipping:0,discount:0,total:220,status:'delivered',customer_id:user,status_updated_at:new Date(Date.now()-864e5).toISOString()})).error).toBeNull()
    expect((await db.from('order_items').insert({order_id:order,sku:'MIPS-BEIGE-41',quantity:1,price:220,
      product_snapshot:{title:{fr:'Sabot MIPS',ar:'سابو MIPS',en:'MIPS clog'},color:{fr:'Beige',ar:'بيج',en:'Beige'},size:41,image:'/assets/mips-logo-transparent.png'}})).error).toBeNull()

    // Before signing in, the visitor adds a favourite on this device (and the same one the account already has).
    await page.goto('/fr/account')
    await page.evaluate(()=>localStorage.setItem('mips_favorites_v2','["noir","beige"]'))
    await page.reload()
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Mot de passe').fill(password)
    // The password can be shown before signing in; after signing in the customer goes back to the store.
    await page.getByTestId('password-toggle').click()
    await expect(page.getByLabel('Mot de passe')).toHaveAttribute('type','text')
    await page.locator('form').filter({has:page.getByLabel('Mot de passe')}).getByRole('button',{name:'Se connecter'}).click()
    await expect(page).toHaveURL(/\/fr$/)
    expect(await page.evaluate(()=>localStorage.getItem('mips_favorites_v2'))).toContain('noir')
    await page.goto('/fr/account')
    await expect(page.getByTestId('account-shell')).toBeVisible()
    await expect(page.getByTestId('account-welcome')).toContainText('Sara QA')
    await expect(page.getByTestId('account-order')).toContainText('Sabot MIPS')

    await page.locator('.acct-side').getByTestId('account-nav-favorites').click()
    await expect(page.getByTestId('favorites-list').locator('.fav-card')).toHaveCount(2)
    await expect.poll(async()=>((await db.from('customer_wishlist').select('product').eq('user_id',user)).data??[]).map(row=>row.product).sort()).toEqual(['beige','noir'])

    await page.locator('.acct-side').getByTestId('account-nav-orders').click()
    const card=page.getByTestId('account-order')
    await expect(card).toContainText('Pointure 41')
    await expect(card.getByRole('link',{name:'WhatsApp'})).toHaveAttribute('href',/^https:\/\/wa\.me\//)
    await expect(card.getByRole('button',{name:'Commander à nouveau'})).toBeVisible()

    await page.goto('/fr/account?view=addresses')
    const form=page.getByTestId('address-form')
    await form.getByLabel('Nom de l’adresse (Maison, Travail…)').fill('Maison')
    await form.getByLabel('Ville').fill('Agadir')
    await form.getByLabel('Adresse',{exact:true}).fill('Rue Test 12, Talborjt')
    await form.getByRole('button',{name:'Enregistrer'}).click()
    await expect(page.getByTestId('account-address')).toHaveCount(1)
    await expect(page.getByTestId('account-address')).toContainText('Par défaut')
    await form.getByLabel('Nom de l’adresse (Maison, Travail…)').fill('Travail')
    await form.getByLabel('Ville').fill('Inezgane')
    await form.getByLabel('Adresse',{exact:true}).fill('Avenue Test 3')
    await form.getByRole('button',{name:'Enregistrer'}).click()
    await expect(page.getByTestId('account-address')).toHaveCount(2)
    await page.getByTestId('account-address').filter({hasText:'Travail'}).getByRole('button',{name:'Définir par défaut'}).click()
    await expect(page.getByTestId('account-address').filter({hasText:'Travail'})).toContainText('Par défaut')
    expect((await db.from('customer_addresses').select('label').eq('user_id',user).eq('is_default',true)).data).toEqual([{label:'Travail'}])

    await page.goto('/fr/account?view=returns')
    await page.getByTestId('return-form').getByLabel('Nouvelle pointure souhaitée').selectOption('42')
    await page.getByTestId('return-form').getByRole('button',{name:'Envoyer la demande'}).click()
    await expect(page.getByText('Demande reçue')).toBeVisible()
    expect((await db.from('return_requests').select('kind,reason,exchange_size,status').eq('order_id',order)).data).toEqual([{kind:'exchange',reason:'size',exchange_size:'42',status:'requested'}])

    await page.goto('/en/account?view=reviews')
    await expect(page.getByRole('link',{name:'Write a review'})).toHaveAttribute('href','/en/product/beige?review=1#reviews')
    for(const lang of ['ar','en']){
      await page.goto('/'+lang+'/account?view=orders')
      await expect(page.getByTestId('account-order')).toBeVisible()
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
    }
    await page.setViewportSize({width:390,height:844})
    await page.goto('/fr/account')
    await page.locator('.acct-mobile-nav summary').click()
    await page.locator('.acct-mobile-nav').getByRole('link',{name:'Mes adresses'}).click()
    await expect(page).toHaveURL(/view=addresses/)
  }finally{
    await db.from('return_requests').delete().eq('order_id',order)
    await db.from('order_items').delete().eq('order_id',order)
    await db.from('orders').delete().eq('id',order)
    await db.from('customer_addresses').delete().eq('user_id',user)
    await db.from('customer_wishlist').delete().eq('user_id',user)
    await db.from('customer_profiles').delete().eq('user_id',user)
    await db.auth.admin.deleteUser(user)
  }
})

test('old store pages redirect to the new design, keeping campaign parameters, and unknown pages show the branded 404',async({page,request})=>{
  for(const [from,to] of [['/fr/shop?utm_source=meta&utm_campaign=boston','/fr?utm_source=meta&utm_campaign=boston'],['/ar/offers','/ar'],['/en/categories/signature','/en'],['/fr/cart?fbclid=abc12345xyz','/fr?fbclid=abc12345xyz&cart=1']] as const){
    const response=await request.get(from,{maxRedirects:0})
    expect(response.status(),from).toBe(308)
    const location=new URL(response.headers().location,'http://localhost')
    expect(location.pathname+location.search,from).toBe(to)
  }
  await page.goto('/fr/cart')
  await expect(page.getByRole('dialog').first()).toBeVisible()
  for(const lang of ['fr','ar','en'] as const){
    const response=await page.goto('/'+lang+'/page-qui-nexiste-pas')
    expect(response?.status()).toBe(404)
    await expect(page.getByTestId('status-404')).toBeVisible()
    await expect(page.getByTestId('status-404')).toHaveAttribute('dir',lang==='ar'?'rtl':'ltr')
    await expect(page.getByTestId('status-404').getByRole('link',{name:'WhatsApp'})).toHaveAttribute('target','_blank')
  }
  await page.goto('/fr/product/noir')
  const whatsapp=page.getByTestId('pdp-whatsapp')
  await expect(whatsapp).toHaveAttribute('target','_blank')
  const href=(await whatsapp.getAttribute('href'))!
  expect(href).toMatch(/^https:\/\/wa\.me\/212663368805\?text=/)
  expect(decodeURIComponent(href.split('?text=')[1])).toMatch(/\/fr\/product\/noir$/)
  expect(href).not.toMatch(/localhost|workers\.dev|vercel/)
})

test('v4 shell, trust items, customer reviews slider and more models on the product page',async({page})=>{
  // Account, favourites and tracking: logo centred at the top, no menus, no dark footer, WhatsApp button kept.
  for(const path of ['/fr/account','/fr/wishlist','/fr/tracking','/ar/account','/en/wishlist']){
    await page.goto(path)
    await expect(page.getByTestId('minimal-shell'),path).toBeVisible()
    await expect(page.locator('header.top, .v4-header, .v4-footer, footer')).toHaveCount(0)
    await expect(page.locator('.v4m-logo img')).toBeVisible()
    await expect(page.getByTestId('minimal-footer')).toHaveText(/^© \d{4} MIPS STORE$/)
    await expect(page.getByTestId('minimal-footer').locator('a')).toHaveCount(0)
    await expect(page.locator('.v4-whatsapp')).toHaveAttribute('href','https://wa.me/212663368805')
    await expect(page.getByRole('link',{name:/Retour à la boutique|العودة إلى المتجر|Back to the shop/}).first()).toBeVisible()
    const logo=(await page.locator('.v4m-logo').boundingBox())!,title=(await page.locator('.v4m-title').boundingBox())!
    expect(title.y,path).toBeGreaterThanOrEqual(logo.y+logo.height)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path).toBe(true)
  }
  // Information pages keep the full v4 header and footer.
  await page.goto('/ar/pages/returns')
  await expect(page.locator('.v4-header')).toBeVisible()
  await expect(page.locator('header.top')).toHaveCount(0)
  await page.goto('/fr/account?next=checkout')
  await expect(page.getByTestId('favorites-list')).toHaveCount(0)
  await expect(page.getByRole('link',{name:'♡ Mes favoris'})).toHaveAttribute('href','/fr/wishlist')
  await expect(page.locator('input[name=next]')).toHaveValue('checkout')
  await expect(page.getByRole('link',{name:'← Retour à la commande'})).toHaveAttribute('href','/fr/checkout')
  await expect(page.getByRole('link',{name:'Créer un compte'})).toHaveAttribute('href','/fr/account?mode=register&next=checkout')

  await page.goto('/fr')
  await expect(page.getByTestId('trust-grid').first().locator('li')).toHaveCount(6)
  await expect(page.getByTestId('trust-grid').first()).toContainText('Paiement à la livraison')
  const reviews=page.getByTestId('home-reviews')
  await expect(reviews.getByRole('heading',{name:'Ils nous font confiance'})).toBeVisible()
  // Sample reviews exist only on preview hosts, never here.
  await expect(page.getByTestId('review-demo')).toHaveCount(0)
  await page.goto('/ar')
  await expect(page.getByTestId('home-reviews').getByRole('heading',{name:'آراء زبنائنا'})).toBeVisible()

  await page.goto('/en/product/noir')
  await expect(page.getByTestId('similar-model')).toHaveCount(4)
  await expect(page.getByTestId('trust-grid')).toBeVisible()
  await page.getByTestId('similar-model').first().click()
  await expect(page).not.toHaveURL(/\/product\/noir$/)
  await expect(page.getByTestId('recent-model').first()).toBeVisible()
})

test('Blog: articles, menu link, languages, structured data and unknown address',async({page,request},info)=>{
  await page.goto('/fr')
  if(info.project.name==='mobile')await page.locator('header button[aria-expanded]').first().click()
  await page.locator('header a[href="/fr/blog"]:visible').click()
  await expect(page).toHaveURL(/\/fr\/blog$/)
  await expect(page.locator('.blog-card')).toHaveCount(6)
  await page.locator('.blog-card a').first().click()
  await expect(page).toHaveURL(/\/fr\/blog\/sabot-homme-maroc-prix-guide$/)
  await expect(page.getByRole('heading',{level:1})).toHaveCount(1)
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',/\/fr\/blog\/sabot-homme-maroc-prix-guide$/)
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(4)
  const types=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(node=>JSON.parse(node.textContent??'{}')['@type']))
  expect(types).toEqual(['BlogPosting','BreadcrumbList'])
  await page.locator('.v4-langs a[hreflang=ar]').click()
  await expect(page.locator('html')).toHaveAttribute('dir','rtl')
  await expect(page.locator('.blog-body a').first()).toHaveAttribute('href','/ar/product/noir')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect((await request.get('/fr/blog/article-inconnu')).status()).toBe(404)
  const sitemap=await (await request.get('/sitemap.xml')).text()
  expect(sitemap.match(/<loc>[^<]*\/blog(\/[^<]*)?<\/loc>/g)).toHaveLength(21)
})
