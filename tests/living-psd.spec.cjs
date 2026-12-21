const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),fs=require('node:fs/promises'),path=require('node:path')
function inspectPsd(bytes){
 assert.equal(bytes.toString('ascii',0,4),'8BPS');assert.equal(bytes.readUInt16BE(4),1)
 const height=bytes.readUInt32BE(14),width=bytes.readUInt32BE(18)
 let at=26
 for(let i=0;i<2;i++)at+=4+bytes.readUInt32BE(at)
 const sectionEnd=at+4+bytes.readUInt32BE(at);at+=8
 const count=Math.abs(bytes.readInt16BE(at));at+=2
 const layers=[]
 for(let i=0;i<count;i++){
  const bounds=[0,4,8,12].map(o=>bytes.readInt32BE(at+o));at+=16
  const channels=bytes.readUInt16BE(at);at+=2
  const lengths=[]
  for(let j=0;j<channels;j++){lengths.push(bytes.readUInt32BE(at+2));at+=6}
  assert.equal(bytes.toString('ascii',at,at+8),'8BIMnorm');at+=12
  const extraEnd=at+4+bytes.readUInt32BE(at);at+=4
  for(let j=0;j<2;j++)at+=4+bytes.readUInt32BE(at)
  const name=bytes.toString('utf8',at+1,at+1+bytes[at]);at=extraEnd
  layers.push({name,bounds,lengths})
 }
 for(const layer of layers){
  for(const length of layer.lengths){
   assert.ok(length>=2);assert.ok([0,1].includes(bytes.readUInt16BE(at)));at+=length
  }
 }
 assert.ok(at<=sectionEnd)
 const compression=bytes.readUInt16BE(sectionEnd)
 assert.ok([0,1].includes(compression))
 return {width,height,layers}
}
test('Living Dex : PSD à cinq calques, PNG préservé, pages et affichage mobile',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await ctx.route('https://**',r=>r.abort())
  await ctx.route('https://raw.githubusercontent.com/PokeAPI/sprites/**',r=>r.fulfill({path:path.join(__dirname,'../icon-180.png'),contentType:'image/png',headers:{'access-control-allow-origin':'*'}}))
  // Expose an isolated fixture entry point in this test only; no server or account.
  await p.route('**/rivals.js?*',async r=>{
   const js=await fs.readFile(path.join(__dirname,'../rivals.js'),'utf8')
   await r.fulfill({contentType:'text/javascript',body:js.replace(/\}\)\(\)\s*$/, "window.testLivingExport=(duel)=>{profile.name='Alice';living.gens=[4];living.showMissing=true;openLivingExport(duel)};})()")})
  })
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  await p.evaluate(()=>{
   S.catches=[{id:'secret',sp:495,game:'Platine',nick:'Private'}]
   window.testLivingExport({name:'Bob',mine:[{pokemon:'Magnézone',game:'Platine'},{pokemon:'Togekiss',game:'Platine'}],other:[{pokemon:'Togekiss',game:'Platine'},{pokemon:'Scorvol',game:'Platine'}]})
  })
  const psd=p.locator('#livingExportPsd'),png=p.locator('#livingExportDownload'),select=p.locator('#livingExportPage')
  await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.equal(await select.locator('option').count(),2)
  assert.ok(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  const dl=async button=>{const [f]=await Promise.all([p.waitForEvent('download'),button.click()]);return {name:f.suggestedFilename(),bytes:await fs.readFile(await f.path())}}
  const file=await dl(psd);assert.equal(file.name,'MonShinyDex-Living-Dex-1.psd')
  const parsed=inspectPsd(file.bytes)
  assert.equal(parsed.width,1100);assert.equal(parsed.height,2079)
  assert.deepEqual(parsed.layers.map(l=>l.name),['Textes et compteurs','Sprites obtenus','Sprites manquants','Cadres et progression','Fond'])
  assert.deepEqual(parsed.layers.at(-1).bounds,[0,0,2079,1100])
  const pngFile=await dl(png);assert.equal(pngFile.name,'MonShinyDex-Living-Dex-1.png')
  assert.equal(pngFile.bytes.readUInt32BE(16),1100);assert.equal(pngFile.bytes.readUInt32BE(20),2079)
  await select.selectOption('1');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  const second=await dl(psd);assert.equal(second.name,'MonShinyDex-Living-Dex-2.psd')
  const page2=inspectPsd(second.bytes);assert.equal(page2.height,1727)
  assert.equal(page2.layers.length,5)
  assert.ok(page2.layers[1].bounds[2]-page2.layers[1].bounds[0]>1,'calque des sprites obtenus réel')
  assert.ok(page2.layers[2].bounds[2]-page2.layers[2].bounds[0]>1,'calque des sprites manquants réel')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
