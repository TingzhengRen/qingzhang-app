// Keep only the static app shell. Do not intercept uploads, backups or OCR.
const CACHE='qingzhang-shell-v15';
const root=self.registration.scope;
const page=new URL('index.html',root).href;
const files=['manifest.webmanifest','icon.png'].map(name=>new URL(name,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([page,...files].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('qingzhang-shell-')&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;
  const path=url.origin+url.pathname;
  if(req.mode==='navigate'&&(path===root||path===page)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const res=await fetch(req,{cache:'no-cache'});
        if(res.ok&&!res.redirected){
          try{await cache.put(page,res.clone());}catch{}
          return res;
        }
        return (await cache.match(page))||res;
      }catch{return (await cache.match(page))||Response.error();}
    })());
  }else if(files.includes(path)){
    event.respondWith(caches.open(CACHE).then(async c=>(await c.match(path))||fetch(req)));
  }
});
