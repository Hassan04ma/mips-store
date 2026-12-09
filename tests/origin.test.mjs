import assert from 'node:assert/strict'
import {test} from 'node:test'
import {sameOrigin} from '../lib/origin.ts'

test('Cloudflare requires the configured HTTPS origin after request adaptation',()=>{
  process.env.STORE_EDGE='cloudflare'
  process.env.NEXT_PUBLIC_SITE_URL='https://staging.example.test'
  function request(origin,host){
    const headers=new Headers({Origin:origin})
    if(host)headers.set('Host',host)
    return new Request('http://127.0.0.1:3000/api/commerce',{headers})
  }
  try{
    assert.equal(sameOrigin(request('https://staging.example.test')),true)
    assert.equal(sameOrigin(request('https://staging.example.test','127.0.0.1:3000')),true)
    assert.equal(sameOrigin(request('https://untrusted.example.test','untrusted.example.test')),false)
    assert.equal(sameOrigin(request('http://staging.example.test')),false)
    process.env.ADMIN_HOST='admin.example.test'
    assert.equal(sameOrigin(request('https://admin.example.test')),true)
    assert.equal(sameOrigin(request('https://impostor.example.test')),false)
    delete process.env.ADMIN_HOST
    delete process.env.NEXT_PUBLIC_SITE_URL
    assert.equal(sameOrigin(request('https://staging.example.test','staging.example.test')),false)
  }finally{
    delete process.env.STORE_EDGE
    delete process.env.NEXT_PUBLIC_SITE_URL
    delete process.env.ADMIN_HOST
  }
})
