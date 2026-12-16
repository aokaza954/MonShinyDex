const sprites='monshinydex-sprites'
const metadata='monshinydex-metadata'
const prefix='monshinydex-release-'
const absolute=path=>new URL(path,self.registration.scope).href
const manifest=absolute('./version.json')
let running
let active

async function activeVersion(){
 if(active)return active
 const response=await (await caches.open(metadata)).match(manifest)
 return response?response.text():null
}
async function digest(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
}
async function get(url){
 const response=await fetch(url,{cache:'no-store'})
 if(!response.ok)throw Error(url)
 return response
}
async function refresh(){
 const data=await (await get(manifest)).arrayBuffer()
 const version=prefix+await digest(data)
 const previous=await activeVersion()
 if(previous===version&&await caches.has(version)){
  active=version
  return false
 }
 const files=JSON.parse(new TextDecoder().decode(data))
 if(!files['./index.html']||!files['./save-worker.js']||!files['./psd-worker.js'])throw Error('Manifeste incomplet')
 // Vérifier chaque ressource avant de publier le pointeur de version.
 const entries=await Promise.all(Object.entries(files).map(async ([path,expected])=>{
  const url=absolute(path)
  if(!url.startsWith(self.registration.scope))throw Error(path)
  const response=await get(url)
  if(await digest(await response.clone().arrayBuffer())!==expected)throw Error(path)
  return [url,response]
 }))
 const next=await caches.open(version)
 try{
  for(const [url,response] of entries)await next.put(url,response)
  const meta=await caches.open(metadata)
  await meta.put(manifest,new Response(version))
  active=version
 }catch(error){
  await caches.delete(version)
  throw error
 }
 // Conserver la version précédente pour les lectures en vol.
 for(const key of await caches.keys()){
  if(key.startsWith(prefix)&&key!==previous&&key!==version)await caches.delete(key)
 }
 return true
}
function check(){
 running||=refresh().finally(()=>{running=null})
 return running
}
self.addEventListener('install',event=>event.waitUntil(check().then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const store=await caches.open(sprites)
 const keys=await caches.keys()
 for(const key of keys){
  if(!key.startsWith('monshinydex-app-'))continue
  const old=await caches.open(key)
  for(const request of await old.keys()){
   if(request.url.includes('/PokeAPI/sprites/'))await store.put(request,await old.match(request))
  }
  await caches.delete(key)
 }
 await self.clients.claim()
 if(keys.some(key=>key.startsWith('monshinydex-app-')))await announce()
})()))
async function announce(){
 for(const client of await self.clients.matchAll({type:'window'}))client.postMessage('update')
}
self.addEventListener('message',event=>{
 if(event.data!=='check')return
 event.waitUntil(check().then(changed=>changed&&announce()).catch(()=>false))
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 if(request.method!=='GET')return
 const image=url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith('/PokeAPI/sprites/')
 if(!image&&!url.href.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const current=image?sprites:await activeVersion()
  if(!current)return fetch(request)
  const cache=await caches.open(current)
  const page=request.mode==='navigate'&&[absolute('./'),absolute('./index.html')].includes(url.origin+url.pathname)
  const hit=await cache.match(page?absolute('./index.html'):request)
  if(hit)return hit
  const response=await fetch(request)
  if(image&&(response.ok||response.type==='opaque'))await cache.put(request,response.clone())
  return response
 })())
})
