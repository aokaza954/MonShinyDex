const version='monshinydex-2'
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(['./','./index.html','./dex.js?v=objectifs-1','./rivals.js','./dex.css?v=objectifs-1','./manifest.webmanifest','./icon.svg']))))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET')return
 const image=url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/PokeAPI/sprites/')
 if(!image&&!url.href.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(request)
  if(image&&hit)return hit
  try{
   const response=await fetch(image?request:new Request(request,{cache:'reload'}))
   if(response.ok||response.type==='opaque')await cache.put(request,response.clone())
   return response
  }catch{return hit||Response.error()}
 })())
})
