import assert from 'node:assert/strict'
import {test} from 'node:test'
import {customerMessage,kindForStatus,messageKinds,orderNumber,ordersRequestMessage,ordersSummaryMessage,supportMessage,whatsappLink,whatsappNumber} from '../lib/whatsapp-messages.ts'

const order={id:'0b8f5a4e-7c1d-4e2a-9f3b-1a2b3c4d5e6f',customer:'Sara Alaoui',tracking_code:'MIPS-2026-000042',total:440,carrier_name:'Amana',tracking_number:'CB123'}
const url='https://mipsstore.com/fr/tracking?code=MIPS-2026-000042'

test('Every Moroccan phone format opens the same WhatsApp chat',()=>{
  for(const phone of ['0612345678','06 12 34 56 78','06.12.34.56.78','+212612345678','+212 6 12 34 56 78','00212612345678','212612345678','+212 0612345678','٠٦١٢٣٤٥٦٧٨'])
    assert.equal(whatsappNumber(phone),'212612345678',phone)
  assert.equal(whatsappNumber('0712345678'),'212712345678')
  assert.equal(whatsappNumber('0522123456'),'212522123456')
  for(const bad of ['','abc','0812345678','061234567','+33612345678'])assert.equal(whatsappNumber(bad),null,bad)
})

test('Confirmation carries name, order number, tracking number, total and link in three languages',()=>{
  for(const lang of ['fr','ar','en']){
    const text=customerMessage('confirmation',lang,order,url)
    assert.ok(text.includes('Sara'),lang)
    assert.ok(!text.includes('Alaoui'),'first name only')
    assert.ok(text.includes(orderNumber(order.id)),lang)
    assert.ok(text.includes('MIPS-2026-000042'),lang)
    assert.ok(text.includes('440'),lang)
    assert.ok(text.includes(url),lang)
  }
  assert.match(customerMessage('confirmation','ar',order,url),/درهم/)
  assert.match(customerMessage('confirmation','fr',order,url),/paiement à la livraison/)
})

test('Stage messages: shipped shows the carrier, each kind differs',()=>{
  assert.match(customerMessage('shipped','fr',order,url),/Amana · CB123/)
  const texts=messageKinds.map(kind=>customerMessage(kind,'fr',order,url))
  assert.equal(new Set(texts).size,messageKinds.length)
  assert.equal(kindForStatus('new'),'confirmation')
  assert.equal(kindForStatus('shipped'),'shipped')
  assert.equal(kindForStatus('delivered'),'delivered')
  assert.equal(kindForStatus('refused'),'cancelled')
})

test('Links and customer messages are safely encoded',()=>{
  const link=whatsappLink('212612345678','Commande #A&B ?\nOK')
  assert.equal(link,'https://wa.me/212612345678?text=Commande%20%23A%26B%20%3F%0AOK')
  assert.equal(orderNumber(order.id),'#0B8F5A4E')
  const support=supportMessage('ar',order)
  assert.ok(support.includes('#0B8F5A4E')&&support.includes('MIPS-2026-000042'))
  assert.ok(ordersRequestMessage('fr').includes('ce numéro'))
  const summary=ordersSummaryMessage('fr',[{...order,statusLabel:'Livrée',created_at:'2026-12-01T10:00:00Z'},{...order,id:'1b8f5a4e-7c1d-4e2a-9f3b-1a2b3c4d5e6f',tracking_code:'MIPS-2026-000050',statusLabel:'Confirmée',created_at:'2026-12-09T10:00:00Z'}],'https://mipsstore.com')
  assert.ok(summary.indexOf('MIPS-2026-000050')<summary.indexOf('MIPS-2026-000042'),'newest first')
})
