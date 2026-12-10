import assert from 'node:assert/strict'
import {test} from 'node:test'
import {isOrderReference,isTrackingCode,stageLabels,timeline,trackingMessage,trackingUrl} from '../lib/order-tracking-shared.ts'

const at=(day)=>`2026-12-${String(day).padStart(2,'0')}T10:00:00Z`

test('Timeline follows the order and dates each reached stage',()=>{
  const steps=timeline('shipped',[{status:'new',at:at(1)},{status:'confirmed',at:at(2)},{status:'preparing',at:at(3)},{status:'collected',at:at(4)},{status:'shipped',at:at(5)}])
  assert.deepEqual(steps.map(step=>step.key),['received','confirmed','preparing','handed','transit','out','delivered'])
  assert.deepEqual(steps.map(step=>step.state),['done','done','done','done','current','todo','todo'])
  assert.equal(steps[4].at,at(5))
  assert.equal(steps[5].at,null)
})

test('Unanswered calls stay at "received" with the first date',()=>{
  const steps=timeline('no_answer',[{status:'new',at:at(1)},{status:'no_answer',at:at(2)}])
  assert.equal(steps[0].state,'current')
  assert.equal(steps[0].at,at(1))
})

test('Cancelled, returned and refunded orders end the timeline',()=>{
  const cancelled=timeline('cancelled',[{status:'new',at:at(1)},{status:'cancelled',at:at(2)}])
  assert.deepEqual(cancelled.map(step=>[step.key,step.state]),[['received','done'],['cancelled','stopped']])
  const refunded=timeline('refunded',[{status:'new',at:at(1)},{status:'confirmed',at:at(2)},{status:'preparing',at:at(3)},{status:'collected',at:at(4)},
    {status:'shipped',at:at(5)},{status:'out_for_delivery',at:at(6)},{status:'delivered',at:at(7)},{status:'returned',at:at(8)},{status:'refunded',at:at(9)}])
  assert.deepEqual(refunded.slice(-3).map(step=>[step.key,step.state]),[['delivered','done'],['returned','done'],['refunded','stopped']])
})

test('Every stage is translated in the three languages',()=>{
  for(const label of Object.values(stageLabels))for(const lang of ['fr','ar','en'])assert.ok(label[lang])
})

test('Codes, references and messages',()=>{
  assert.ok(isTrackingCode('MIPS-2026-000001'))
  assert.ok(isTrackingCode(' mips-2026-000123 '))
  assert.ok(!isTrackingCode('MIPS-26-1'))
  assert.ok(isOrderReference('0b8f5a4e-7c1d-4e2a-9f3b-1a2b3c4d5e6f'))
  const url=trackingUrl('https://mipsstore.com/','ar','MIPS-2026-000001')
  assert.equal(url,'https://mipsstore.com/ar/tracking?code=MIPS-2026-000001')
  const message=trackingMessage('fr',{name:'Sara',code:'MIPS-2026-000001',status:'out_for_delivery',url})
  assert.match(message,/MIPS-2026-000001/)
  assert.match(message,/En cours de livraison/)
  assert.ok(message.includes(url))
})
