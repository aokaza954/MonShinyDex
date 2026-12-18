/* Run against a local static checkout: BASE_URL=http://127.0.0.1:8080 node --test tests/visual-game-sigles.spec.cjs */
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
test('Visuel: exact sigle, historical data, 16% Bingo icon, and PNG',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  await page.route(/raw\.githubusercontent\.com|accounts\.google\.com|cdn\.jsdelivr\.net/,route=>route.abort())
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8080')
  await page.waitForFunction(()=>typeof gameSigilPath==='function'&&typeof renderVisual==='function')
  await page.evaluate(()=>{
   visual.model='capture'
   visual.capture='sigil-test'
   visual.cardGame=''
   S.catches=[{id:'sigil-test',sp:25,game:'HeartGold / SoulSilver',nick:'Pika Test'}]
   // Render the actual controls/canvas while substituting a local sprite so the test stays offline.
   const load=loadVisualSprite
   loadVisualSprite=url=>load(url.startsWith('http')?'./icon-180.png':url)
   const host=document.createElement('main');host.id='visual-test';document.body.append(host);renderVisual(host)
  })
  const card=page.locator('#visual-test')
  await card.locator('[name=cardGame]').selectOption('HeartGold')
  await page.waitForFunction(()=>!document.querySelector('#visual-test #visualDownload').disabled)
  const check=await page.evaluate(async()=>{
   const single=await getVisualData()
   const sigil=single.sigil?.src
   const before=S.catches[0].game
   visual.cardGame=''
   const legacy=await getVisualData()
   const legacyGame=legacy.fields.find(([key])=>key==='game')[2]
   visual.cardGame='SoulSilver'
   const other=(await getVisualData()).sigil?.src
   const missing=await loadGameSigil('Pokémon GO')
   const png=document.querySelector('#visual-test canvas').toDataURL()
   let size=0
   const draw=drawGameSigil
   drawGameSigil=(ctx,img,x,y,s)=>{size=s;return draw(ctx,img,x,y,s)}
   const canvas=document.createElement('canvas')
   drawBingoVisual(canvas,{size:3,height:981,title:'Bingo',cells:[
    {owned:true,image:single.portrait,game:'HeartGold',sigil:single.sigil},
    {owned:true,image:single.portrait,game:legacyGame},
    ...Array.from({length:4},()=>({empty:true}))
   ]})
   return {sigil,other,before,legacyGame,legacySigil:legacy.sigil?.length,missing:!!missing,png:png.startsWith('data:image/png'),size}
  })
  assert.match(check.sigil,/HeartGold\.png$/)
  assert.match(check.other,/Soulsilver\.png$/)
  assert.equal(check.before,'HeartGold / SoulSilver')
  assert.equal(check.legacyGame,check.before)
  assert.equal(check.legacySigil,2)
  assert.equal(check.missing,false)
  assert.equal(check.png,true)
  assert.ok(Math.abs(check.size-(1000-36)/3*.16)<1e-8)
 }finally{await browser.close()}
})

test('Favoris : ordre Vitrine, version locale, transparence, taille et grille vide',async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}})
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(process.env.BASE_URL||'http://127.0.0.1:8080').origin?r.continue():r.abort())
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:8080')
  const result=await page.evaluate(async()=>{
   const load=loadVisualSprite
   loadVisualSprite=url=>load(url.startsWith('http')?'./icon-180.png':url)
   visual.model='favorites'
   S.catches=[1,2,3,4,5,6].map(sp=>({id:String(sp),sp,pin:true,favOrder:7-sp,game:'HeartGold / SoulSilver'}))
   visualVersions.set('6','SoulSilver')
   const data=await getVisualData(),canvas=document.createElement('canvas')
   drawVisualCard(canvas,data)
   const pixels=()=>canvas.getContext('2d').getImageData(0,0,1080,1080).data
   const before=pixels()
   visual.fields.game=false
   drawVisualCard(canvas,await getVisualData())
   const after=pixels()
   let changed=0
   for(let i=0;i<before.length;i+=4){
    if(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2])continue
    changed++
    const x=(i/4%1080-48)%336,y=(Math.floor(i/4/1080)-282)%368
    if(x<223||x>296||y<197||y>248)throw Error('Pixel hors zone du sigle')
   }
   const stored=S.catches[5].game
   S.catches=[]
   return [data.members.map(m=>m.versionKey).join(''),data.members[0].sigil.src.split('/').pop(),stored,changed>0,(await getVisualData()).ready]
  })
  assert.deepEqual(result,['654321','Soulsilver.png','HeartGold / SoulSilver',true,false])
 }finally{await browser.close()}
})
