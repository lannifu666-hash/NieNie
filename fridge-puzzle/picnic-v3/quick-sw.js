const cacheName='fridge-picnic-3'
const entry=new URL('index.html',self.registration.scope)
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==entry.origin||url.pathname!==entry.pathname||url.search!=='?v=picnic3'||e.request.method!=='GET')return
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName).catch(()=>null)
  const saved=cache&&await cache.match(e.request)
  if(saved)return saved
  const response=await fetch(e.request)
  if(cache&&response.ok&&response.headers.get('content-type')?.includes('text/html'))await cache.put(e.request,response.clone()).catch(()=>{})
  return response
 })())
})
