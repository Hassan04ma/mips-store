import assert from 'node:assert/strict'
import {test} from 'node:test'
import {decryptSecret,encryptSecret,metaEventBody} from '../lib/tracking-core.ts'
import {itemsValue,purchaseEventId,trackingPatterns} from '../lib/tracking-shared.ts'

test('Conversions API token is encrypted with a server key and cannot be read with another one',async()=>{
  process.env.ORDER_IP_SECRET='a'.repeat(64)
  try{
    const sealed=await encryptSecret('EAABsbCS1iHgBAexampleToken123')
    assert.match(sealed,/^v1\.[\w-]+\.[\w-]+$/)
    assert.ok(!sealed.includes('EAAB'))
    assert.notEqual(sealed,await encryptSecret('EAABsbCS1iHgBAexampleToken123'))
    assert.equal(await decryptSecret(sealed),'EAABsbCS1iHgBAexampleToken123')
    process.env.ORDER_IP_SECRET='b'.repeat(64)
    await assert.rejects(decryptSecret(sealed))
  }finally{delete process.env.ORDER_IP_SECRET}
})

test('Purchase event carries order id, SKUs, quantities, value and MAD, with a deterministic event id',async()=>{
  const id='0b8f5a4e-7c1d-4e2a-9f3b-1a2b3c4d5e6f'
  const context={ip:'198.51.100.7',userAgent:'Mozilla/5.0',url:'https://mipsstore.com/fr/checkout',
    cookies:new Map([['_fbp','fb.1.1700000000000.123456789'],['_fbc','fb.1.1700000000000.IwAR0abc']])}
  const items=[{id:'MIPS-OLIVE-41',quantity:2,price:220}]
  const body=await metaEventBody('Purchase',purchaseEventId(id),{orderId:id,value:itemsValue(items),items},context)
  assert.equal(body.event_id,'purchase.'+id)
  assert.equal(body.action_source,'website')
  assert.deepEqual(body.custom_data,{currency:'MAD',content_ids:['MIPS-OLIVE-41'],contents:[{id:'MIPS-OLIVE-41',quantity:2,item_price:220}],
    content_type:'product',num_items:2,value:440,order_id:id})
  assert.equal(body.user_data.fbp,'fb.1.1700000000000.123456789')
  assert.equal(body.user_data.ph,undefined,'no customer data without advanced matching')
  const matched=await metaEventBody('Purchase','purchase.'+id,{orderId:id,items},context,{phone:'0612345678',city:'Fès'})
  assert.match(matched.user_data.ph[0],/^[a-f0-9]{64}$/)
  assert.ok(!JSON.stringify(matched).includes('0612345678'))
})

test('Tracking identifiers are validated',()=>{
  assert.ok(trackingPatterns.meta_pixel_id.test('123456789012345'))
  assert.ok(!trackingPatterns.meta_pixel_id.test('12345<script>'))
  assert.ok(trackingPatterns.ga4_measurement_id.test('G-ABC123XYZ9'))
  assert.ok(trackingPatterns.gtm_container_id.test('GTM-5ABCD7'))
  assert.ok(trackingPatterns.tiktok_pixel_id.test('C4ABCDEFGHIJKLMNOPQR'))
  assert.ok(!trackingPatterns.gtm_container_id.test('GTM-"onload'))
})
