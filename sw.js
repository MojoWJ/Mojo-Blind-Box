const CACHE='mojo-blind-box-images-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope)||request.headers.has('range')||!url.pathname.endsWith('.webp'))return;
 event.respondWith((async()=>{
  try{const cached=await caches.match(request,{cacheName:CACHE});if(cached)return cached;}catch{}
  const response=await fetch(request);
  if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{}));}
  return response;
 })());
});
