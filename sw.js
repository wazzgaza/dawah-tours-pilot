const VERSION = 'tours-pilot-v011';
const CACHE = `${VERSION}:${self.registration.scope}`;
const SHELL = ['./','./index.html','./app.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const scope=new URL(self.registration.scope);
  const entries=await Promise.all(SHELL.map(async path=>{
    const key=new URL(path,scope), versioned=new URL(key);
    versioned.searchParams.set('release',VERSION);
    const response=await fetch(versioned,{cache:'reload'});
    if(!response.ok)throw Error('Could not cache the current release');
    return [key,response];
  }));
  const cache=await caches.open(CACHE);
  await Promise.all(entries.map(([key,response])=>cache.put(key,response)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith('tours-pilot-') && k.endsWith(':'+self.registration.scope) && k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request; const url=new URL(req.url); const scope=new URL(self.registration.scope);
  if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(req.mode==='navigate'){
    event.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(p=>p||fetch(req)));return;
  }
  if(SHELL.some(p=>new URL(p,scope).pathname===url.pathname)){
    event.respondWith(caches.open(CACHE).then(c=>c.match(req,{ignoreSearch:true})).then(p=>p||fetch(req)));
  }
});
