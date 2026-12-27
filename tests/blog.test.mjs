import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {test} from 'node:test'
import {blogSlug,defaultPosts,hasLanguage,isPublished,mergePosts,parseBody,parseInline,postLanguages,slugify,today} from '../lib/blog.ts'

test('addresses are built from French titles',()=>{
  assert.equal(slugify('Où acheter des sabots à Fès ? Le guide 2027 !'),'ou-acheter-des-sabots-a-fes-le-guide-2027')
  assert.equal(slugify('Cœur de gamme'),'coeur-de-gamme')
  assert.equal(slugify('؟؟؟'),'')
  assert.match(slugify('mot '.repeat(60)),blogSlug)
  assert.ok(slugify('mot '.repeat(60)).length<=80)
})

test('article text becomes headings, paragraphs, lists and safe links',()=>{
  assert.deepEqual(parseBody('Une\nphrase.\r\n\r\n## Titre\nTexte\n- un\n- deux\nfin').map(block=>block.type),['paragraph','heading','paragraph','list','paragraph'])
  assert.deepEqual(parseInline('Voir [noir](/product/noir).'),[{text:'Voir '},{text:'noir',href:'/product/noir'},{text:'.'}])
  assert.equal(parseInline('[a](https://example.com/x?y=1)')[0].href,'https://example.com/x?y=1')
  for(const unsafe of ['[x](javascript:alert)','[x](//evil.example)','[x](http://a.b)','[x](data:text/html,1)','[x](/\\evil.example)'])
    assert.deepEqual(parseInline(unsafe),[{text:unsafe}])
})

test('publication: hidden, scheduled and replaced articles',()=>{
  const post={...defaultPosts[0],published_on:'2027-01-10'}
  assert.equal(isPublished(post,'2027-01-09'),false)
  assert.equal(isPublished(post,'2027-01-10'),true)
  assert.equal(isPublished({...post,active:false},'2027-01-10'),false)
  assert.match(today(),/^\d{4}-\d{2}-\d{2}$/)
  const merged=mergePosts([{...defaultPosts[1],active:false}])
  assert.equal(merged.length,defaultPosts.length)
  assert.equal(merged.find(item=>item.slug===defaultPosts[1].slug).active,false)
  assert.deepEqual(postLanguages({...post,title:{...post.title,ar:''}}),['fr','en'])
  assert.equal(hasLanguage({...post,body:{...post.body,en:' '}},'en'),false)
})

test('built-in articles are complete in three languages, with existing photos and store links',()=>{
  const allowed=/^\/(size-guide|pages\/returns|product\/(noir|marron|gris|olive|beige))$/,slugs=defaultPosts.map(post=>'/blog/'+post.slug)
  assert.equal(new Set(defaultPosts.map(post=>post.slug)).size,defaultPosts.length)
  for(const post of defaultPosts){
    assert.match(post.slug,blogSlug)
    assert.deepEqual(postLanguages(post),['fr','ar','en'])
    assert.ok(existsSync(new URL('../public'+post.image,import.meta.url)),post.image)
    for(const lang of ['fr','ar','en']){
      assert.ok(post.title[lang].length<=160&&post.excerpt[lang].length<=320&&post.excerpt[lang]&&post.image_alt[lang])
      const links=[...post.body[lang].matchAll(/\]\(([^)]+)\)/g)].map(match=>match[1])
      assert.ok(links.length&&links.every(link=>allowed.test(link)||slugs.includes(link)&&link!=='/blog/'+post.slug),post.slug+' '+lang)
    }
  }
})
