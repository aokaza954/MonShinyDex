const {test}=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url=process.env.BASE_URL
const opts={skip:!url,timeout:80000}
const specimen=(id,sp,form,extra={})=>({id,sp,form,nick:id,game:'HeartGold',...extra})
const k1=specimen('KantoUn',101,''), k2=specimen('KantoDeux',101,'Standard'), h1=specimen('HisuiUn',101,'Hisui')
const tile=(p,title)=>p.locator('#grid .tile').filter({has:p.locator('.dex-form-label',{hasText:title})})
async function run(size,catches,callback,{spoil=false,sw=false}={}){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 const errors=[]
 try{
  const c=await b.newContext({viewport:{width:size,height:850},isMobile:size<500,hasTouch:size<500,serviceWorkers:sw?'allow':'block'})
  const p=await c.newPage()
  p.on('pageerror',e=>errors.push(String(e)))
  if(!sw)await p.route('https://**',r=>r.abort())
  await p.addInitScript(data=>{
   if(!localStorage.getItem('monshinydex.v1')){
    localStorage.setItem('monshinydex.v1',JSON.stringify(data))
    localStorage.setItem('monshinydex.v1.patchnotes','9999')
   }
  },{catches,hunts:[{id:'hunt',sp:155,n:91,game:'HeartGold / SoulSilver'}],wish:[],spoil})
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await p.locator('#dexFormView').waitFor()
  await callback(p,c)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
async function split(p){await p.locator('#dexFormView').selectOption('split')}
async function filters(p){const box=p.locator('#dexFilters'); if(!await box.evaluate(el=>el.open))await box.locator(':scope > summary').click()}
const stored=p=>p.evaluate(()=>localStorage.getItem('monshinydex.v1'))

for(const width of [1440,390])test('Pokédex par forme : Électrode, fiche, filtres et conservation ('+width+' px)',opts,async()=>{
 const personal=width===390?[k1,h1]:[k1,k2,h1]
 await run(width,personal,async p=>{
  const before=await stored(p),snap=await p.evaluate(()=>JSON.stringify([S.catches,S.hunts]))
  const q=p.locator('#q')
  assert.equal(await p.locator('#dexFormView').inputValue(),'grouped')
  await q.fill('Électrode')
  const grid=p.locator('#grid .tile')
  assert.equal(await grid.count(),1)
  assert.match(await grid.textContent(),new RegExp('×'+personal.length))
  await split(p)
  assert.equal(await grid.count(),2)
  const k=tile(p,'Kanto'),h=tile(p,'Hisui')
  assert.equal(await k.locator('.spark').innerText(),'×'+(personal.length-1))
  assert.equal(await h.locator('.spark').innerText(),'×1')
  for(const entry of [k,h]){
   await entry.scrollIntoViewIfNeeded()
   const num=await entry.locator('small').boundingBox(),name=await entry.locator('strong').boundingBox(),label=await entry.locator('.dex-form-label').boundingBox()
   assert.ok(label.y>=name.y+name.height-1&&label.y>num.y+num.height,'Le libellé de forme doit se trouver sous le nom, loin du numéro')
  }
  assert.deepEqual(await k.locator('[data-type]').allTextContents(),['Électrik'])
  assert.deepEqual(await h.locator('[data-type]').allTextContents(),['Électrik','Plante'])
  assert.match(await k.locator('img').getAttribute('src'),/shiny\/101\.png$/)
  assert.match(await h.locator('img').getAttribute('src'),/shiny\/10232\.png$/)
  await h.click()
  const modal=p.locator('dialog[open]')
  assert.match(await modal.innerText(),/HisuiUn/)
  assert.doesNotMatch(await modal.innerText(),/KantoUn|KantoDeux/)
  await modal.locator('[data-a="new"]').click()
  assert.equal(await modal.locator('[name=form]').inputValue(),'Hisui')
  await p.keyboard.press('Escape')
  await filters(p)
  await p.locator('#dexRegion').selectOption('Hisui')
  assert.equal(await grid.count(),1)
  await p.locator('#dexRegion').selectOption('')
  await p.locator('[data-f=type]').selectOption('Plante')
  assert.equal(await grid.count(),1)
  assert.match(await grid.textContent(),/Hisui/)
  await p.locator('#resetFilters').click()
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1))
  await p.reload({waitUntil:'domcontentloaded'})
  assert.equal(await p.locator('#dexFormView').inputValue(),'split')
  await p.locator('#dexFormView').selectOption('grouped')
  await q.fill('101')
  assert.equal(await grid.count(),1)
  assert.match(await grid.textContent(),new RegExp('×'+personal.length))
  assert.equal(await stored(p),before)
  assert.equal(await p.evaluate(()=>JSON.stringify([S.catches,S.hunts])),snap)
 })
})

test('Un seul Électrode : forme manquante, anti-spoil, recherche et filtres sans fuite',opts,async()=>{
 for(const masked of [false,true])await run(390,[k1],async p=>{
  await split(p)
  await p.locator('#q').fill('101')
  const miss=p.locator('#grid .tile.miss')
  assert.equal(await miss.count(),1)
  assert.equal(await miss.locator('.spark').count(),0)
  assert.match(await miss.textContent(),masked?/\?\?\?/:/Hisui/)
  if(masked){
   assert.equal(await miss.locator('.dex-form-label,img,[data-type]').count(),0)
   await miss.click()
   assert.doesNotMatch(await p.locator('dialog[open]').innerText(),/Hisui|Plante/i)
   await p.keyboard.press('Escape')
  }
  await filters(p)
  await p.locator('[data-f=st]').selectOption('miss')
  assert.equal(await p.locator('#grid .tile').count(),1)
  await p.locator('[data-f=type]').selectOption('Plante')
  assert.equal(await p.locator('#grid .tile').count(),masked?0:1)
  await p.locator('[data-f=type]').selectOption('')
  await p.locator('#q').fill('electrode hisui')
  assert.equal(await p.locator('#grid .tile').count(),masked?0:1)
 },{spoil:masked})
})

test('Shiny Dex : forme historique inconnue et donnée personnalisée non réécrites',opts,async()=>{
 await run(1440,[specimen('Evolution',101,'Hisui',{pastSpecies:[100]}),specimen('Inconnu',201,'')],async p=>{
  await split(p)
  await p.locator('#q').fill('100')
  assert.equal(await p.locator('#grid .tile.got').count(),0)
  await filters(p); await p.locator('#dexMode').selectOption('shiny')
  const tracked=p.locator('#grid .tile.got')
  assert.equal(await tracked.count(),1)
  assert.match(await tracked.textContent(),/Forme non renseignée/)
  assert.equal(await p.locator('#grid .tile.miss').count(),2)
  await tracked.click()
  assert.match(await p.locator('dialog[open]').innerText(),/Exemplaires ayant évolué/)
  await p.keyboard.press('Escape')
  await p.locator('#q').fill('201')
  assert.equal(await tracked.count(),1)
  assert.match(await tracked.textContent(),/Forme non renseignée/)
  assert.equal(await p.locator('#grid .tile.miss').count(),28)
 })
})

test('PWA : préférence et module de formes toujours utilisables après rechargement hors ligne',opts,async()=>{
 await run(390,[k1,h1],async(p,c)=>{
  await split(p)
  await p.evaluate(()=>navigator.serviceWorker.ready)
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
  assert.ok(await p.evaluate(async()=>!!await caches.match(new URL('./dex-forms.js',location.href))))
  await c.setOffline(true)
  await p.reload({waitUntil:'domcontentloaded'})
  assert.equal(await p.locator('#dexFormView').inputValue(),'split')
  await p.locator('#q').fill('101')
  assert.equal(await p.locator('#grid .tile.got').count(),2)
  await tile(p,'Hisui').click()
  assert.match(await p.locator('dialog[open]').innerText(),/HisuiUn/)
 },{sw:true})
})
