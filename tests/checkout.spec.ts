import {expect,test} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {randomUUID,randomInt} from 'node:crypto'

test.skip(process.env.MIPS_TEST_DB!=='1','Requires an isolated local Supabase stack')
const phone=()=>'070'+randomInt(1000000,10000000).toString()
const colors=['noir','marron','gris','olive','beige']
const sizes=[40,41,42,43,44]
const order=(sku:string,qty:number,expected=qty*220)=>({
  action:'order',id:randomUUID(),customer:'MIPS QA concurrency',phone:phone(),city:'Oujda',
  address:'QA test address only',notes:'QA ONLY',items:[{sku,qty}],expected,
})
function database(){
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL??''
  if(!['http://127.0.0.1:54321','http://localhost:54321'].includes(base))throw new Error('Checkout QA requires the local Supabase API on port 54321')
  return createClient(base,process.env.SUPABASE_SERVICE_ROLE_KEY??'',{auth:{persistSession:false}})
}

test('size, quantity, every color and its photographs',async({page})=>{
  const db=database()
  const update=await db.from('variants').update({stock:5}).in('product',colors)
  expect(update.error).toBeNull()
  await page.goto('/en/product/noir')
  for(const color of colors){
    await expect(page.locator('.swatches a')).toHaveCount(5)
    const swatch=page.locator('.swatches a[href$="/'+color+'"]')
    await swatch.click()
    await expect(swatch).toHaveAttribute('aria-current','page')
    await expect(page.locator('.zoom-photo img')).toHaveAttribute('src',new RegExp('/assets/'+color+'-'))
    for(const size of sizes){
      const option=page.locator('input[value="MIPS-'+color.toUpperCase()+'-'+size+'"]')
      await expect(option).toBeAttached()
      await option.check()
      await expect(option).toBeChecked()
      await expect(page.locator('.checkout-form strong')).toContainText('220')
    }
  }
  await page.getByRole('button',{name:'Quantity +'}).click()
  await expect(page.getByRole('spinbutton',{name:'Quantity'})).toHaveValue('2')
  // Two pairs use the pack price computed by the server.
  await expect(page.locator('.checkout-form strong')).toContainText('399')
})

test('mobile inline checkout, persistence, staff tools and access control',async({page,request,browser},info)=>{
  test.skip(info.project.name!=='mobile','This flow uses the mobile viewport')
  test.setTimeout(60000)
  const db=database()
  const email='qa-'+randomUUID()+'@example.com',password=randomUUID()+'-Qa12'
  const created=await db.auth.admin.createUser({email,password,email_confirm:true,role:'authenticated'})
  expect(created.error).toBeNull()
  const user=created.data.user!.id
  const sku='MIPS-BEIGE-42'
  const setStock=await db.from('variants').update({stock:5}).eq('sku',sku)
  expect(setStock.error).toBeNull()
  const testPhone=phone()
  try{
    await page.goto('/en/product/beige')
    await page.getByRole('radio',{name:'42'}).check()
    await page.getByRole('button',{name:'Quantity +'}).click()
    const checkout=page.locator('.checkout-form')
    await checkout.getByLabel('Full name').fill('MIPS QA mobile order')
    await checkout.getByLabel('Phone').fill(testPhone)
    await checkout.getByRole('combobox',{name:'City',exact:true}).selectOption('other')
    await checkout.getByRole('textbox',{name:'Other locality',exact:true}).fill('Aït Baha')
    await checkout.getByLabel('Address',{exact:true}).fill('QA only · 10 Test Street')
    await checkout.getByLabel('Notes (optional)').fill('QA ONLY')
    await expect(checkout.getByText('Free delivery throughout Morocco')).toBeVisible()
    await expect(checkout.getByLabel(/coupon|delivery zone/i)).toHaveCount(0)
    const result=page.waitForResponse(r=>r.url().endsWith('/api/commerce')&&r.request().method()==='POST'&&r.request().postDataJSON()?.action==='order')
    await checkout.getByRole('button',{name:'Place order'}).click()
    const response=await result
    expect(response.status()).toBe(201)
    const receipt=await response.json()
    await expect(page).toHaveURL(/\/en\/thank-you$/)
    await expect(page.getByRole('heading',{name:'Thank you for your order!'})).toBeVisible()
    await expect(page.getByText(receipt.id)).toBeVisible()
    // The thank-you page uses the restyled standalone receipt (d17c355).
    const line=page.getByRole('listitem').filter({hasText:'Size 42 · Quantity 2'})
    await expect(line).toBeVisible()
    await expect(line.locator('img')).toHaveAttribute('src',/beige/)
    await expect(page.getByTestId('receipt-totals')).toContainText('399')
    await expect(page.getByTestId('receipt-totals')).toContainText(/Pack offer discount\s*−\s*(MAD\s*)?41/)
    await page.reload()
    await expect(page.getByText(receipt.id)).toBeVisible()
    const rows=await db.from('orders').select('id,total,shipping,city,order_items(sku,quantity)').eq('phone',testPhone)
    expect(rows.error).toBeNull()
    expect(rows.data).toEqual([{id:receipt.id,total:399,shipping:0,city:'Aït Baha',order_items:[{sku,quantity:2}]}])
    expect((await db.from('variants').select('stock').eq('sku',sku).single()).data?.stock).toBe(3)
    expect((await request.get('/api/admin/orders/export')).status()).toBe(403)
    const outsider=await browser.newContext({baseURL:'http://127.0.0.1:3210'})
    const other=await outsider.newPage()
    await other.goto('/en/thank-you')
    await expect(other).toHaveURL(/\/en\/shop$/)
    await outsider.close()

    await page.goto('/en/admin?tab=orders')
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Password').fill(password)
    const signIn=page.waitForResponse(r=>r.url().includes('/en/admin')&&r.request().method()==='POST')
    await page.getByRole('button',{name:'Sign in'}).click()
    expect((await signIn).ok()).toBe(true)
    await expect(page).toHaveURL(/\/en\/admin$/)
    await expect(page.getByRole('heading',{name:'Administration'})).toBeVisible()
    expect((await page.request.get('/api/admin/orders/export')).status()).toBe(403)
    expect((await db.from('staff').insert({id:user,role:'fulfillment'})).error).toBeNull()
    await page.goto('/en/admin?days=7')
    await expect(page.getByRole('heading',{name:'Performance by order date'})).toBeVisible()
    await page.getByRole('link',{name:'90 days'}).click()
    await expect(page.getByRole('link',{name:'90 days'})).toHaveAttribute('aria-current','page')
    await page.getByRole('link',{name:/New order/}).click()
    await page.getByRole('searchbox').fill(receipt.id)
    await page.getByRole('button',{name:'Search'}).click()
    const card=page.locator('.admin-order-card')
    await expect(card).toHaveCount(1)
    await expect(card).toContainText(receipt.id)
    await expect(card).toContainText('MIPS QA mobile order')
    const exportResponse=await page.request.get('/api/admin/orders/export?lang=en&q='+receipt.id)
    expect(exportResponse.status()).toBe(200)
    expect(await exportResponse.text()).toContain(receipt.id)
    // Status changes are one-click buttons limited to the allowed transitions.
    await card.getByRole('button',{name:'Confirmed',exact:true}).click()
    await expect(page.getByText('Changes saved.')).toBeVisible()
    expect((await db.from('orders').select('status').eq('id',receipt.id).single()).data?.status).toBe('confirmed')
    const tracked=(await db.from('orders').select('tracking_code').eq('id',receipt.id).single()).data!.tracking_code as string
    await page.getByRole('searchbox').fill(tracked)
    await page.getByRole('button',{name:'Search'}).click()
    await expect(card).toHaveCount(1)
    await expect(card.getByTestId('admin-tracking-code')).toHaveText(tracked)
    const confirmation=card.getByRole('link',{name:/Send order confirmation via WhatsApp/})
    await expect(confirmation).toHaveAttribute('href',new RegExp('^https://wa\\.me/212\\d{9}\\?text='))
    const sent=decodeURIComponent((await confirmation.getAttribute('href'))!.split('?text=')[1])
    expect(sent).toContain(tracked)
    expect(sent).toContain('#'+receipt.id.replace(/-/g,'').slice(0,8).toUpperCase())
    expect(sent).toContain('/en/tracking?code='+tracked)
    // Ready messages for each stage and language.
    const ready=card.locator('details',{hasText:'Ready messages'})
    await ready.locator('summary').click()
    await ready.getByRole('button',{name:'العربية'}).click()
    await ready.getByRole('button',{name:'Shipped',exact:true}).click()
    await expect(ready.locator('textarea')).toHaveValue(/تم شحن طلبيتكم/)
    await card.getByText(/Status history/).click()
    await expect(card).toContainText('New order')
  }finally{
    await db.from('staff').delete().eq('id',user)
    await db.auth.admin.deleteUser(user)
  }
})

test('simultaneous retries and last-unit protection in Postgres',async({request,page},info)=>{
  test.skip(info.project.name!=='desktop','Run the concurrency check once')
  const db=database(),sku='MIPS-GRIS-44'
  const headers={origin:'http://127.0.0.1:3210'}
  expect((await db.from('variants').update({stock:1}).eq('sku',sku)).error).toBeNull()
  const first=order(sku,1),second=order(sku,1)
  const submit=(data:ReturnType<typeof order>)=>request.post('/api/commerce',{headers,data})
  expect((await submit({...first,expected:221})).status()).toBe(409)
  const results=await Promise.all([submit(first),submit(first),submit(second)])
  expect(results.map(r=>r.status()).slice(0,2)).toEqual(results[0].status()===201?[201,201]:[409,409])
  expect(new Set([results[0].status(),results[2].status()])).toEqual(new Set([201,409]))
  const stored=await db.from('orders').select('id').in('id',[first.id,second.id])
  expect(stored.data).toHaveLength(1)
  expect((await db.from('variants').select('stock').eq('sku',sku).single()).data?.stock).toBe(0)
  await page.goto('/en/product/gris')
  await expect(page.getByRole('radio',{name:'44 · Unavailable'})).toBeDisabled()
})
