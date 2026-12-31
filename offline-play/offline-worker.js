const CACHE='fw-offline-play-v20261231-1';
const files=['index.html','FORM-PARKING-OFFLINE.html','FORM-PARKING-EDITOR-OFFLINE.html','GRID-OFFLINE.html','FORM-LAW-OFFLINE.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const scope=new URL(self.registration.scope);
const urls=files.map(p=>new URL(p,scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(urls.map(u=>new Request(u,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('fw-offline-play-')&&key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const url=new URL(e.request.url);url.search='';url.hash='';if(url.href===scope.href)url.href=new URL('index.html',scope).href;if(!urls.includes(url.href))return;e.respondWith((async()=>{const cache=await caches.open(CACHE);const hit=await cache.match(url.href);return hit||fetch(e.request)})())});
