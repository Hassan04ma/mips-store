import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mergeFavorites} from '../lib/favorites-client.ts'

test('favourites from the old studio list (colour keys) and the old device list (slugs) merge into one slug list without duplicates',()=>{
  assert.deepEqual(mergeFavorites(['noir'],['black','olive'],['olive','beige']),['noir','olive','beige'])
  assert.deepEqual(mergeFavorites(['grey','gray','gris']),['gris'])
  assert.deepEqual(mergeFavorites([42,null,'../hack','<b>','marron',{}]),['marron'])
  assert.deepEqual(mergeFavorites([],[]),[])
})
