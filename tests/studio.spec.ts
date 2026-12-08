import {expect,test} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {randomInt,randomUUID} from 'node:crypto'

const connected=process.env.MIPS_TEST_DB==='1'
const hero='/assets/editorial/hero-duo-architectural.jpg'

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

test('Studio COD verifies live price, MIPS10, signed receipt and private tracking',async({page,request},info)=>{
  test.skip(!connected||info.project.name!=='mobile','Uses synthetic inventory in isolated local Postgres')
  const db=testDatabase()
  const sku='MIPS-BEIGE-42'
  const old=await db.from('variants').select('price,stock').eq('sku',sku).single()
  expect(old.error).toBeNull()
  const phone='070'+randomInt(1000000,10000000)
  try{
    expect((await db.from('variants').update({price:231,stock:3}).eq('sku',sku)).error).toBeNull()
    await page.goto('/en/product/beige')
    await page.getByRole('radio',{name:'42',exact:true}).click()
    await page.getByRole('button',{name:'Increase quantity',exact:true}).click()
    await page.getByRole('button',{name:/order now/i}).filter({visible:true}).last().click()
    await expect(page).toHaveURL(/\/en\/checkout\?direct=1$/)
    await expect(page.getByTestId('checkout-total')).toContainText('462')
    await page.getByLabel('Promo Code').fill('INVALID')
    await page.getByRole('button',{name:'Apply',exact:true}).click()
    await expect(page.getByRole('alert').filter({hasText:'Invalid or ineligible'})).toBeVisible()
    await expect(page.getByRole('button',{name:/Confirm Order/i})).toBeDisabled()
    await page.getByLabel('Promo Code').fill('mips10')
    await page.getByRole('button',{name:'Apply',exact:true}).click()
    await expect(page.getByTestId('checkout-total')).toContainText('416')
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
    const stored=await db.from('orders').select('id,total,shipping,discount,coupon_code,city,order_items(sku,quantity)').eq('phone',phone).single()
    expect(stored.error).toBeNull()
    expect(stored.data).toMatchObject({total:416,shipping:0,discount:46,coupon_code:'MIPS10',city:'Aït Baha',order_items:[{sku,quantity:2}]})
    const orderId=stored.data!.id
    await expect(page.getByText(orderId)).toBeVisible()
    expect((await db.from('variants').select('stock').eq('sku',sku).single()).data?.stock).toBe(1)
    const tracking=await request.post('/api/commerce',{headers:{origin:'http://127.0.0.1:3210'},data:{action:'track',id:orderId}})
    expect(tracking.ok()).toBe(true)
    expect(await tracking.json()).toEqual({status:'new'})
    await page.goto('/en/tracking')
    await page.getByLabel('Reference').fill(orderId)
    await page.getByRole('button',{name:'Track my order'}).click()
    await expect(page.getByRole('status')).toContainText(/awaiting|new/i)
    expect((await request.get('/api/admin/orders/export')).status()).toBe(403)
  }finally{
    if(old.data)await db.from('variants').update(old.data).eq('sku',sku)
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
  await expect(page.getByText('Outstanding COD · all dates')).toBeVisible()
  const expense=page.locator('form').filter({has:page.getByLabel('Description')})
  await expense.getByLabel('Description').fill('QA expense '+code)
  await expense.getByLabel('Date').fill(new Date().toISOString().slice(0,10))
  await expense.getByLabel('Amount (MAD)').fill('31')
  await expense.getByRole('button',{name:'Save'}).click()
  await expect(page.getByText('QA expense '+code,{exact:false})).toBeVisible()
  await page.getByRole('link',{name:'Audit log',exact:true}).click()
  await expect(page.getByText('delivery_companies',{exact:false}).filter({hasText:code})).toBeVisible()
})
