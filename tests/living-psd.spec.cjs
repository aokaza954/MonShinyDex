const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),fs=require('node:fs/promises'),path=require('node:path')
// Decode PSD channels independently of the exporter, including PackBits rows.
function decodeChannel(bytes,offset,w,h,compression,lengths=null){
 const plane=Buffer.alloc(w*h)
 if(compression===0){bytes.copy(plane,0,offset,offset+plane.length);return plane}
 assert.equal(compression,1)
 if(!lengths){lengths=Array.from({length:h},(_,y)=>bytes.readUInt16BE(offset+y*2));offset+=h*2}
 for(let y=0;y<h;y++){
  const end=offset+lengths[y];let x=y*w
  while(offset<end){
   const code=bytes.readInt8(offset++)
   if(code>=0){const n=code+1;bytes.copy(plane,x,offset,offset+n);x+=n;offset+=n}
   else if(code!==-128){const n=1-code;plane.fill(bytes[offset++],x,x+n);x+=n}
  }
  assert.equal(x,(y+1)*w,'valid decoded scanline')
 }
 return plane
}
function assertLayerComposite(bytes,parsed,sectionEnd){
 const {width:w,height:h,layers}=parsed,area=w*h
 const actual=Buffer.alloc(area*4)
 // Photoshop displays the serialized stack from bottom to top.
 for(const l of layers){
  const [top,left,bottom,right]=l.bounds,lw=right-left,lh=bottom-top
  const p=l.planes
  for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){
   const src=y*lw+x,dst=((y+top)*w+x+left)*4,a=p[3][src]/255
   if(!a)continue
   const old=actual[dst+3]/255,out=a+old*(1-a)
   for(let c=0;c<3;c++)actual[dst+c]=Math.round((p[c][src]*a+actual[dst+c]*old*(1-a))/out)
   actual[dst+3]=Math.round(255*out)
  }
 }
 const compression=bytes.readUInt16BE(sectionEnd)
 let offset=sectionEnd+2
 const allLengths=compression===1?Array.from({length:4*h},(_,i)=>bytes.readUInt16BE(offset+i*2)):null
 if(allLengths)offset+=allLengths.length*2
 let total=0,bad=0
 for(let c=0;c<4;c++){
  const lengths=allLengths?.slice(c*h,(c+1)*h)
  const expected=decodeChannel(bytes,offset,w,h,compression,lengths)
  offset+=lengths?lengths.reduce((a,b)=>a+b,0):area
  for(let i=0;i<area;i++){const diff=Math.abs(expected[i]-actual[i*4+c]);total+=diff;if(diff>5)bad++}
 }
 assert.ok(total/(area*4)<0.35 && bad/(area*4)<0.002,'la pile de calques doit recomposer le PNG : erreur moyenne '+total/(area*4)+', pixels divergents '+bad)
}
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
  layer.planes=[]
  const [top,left,bottom,right]=layer.bounds
  for(const length of layer.lengths){
   assert.ok(length>=2);const compression=bytes.readUInt16BE(at);assert.ok([0,1].includes(compression))
   layer.planes.push(decodeChannel(bytes,at+2,right-left,bottom-top,compression))
   at+=length
  }
 }
 assert.ok(at<=sectionEnd)
 const compression=bytes.readUInt16BE(sectionEnd)
 assert.ok([0,1].includes(compression))
 const parsed={width,height,layers};assertLayerComposite(bytes,parsed,sectionEnd);return parsed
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
   await r.fulfill({contentType:'text/javascript',body:js.replace(/\}\)\(\)\s*$/, "window.testLivingLayout=livingExportLayout;window.testLivingExport=(duel)=>{profile.name='Alice';living.gens=[4];living.showMissing=true;openLivingExport(duel)};})()")})
  })
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  await p.evaluate(()=>{
   S.catches=[{id:'secret',sp:495,game:'Platine',nick:'Private'}]
   window.testLivingExport({name:'Bob',mine:[{pokemon:'Magnézone',game:'Platine'},{pokemon:'Togekiss',game:'Platine'}],other:[{pokemon:'Togekiss',game:'Platine'},{pokemon:'Scorvol',game:'Platine'}]})
  })
  const psd=p.locator('#livingExportPsd'),png=p.locator('#livingExportDownload'),select=p.locator('#livingExportPage')
  await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.equal(await select.locator('option').count(),3)
  assert.ok(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  const dl=async button=>{const [f]=await Promise.all([p.waitForEvent('download'),button.click()]);return {name:f.suggestedFilename(),bytes:await fs.readFile(await f.path())}}
  const file=await dl(psd);assert.equal(file.name,'MonShinyDex-Living-Dex-1.psd')
  const parsed=inspectPsd(file.bytes)
  assert.equal(parsed.width,1100);assert.equal(parsed.height,2079)
  assert.deepEqual(parsed.layers.map(l=>l.name),['Fond','Cadres et progression','Sprites obtenus','Textes et compteurs','Sprites manquants'])
  assert.deepEqual(parsed.layers[0].bounds,[0,0,2079,1100])
  const pngFile=await dl(png);assert.equal(pngFile.name,'MonShinyDex-Living-Dex-1.png')
  assert.equal(pngFile.bytes.readUInt32BE(16),1100);assert.equal(pngFile.bytes.readUInt32BE(20),2079)
  await select.selectOption('1');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  const second=await dl(psd);assert.equal(second.name,'MonShinyDex-Living-Dex-2.psd')
  const page2=inspectPsd(second.bytes);assert.equal(page2.height,1727)
  assert.equal(page2.layers.length,5)
  assert.ok(page2.layers[2].bounds[2]-page2.layers[2].bounds[0]>1,'calque des sprites obtenus réel')
  assert.ok(page2.layers[4].bounds[2]-page2.layers[4].bounds[0]>1,'calque des sprites manquants réel')
  await select.selectOption('all');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.match(await p.locator('#livingExportStatus').textContent(),/107 Pokémon/)
  const fullPng=await dl(png)
  assert.equal(fullPng.name,'MonShinyDex-Living-Dex-Integral.png')
  assert.equal(fullPng.bytes.readUInt32BE(16),1100);assert.equal(fullPng.bytes.readUInt32BE(20),3487)
  const fullPsd=await dl(psd);assert.equal(fullPsd.name,'MonShinyDex-Living-Dex-Integral.psd')
  const complete=inspectPsd(fullPsd.bytes);assert.equal(complete.height,3487);assert.equal(complete.width,1100)
  assert.deepEqual(complete.layers.map(l=>l.name),parsed.layers.map(l=>l.name))
  assert.ok(complete.layers[1].bounds[2]>3400,'les cartes de la deuxième page sont bien incluses')
  const large=await p.evaluate(()=>[121,1025,2000].map(n=>testLivingLayout(n,true)))
  for(const l of large){assert.ok(l.pixelWidth*l.pixelHeight<=5000000);assert.ok(l.pixelWidth<=4096&&l.pixelHeight<=4096)}
  await select.selectOption('0');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.equal((await dl(png)).name,'MonShinyDex-Living-Dex-1.png')
  const orientation=p.locator('#livingExportOrientation')
  assert.equal(await orientation.inputValue(),'portrait')
  await orientation.selectOption('landscape');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.equal(await select.locator('option').count(),2,'107 Pokémon tiennent sur une page paysage')
  assert.ok(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  const landscapePage=await dl(png)
  assert.equal(landscapePage.name,'MonShinyDex-Living-Dex-1-Paysage.png')
  assert.equal(landscapePage.bytes.readUInt32BE(16),2724);assert.equal(landscapePage.bytes.readUInt32BE(20),1716)
  await select.selectOption('all');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  const landscapePng=await dl(png)
  assert.equal(landscapePng.name,'MonShinyDex-Living-Dex-Integral-Paysage.png')
  assert.equal(landscapePng.bytes.readUInt32BE(16),2724);assert.equal(landscapePng.bytes.readUInt32BE(20),1716)
  const landscapePsd=await dl(psd);assert.equal(landscapePsd.name,'MonShinyDex-Living-Dex-Integral-Paysage.psd')
  const wide=inspectPsd(landscapePsd.bytes)
  assert.equal(wide.width,2724);assert.equal(wide.height,1716)
  assert.deepEqual(wide.layers.map(l=>l.name),parsed.layers.map(l=>l.name))
  assert.ok(wide.layers[1].bounds[2]>1650,'la dernière rangée est bien incluse')
  const layouts=await p.evaluate(()=>[108,109,251,1025,2000].map(n=>testLivingLayout(n,true,'landscape')))
  assert.equal(layouts[0].pixelWidth,2724);assert.equal(layouts[0].pixelHeight,1716)
  for(const l of layouts){assert.ok(l.pixelWidth*l.pixelHeight<=5000000);assert.ok(l.pixelWidth<=4096&&l.pixelHeight<=4096);assert.ok(l.pixelWidth>l.pixelHeight)}
  await orientation.selectOption('portrait');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.equal(await select.inputValue(),'all','le choix intégral est conservé')
  const back=await dl(png);assert.deepEqual(back.bytes,fullPng.bytes,'portrait intégral identique octet pour octet')
  await select.selectOption('0');await p.waitForFunction(()=>!document.querySelector('#livingExportPsd')?.disabled)
  assert.deepEqual((await dl(png)).bytes,pngFile.bytes,'portrait paginé identique octet pour octet')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})

test('Tous les modèles PSD : ordre Photoshop, pixels recomposés et silhouettes séparées',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const p=await b.newPage({serviceWorkers:'block'})
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  const baseNames=['Fond','Theme et cadre','Sprites Pokemon et Balls','Textes et compteurs']
  for(const model of ['capture','recap','favorites','team','bingo','annual','seasonal']){
   const encoded=await p.evaluate(async model=>{
    visual.model=model;visual.transparent=false
    const img=await loadVisualSprite('./icon-180.png'),canvas=document.createElement('canvas')
    const record={sp:25,game:'HeartGold',nick:'Test',date:'2025-12-01',n:100}
    let data={title:'Test',portrait:img,fields:[['game','Jeu','HeartGold']]}
    if(model==='recap')data.recap={count:'100',time:'10 min',phase:1,rows:[]}
    if(model==='favorites')data={favorites:true,members:[{sprite:img,label:'Test',count:100,game:'HeartGold'}]}
    if(model==='team')data={title:'Objectif',detail:'1 / 2 shiny',members:[{capture:record,image:img,label:'Test'},{target:26,image:img,label:'Manquant'}]}
    if(model==='bingo')data={bingo:true,size:3,height:981,title:'Bingo',cells:[{owned:true,image:img},{owned:false,image:img},...Array.from({length:4},()=>({empty:true}))]}
    if(model==='annual'||model==='seasonal')data={annual:true,title:'Bilan',period:'2025',season:model==='seasonal'?'winter':'',captures:1,species:1,heroImage:img,fields:{count:true,game:false,time:false},total:100,longest:record,shortest:record,longImage:img}
    drawVisualCard(canvas,data)
    const blob=await exportVisualPsd(canvas,data)
    return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})
   },model)
   const doc=inspectPsd(Buffer.from(encoded,'base64')),missing=['team','bingo'].includes(model)
   assert.deepEqual(doc.layers.map(l=>l.name),missing?[...baseNames,'Sprites manquants']:baseNames,model)
   if(missing)assert.ok(doc.layers.at(-1).planes[3].some(x=>x>0),model+' a un vrai calque de silhouettes')
  }
 }finally{await b.close()}
})
