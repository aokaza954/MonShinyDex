/* L'application s'ouvre depuis le cache ; la mise à jour est vérifiée après l'affichage */
const app='monshinydex-app-4'
const sprites='monshinydex-sprites'
const extras=['./manifest.webmanifest','./icon.svg','./icon-180.png','./icon-192.png','./icon-512.png']
const absolute=path=>new URL(path,self.registration.scope).href
let running

/* Télécharge la page et tout ce qu'elle charge, puis enregistre l'ensemble d'un bloc :
   on ne mélange jamais un ancien script avec une nouvelle page. */
async function refresh(){
 const get=async url=>{
  const response=await fetch(url,{cache:'no-cache'})
  if(!response.ok)throw Error(url)
  return response
 }
 const page=await get(absolute('./index.html'))
 const html=await page.clone().text()
 const assets=[...html.matchAll(/(?:src|href)="(\.\/[^"$]+\.(?:js|css)(?:\?[^"$]*)?)"/g)].map(m=>absolute(m[1]))
 const files=[[absolute('./index.html'),page],...await Promise.all([...assets,...extras.map(absolute)].map(async url=>[url,await get(url)]))]
 const cache=await caches.open(app)
 let changed=false
 for(const [url,response] of files){
  if(!/\.(html|js|css)(\?|$)/.test(url))continue
  const old=await cache.match(url)
  if(old&&await old.text()!==await response.clone().text())changed=true
 }
 for(const [url,response] of files)await cache.put(url,response)
 return changed
}
self.addEventListener('install',event=>event.waitUntil(refresh().then(()=>self.skipWaiting())))
/* Les anciens caches d'application sont supprimés, les sprites déjà vus sont conservés */
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const store=await caches.open(sprites)
 for(const key of await caches.keys()){
  if(key===app||key===sprites||!key.startsWith('monshinydex'))continue
  const old=await caches.open(key)
  for(const request of await old.keys())if(request.url.includes('/PokeAPI/sprites/'))await store.put(request,await old.match(request))
  await caches.delete(key)
 }
 await self.clients.claim()
})()))
self.addEventListener('message',event=>{
 if(event.data!=='check')return
 running||=refresh().catch(()=>false).finally(()=>{running=null})
 event.waitUntil(running.then(changed=>{if(changed)event.source.postMessage('update')}))
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET')return
 const image=url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/PokeAPI/sprites/')
 if(!image&&!url.href.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const cache=await caches.open(image?sprites:app)
  const page=request.mode==='navigate'&&[absolute('./'),absolute('./index.html')].includes(url.origin+url.pathname)
  const hit=await cache.match(page?absolute('./index.html'):request)
  if(hit)return hit
  const response=await fetch(request)
  if(image&&(response.ok||response.type==='opaque'))await cache.put(request,response.clone())
  return response
 })())
})
