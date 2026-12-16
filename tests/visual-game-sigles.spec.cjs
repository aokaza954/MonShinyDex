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
   return {sigil,other,before,legacyGame,legacySigil:!!legacy.sigil,missing:!!missing,png:png.startsWith('data:image/png'),size}
  })
  assert.match(check.sigil,/HeartGold\.png$/)
  assert.match(check.other,/Soulsilver\.png$/)
  assert.equal(check.before,'HeartGold / SoulSilver')
  assert.equal(check.legacyGame,check.before)
  assert.equal(check.legacySigil,false)
  assert.equal(check.missing,false)
  assert.equal(check.png,true)
  assert.ok(Math.abs(check.size-(1000-36)/3*.16)<1e-8)
 }finally{await browser.close()}
})
