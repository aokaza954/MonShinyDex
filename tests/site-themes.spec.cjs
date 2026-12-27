const {test}=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

for(const width of [390,1440])test('Thèmes du site : toutes les palettes, surfaces et persistance · '+width,{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const c=await b.newContext({viewport:{width,height:900},serviceWorkers:'block'})
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>{
   localStorage.setItem('monshinydex.v1.patchnotes','9999')
   if(!localStorage.getItem('monshinydex.v1'))localStorage.setItem('monshinydex.v1',JSON.stringify({
    catches:[{id:'one',sp:1,game:'HeartGold',pin:true},{id:'two',sp:4,game:'HeartGold'}],
    hunts:[],wish:[],albums:[{title:'Test',ids:[1,2],game:'',team:false}],spoil:false
   }))
  })
  await p.goto(process.env.BASE_URL)
  const data=await p.evaluate(()=>{
   const themes=Object.keys(sitePalettes),images={},vitrines={},goals={},colors={}
   const style=(q,prop)=>getComputedStyle(document.querySelector(q))[prop]
   const normal=(v)=>{const probe=document.createElement('span');probe.style.color=v;document.body.append(probe);const value=getComputedStyle(probe).color;probe.remove();return value}
   const switchTab=id=>{tab=id;render()}
   const before=JSON.stringify(visual)
   for(const id of themes){
    setSiteTheme(id);switchTab('dex')
    const gold=normal('var(--gold)')
    images[id]=['#prog','.team','#grid .tile.miss','#grid .tile.got'].map(q=>style(q,'backgroundImage'))
    colors[id]={gold,card:normal('var(--card)'),border:style('#grid .tile.got','borderTopColor'),type:style('#grid .tile.miss .types [data-type]','color'),txt:normal('var(--txt)')}
    switchTab('vit')
    vitrines[id]=['.vit-card:not(.is-fav) .vit-open','.is-fav .vit-open','.fav-team'].map(q=>style(q,'backgroundImage'))
    switchTab('albums')
    goals[id]=style('.goal','backgroundImage')
   }
   switchTab('dex')
   return {themes,images,vitrines,goals,colors,visualUnchanged:before===JSON.stringify(visual)}
  })
  assert.equal(data.themes.length,20)
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(['gameboy','amoled','paper','neon'].map(id=>[id,sitePalettes[id].label]))),{gameboy:'Rétro vert',amoled:'Noir',paper:'Sable',neon:'Néon'})
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(['gameboy','paper','neon'].map(id=>[id,visualThemes[id].label]))),{gameboy:'Rétro vert',paper:'Sable',neon:'Néon'})

  for(const id of data.themes){
   assert.equal(data.colors[id].border,data.colors[id].gold,id)
   assert.equal(data.colors[id].type,data.colors[id].txt,id)
   assert.ok([...data.images[id],...data.vitrines[id],data.goals[id]].every(v=>v.includes('gradient')),id)
  }
  // Accent surfaces follow every palette; gold surfaces intentionally share a
  // gradient whenever both the card and the gold tokens are identical.
  for(const i of [0,1,2])assert.equal(new Set(Object.values(data.images).map(a=>a[i])).size,data.themes.length)
  assert.equal(new Set(Object.values(data.vitrines).map(a=>a[0])).size,data.themes.length)
  for(const a of data.themes)for(const b of data.themes){
   const same=data.colors[a].gold===data.colors[b].gold&&data.colors[a].card===data.colors[b].card
   assert.equal(data.images[a][3]===data.images[b][3],same,a+' / '+b+' : shiny')
   for(const i of [1,2])assert.equal(data.vitrines[a][i]===data.vitrines[b][i],same,a+' / '+b+' : favori')
  }
  assert.equal(new Set(Object.values(data.goals)).size,data.themes.length)
  assert.equal(data.visualUnchanged,true)
  await p.evaluate(()=>showPalette())
  await p.locator('[data-palette="forest"]').click()
  await p.locator('dialog[open] [data-a="close"]').click()
  await p.reload()
  assert.equal(await p.locator('html').getAttribute('data-appearance'),'forest')
  await p.evaluate(()=>showPalette())
  await p.locator('[data-palette="sakura"]').click()
  await p.locator('dialog[open] [data-a="close"]').click()
  assert.equal(await p.locator('html').getAttribute('data-appearance'),'sakura')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})

test('Menthe : palette distincte de Clair et migration ciblée des anciens choix',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const c=await b.newContext({viewport:{width:390,height:900},serviceWorkers:'block'}),p=await c.newPage()
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>{
   localStorage.setItem('monshinydex.v1.patchnotes','9999')
   if(localStorage.getItem('monshinydex.v1.appearance')===null){
    localStorage.setItem('monshinydex.v1.appearance','mint')
    localStorage.setItem('monshinydex.v1.visual',JSON.stringify({theme:'mint',accent:'#0e8f7e',background:'#e6f6f2',title:'Mon ancien visuel'}))
   }
  })
  await p.goto(process.env.BASE_URL)
  const data=await p.evaluate(()=>{
   const root=document.documentElement,read=()=>Object.fromEntries(['bg','card','txt','cyan','mut','gold'].map(k=>[k,getComputedStyle(root).getPropertyValue('--'+k).trim()]))
   const first={id:root.dataset.appearance,colors:read(),mode:getComputedStyle(root).colorScheme}
   setSiteTheme('light');const light=read();setSiteTheme('mint')
   return {first,light,back:read(),label:sitePalettes.mint.label,visual:{theme:visual.theme,accent:visual.accent,background:visual.background,title:visual.title}}
  })
  assert.equal(data.first.id,'mint');assert.equal(data.first.mode,'light');assert.equal(data.label,'Menthe')
  assert.deepEqual(data.first.colors,{bg:'#c5ebd8',card:'#e8f9ef',txt:'#173f2d',cyan:'#186943',mut:'#395b4d',gold:'#835200'})
  assert.deepEqual(data.back,data.first.colors)
  assert.notEqual(data.light.card,data.first.colors.card)
  assert.deepEqual(data.visual,{theme:'mint',accent:'#186943',background:'#c5ebd8',title:'Mon ancien visuel'})
  // Une couleur personnalisée n'est jamais écrasée par une mise à jour de palette.
  await p.evaluate(()=>localStorage.setItem('monshinydex.v1.visual',JSON.stringify({theme:'custom',accent:'#0e8f7e',background:'#e6f6f2',title:'Personnalisé'})))
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>[visual.theme,visual.accent,visual.background]),['custom','#0e8f7e','#e6f6f2'])
 }finally{await b.close()}
})
