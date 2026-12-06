'use strict';
const BASE=new URL('./',self.location.href);
const scoped=path=>new URL(path,BASE).pathname;
const CACHE='primordial-reader-v3-'+BASE.pathname;
const SHELL=['/index.html','/ancient.html','/direct.html','/etc.html','/style/reader.css','/script/reader.js','/script/alerts-pwa.js','/script/site-links.js','/style/alerts-pwa.css','/media/starry-void.svg','/icons/icon-192.png','/icons/icon-512.png','/manifest.webmanifest','/offline.html'].map(path=>scoped('.'+path));
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k==='primordial-reader-v1'||k==='primordial-reader-v2-'+BASE.pathname||k.startsWith('primordial-reader-v3-'+BASE.pathname))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  // Never cache the submission form, passwords, writes, or large media downloads.
  if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('range')||!SHELL.includes(url.pathname)&&url.pathname!==scoped('./alerts.json'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE),key=url.pathname;
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
    try{
      const response=await fetch(request,{signal:controller.signal});
      if(response.ok){event.waitUntil(cache.put(key,response.clone()).catch(()=>{}));return response;}
      if(response.status<500)return response;
      throw new Error('Server unavailable');
    }catch{
      const saved=await cache.match(key);if(saved)return saved;
      if(key===scoped('./alerts.json'))return new Response(JSON.stringify({version:1,alerts:[]}),{headers:{'Content-Type':'application/json'}});
      if(request.mode==='navigate')return await cache.match(scoped('./offline.html'));
      return Response.error();
    }finally{clearTimeout(timeout);}
  })());
});
