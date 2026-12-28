// Only take responsibility for this game's static assets in its own directory.
const version='shigua64-v1';
const files=['./','./index.html','./style.css','./icon.svg','./gua.js','./app.js','./shanshui.jpg'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('shigua64-v')&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.includes(e.request.url))return;
 e.respondWith((async()=>{
  const cache=await caches.open(version);
  const hit=await cache.match(e.request);
  return hit||fetch(e.request);
 })());
});
