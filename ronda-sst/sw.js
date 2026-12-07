'use strict';
const CACHE='ronda-sst-shell-v1';
const scope=self.registration.scope;
const urls=['./','./index.html','./style.css','./app.js'].map(s=>new URL(s,scope).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ronda-sst-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||!url.href.startsWith(scope))return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(CACHE)).match(new URL('./index.html',scope).href)));
  }else if(urls.includes(url.href)){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(CACHE)).match(url.href)));
  }
});
