// MIPS STORE has no service worker. If an older version of the site installed one under this URL,
// this replacement clears its caches and removes itself so visitors always get the current store.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())await caches.delete(key)
    await self.registration.unregister()
    for(const client of await self.clients.matchAll({type:'window'}))client.navigate(client.url)
  })())
})
