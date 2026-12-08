import {expect,test} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {randomInt} from 'node:crypto'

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

test('Studio COD uses actual SKU and price, signed receipt and private tracking results',async({page,request},info)=>{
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
    await expect(page).toHaveURL(/\/en\/checkout$/)
    await expect(page.getByTestId('checkout-total')).toContainText('462')
    await page.getByLabel(/full name/i).fill('MIPS Studio QA')
    await page.getByLabel(/phone number/i).fill(phone)
    await page.getByLabel('City',{exact:false}).first().selectOption('other')
    await page.getByLabel('Other locality').fill('Aït Baha')
    await page.getByLabel(/delivery address/i).fill('Synthetic address for QA only')
    const response=page.waitForResponse(res=>res.url().endsWith('/api/commerce')&&res.request().method()==='POST')
    await page.getByRole('button',{name:'Confirm Order'}).click()
    const result=await response
    expect(result.status()).toBe(201)
    await expect(page).toHaveURL(/\/en\/thank-you$/)
    const stored=await db.from('orders').select('id,total,city,order_items(sku,quantity)').eq('phone',phone).single()
    expect(stored.error).toBeNull()
    expect(stored.data).toMatchObject({total:462,city:'Aït Baha',order_items:[{sku,quantity:2}]})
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
