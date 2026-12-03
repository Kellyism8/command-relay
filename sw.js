'use strict';
const CACHE='command-relay-shell-1.6.1',PREFIX='command-relay-shell-',ROOT=new URL('./',self.location.href).href,INDEX=new URL('index.html',ROOT).href;
const assets=['manifest.webmanifest','servo-icon.png'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const c=await caches.open(CACHE);const res=await fetch(INDEX,{cache:'reload'});if(!res.ok||!(await res.clone().text()).includes('name="relay-build" content="1.6.1"'))throw Error('Deployment not ready');await c.put(INDEX,res);await c.addAll(assets);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k)})()));
self.addEventListener('fetch',event=>{const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin)return;
if(req.mode==='navigate'&&(u.pathname===new URL(ROOT).pathname||u.pathname===new URL(INDEX).pathname)){event.respondWith((async()=>{try{const res=await fetch(req,{cache:'no-store'});if(!res.ok)throw Error('Network unavailable');const html=await res.clone().text();if(html.includes('name="relay-build"')){try{await (await caches.open(CACHE)).put(INDEX,res.clone())}catch{}}return res}catch{const cached=await (await caches.open(CACHE)).match(INDEX);return cached||new Response('Command Relay needs an initial online load.',{status:503})}})());return}
if(assets.includes(u.href))event.respondWith((async()=>{try{const res=await fetch(req);if(res.ok)return res}catch{}return (await caches.open(CACHE)).match(req)||new Response('',{status:503})})());
});
self.addEventListener('message',event=>{if(event.data?.type==='VOX_VERSION'&&event.ports[0])event.ports[0].postMessage({vox:1})});
self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    // This release accepts only the fixed manual-test payload. Never expose arbitrary text or URLs.
    let payload=null;try{payload=event.data?.json()}catch{}
    const valid=payload?.tag==='vox-test'&&payload?.title==='VOX RELAY';
    await self.registration.showNotification('VOX RELAY',{body:valid?'Test transmission received.':'Transmission received. Open Command Relay.',tag:'vox-test',icon:new URL('servo-icon.png',ROOT).href,data:{url:ROOT}});
  })());
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of windows){const url=new URL(client.url);if(url.origin===self.location.origin&&(url.pathname===new URL(ROOT).pathname||url.pathname===new URL(INDEX).pathname)){await client.focus();return}}
    await self.clients.openWindow(ROOT);
  })());
});
