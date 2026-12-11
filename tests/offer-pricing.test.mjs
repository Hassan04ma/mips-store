import assert from 'node:assert/strict'
import {test} from 'node:test'
import {nextPackHint,packTotal} from '../lib/offer-pricing.ts'

const tiers=[{qty:2,total:399},{qty:3,total:499}]
const pairs=n=>Array(n).fill(220)

test('Pack prices match the server (1=220, 2=399, 3=499, then repeated packs)',()=>{
  assert.deepEqual([1,2,3,4,5,6].map(n=>packTotal(pairs(n),tiers).total),[220,399,499,719,898,998])
  assert.equal(packTotal(pairs(2),tiers).saving,41)
  assert.equal(packTotal(pairs(3),tiers).saving,161)
})

test('Single-pack mode charges extra pairs at the unit price',()=>{
  assert.equal(packTotal(pairs(6),tiers,'single').total,499+3*220)
})

test('Cart suggestion',()=>{
  assert.deepEqual(nextPackHint(1,220,tiers),{missing:1,qty:2,total:399,saving:41})
  assert.deepEqual(nextPackHint(2,220,tiers),{missing:1,qty:3,total:499,saving:161})
  assert.equal(nextPackHint(3,220,tiers),null)
})
