const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
for(const width of [320,390,1280])test('Suggestions capture, shasse, SAV '+width,{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const p=await b.newPage({viewport:{width,height:844},serviceWorkers:'block'})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  const open=(sp,game,form='',place='',ability='')=>p.evaluate(c=>catchForm(c),{id:'demo',sp,game,form,place,ability})
  await open(2,'HeartGold')
  const dlg=p.locator('dialog[open]'),place=dlg.locator('[name=place]'),picker=dlg.locator('[data-ability-picker]')
  await place.fill('To')
  assert.ok(await dlg.getByRole('option',{name:'Tour Chétiflor',exact:true}).count())
  assert.ok(await dlg.getByRole('option',{name:'Tour Carillon',exact:true}).count())
  assert.equal(await dlg.getByRole('option',{name:'Tour Perdue',exact:true}).count(),0)
  assert.deepEqual(await picker.locator('option').allTextContents(),['—','Engrais','Autre talent…'])
  await place.fill('tour chetiflor')
  await place.press('ArrowDown');await place.press('Enter')
  assert.equal(await place.inputValue(),'Tour Chétiflor')
  await picker.selectOption('Engrais')
  await dlg.locator('[name=game]').selectOption('Noir')
  assert.equal(await place.inputValue(),'Tour Chétiflor')
  assert.equal(await picker.inputValue(),'Engrais')
  assert.ok((await picker.locator('option').allTextContents()).includes('Chlorophylle · Talent caché'))
  await picker.selectOption('__manual__')
  await dlg.locator('[data-ability-custom]').fill('Talent historique')
  await dlg.locator('[name=game]').selectOption('Platine')
  assert.equal(await dlg.locator('[name=ability]').inputValue(),'Talent historique')
  assert.equal(await dlg.locator('[data-ability-custom]').inputValue(),'Talent historique')
  assert.equal(await p.evaluate(()=>document.querySelector('#dlg')?dlg.scrollWidth<=dlg.clientWidth+1:document.querySelector('dialog[open]').scrollWidth<=document.querySelector('dialog[open]').clientWidth+1),true)
  await open(101,'Écarlate','Hisui')
  assert.ok((await picker.locator('option').allTextContents()).includes('Statik'))
  await open(2,'HeartGold / SoulSilver')
  await place.fill('tour carillon');assert.equal(await dlg.getByRole('option',{name:'Tour Carillon',exact:true}).count(),1)
  await open(2,'Légendes Arceus','','','Ancien talent')
  assert.equal(await dlg.locator('[name=ability]').inputValue(),'Ancien talent')
  assert.equal(await picker.locator('option').count(),2)
  await p.evaluate(()=>{S.hunts=[];S.catches=[{id:'test',sp:2,game:'Platine',place:'Lieu privé'}];huntForm(2,null,'HeartGold')})
  await place.fill('Lieu privé')
  assert.equal(await dlg.getByRole('option',{name:'Lieu privé',exact:true}).count(),0)
  await place.fill('To');assert.ok(await dlg.getByRole('option',{name:'Tour Chétiflor',exact:true}).count())
  await p.evaluate(()=>{S.catches=[];proposeShinies([{sp:2,game:'HeartGold',shiny:true,sig:'a:1:0',ability:'Engrais',place:'Tour Chétiflor'}])})
  await dlg.locator('details summary').first().click()
  assert.equal(await dlg.locator('[name=ability0]').inputValue(),'Engrais')
  assert.equal(await dlg.locator('[name=place0]').inputValue(),'Tour Chétiflor')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
test('Coverage catalogue and historical tables',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{const p=await b.newPage();await p.route('https://**',r=>r.abort());await p.goto(process.env.BASE_URL)
 const result=await p.evaluate(()=>({missing:GAMES.filter(g=>!(g in captureReferenceData.games)),empty:GAMES.filter(g=>!captureReferenceData.places[g]?.length),hg:referenceAbilities(2,'','HeartGold'),gen1:referenceAbilities(2,'','Rouge'),wrong:referencePlaces('Noir','Repaire Team Flare'),city:referencePlaces('Blanc','Ville Noire'),old:referencePlaces('Diamant','Monde Distorsion')}))
 assert.deepEqual(result.missing,[]);assert.deepEqual(result.empty,['Pokémon GO','Autre']);assert.deepEqual(result.hg,[{name:'Engrais',hidden:false}]);assert.deepEqual(result.gen1,[]);assert.deepEqual(result.wrong,[]);assert.deepEqual(result.city,[]);assert.deepEqual(result.old,[])
 }finally{await b.close()}
})
test('PWA offline: persist a capture after reloading',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const c=await b.newContext(),p=await c.newPage()
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  await p.evaluate(()=>navigator.serviceWorker.ready)
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  await c.setOffline(true)
  await p.reload()
  await p.evaluate(()=>catchForm({id:'offline',sp:2,game:'HeartGold',date:'2026-12-24'}))
  const dlg=p.locator('dialog[open]')
  await dlg.locator('[name=place]').fill('Tour Ché')
  await dlg.getByRole('option',{name:'Tour Chétiflor',exact:true}).click()
  await dlg.locator('[data-ability-picker]').selectOption('Engrais')
  await dlg.getByRole('button',{name:'Enregistrer',exact:true}).click()
  await p.reload()
  const capture=await p.evaluate(()=>S.catches.find(x=>x.id==='offline'))
  assert.equal(capture.place,'Tour Chétiflor');assert.equal(capture.ability,'Engrais')
 }finally{await b.close()}
})
test('Phase 2: aliases scoped by version, historic captures and DLC',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  const data=await p.evaluate(()=>{
   const r=(game,q,h=[])=>referencePlaces(game,q,h)
   const errors=[]
   for(const [g,places] of Object.entries(captureReferenceData.places)){
    if(new Set(places.map(referenceFold)).size!==places.length)errors.push(g+' duplicate')
    for(const [alias,target] of Object.entries(captureReferenceData.placeAliases[g]||{})){
     if(!places.includes(target)||!r(g,alias).includes(target))errors.push(g+' '+alias)
    }
    if(g.endsWith(' (CV)')&&JSON.stringify(places)!==JSON.stringify(captureReferenceData.places[g.slice(0,-5)]))errors.push(g+' CV')
   }
   return {errors,or:r('Or','tour carillon'),hg:r('HeartGold','tour ferraille'),cv:r('Cristal (CV)','tour carillon'),
    hist:r('Or','tour',[{game:'Or',place:'Tour Carillon'},{game:'HeartGold',place:'Tour Carillon'}]),
    dp:r('Diamant','grotte des egares'),bd:r('Diamant Étincelant','grotte reveche'),
    crystal:r('Cristal','tour de combat'),gold:r('Or','tour de combat'),emerald:r('Émeraude','tour de combat'),
    bw:r('Noir',"Manoir de l'Étrange"),sequel:r('Noir 2',"Manoir de l'Étrange"),
    dlc:r('Écarlate','lac cristallin'),gyms:r('HeartGold','arène de mauville'),mountain:r('Or','mont argent'),
    history:r('HeartGold','lieu unique',[{game:'Platine',place:'Lieu unique'}])}
  })
  assert.deepEqual(data.errors,[])
  assert.deepEqual(data.or,['Tour Ferraille']);assert.deepEqual(data.hg,['Tour Carillon']);assert.deepEqual(data.cv,['Tour Ferraille'])
  assert.ok(data.hist.includes('Tour Ferraille'));assert.ok(!data.hist.includes('Tour Carillon'))
  assert.deepEqual(data.dp,['Grotte Revêche']);assert.deepEqual(data.bd,['Grotte des Égarés'])
  assert.deepEqual(data.crystal,['Tour de Combat']);assert.deepEqual(data.gold,[]);assert.deepEqual(data.emerald,['Tour de Combat'])
  assert.deepEqual(data.bw,[]);assert.deepEqual(data.sequel,["Manoir de l'Étrange"])
  assert.deepEqual(data.dlc,['Lac Cristallin']);assert.deepEqual(data.gyms,['Arène de Mauville'])
  assert.deepEqual(data.mountain,['Mont Argent']);assert.deepEqual(data.history,[])
  await p.evaluate(()=>catchForm({id:'historic',sp:2,game:'Or',place:'Tour Carillon'}))
  const dlg=p.locator('dialog[open]'),place=dlg.locator('[name=place]')
  assert.equal(await place.inputValue(),'Tour Carillon')
  await place.click()
  await dlg.getByRole('option',{name:'Tour Ferraille',exact:true}).click()
  assert.equal(await place.inputValue(),'Tour Ferraille')
 }finally{await b.close()}
})
