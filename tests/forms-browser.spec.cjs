const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
test('Formulaire • aperçu, données historiques, mobile et confidentialité',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
 const p=await b.newPage({viewport:{width:375,height:780},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('https://**',r=>r.abort())
 await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
 await p.goto(process.env.BASE_URL)
 const open=(sp,form='',mask=false)=>p.evaluate(([sp,form,mask])=>{
  S.spoil=mask;catchForm({id:'demo',sp,form,game:'Platine'})
 },[sp,form,mask])
 await open(422)
 const picker=p.locator('dialog[open] [name=form]'),pic=p.locator('.form-preview')
 assert.equal(await picker.inputValue(),'')
 await picker.selectOption('Mer Orient')
 assert.match(await pic.getAttribute('src'),/422-east.png$/)
 assert.ok(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
 await open(201)
 assert.equal(await picker.locator('option').count(),29)
 await picker.selectOption('!')
 assert.match(await pic.getAttribute('src'),/201-exclamation.png$/)
 await open(487,'Ma variante <a>')
 assert.equal(await picker.inputValue(),'Ma variante <a>')
 await open(25)
 await p.locator('dialog[open] [name=sex]').selectOption('F')
 assert.match(await pic.getAttribute('src'),/female\/25.png$/)
 await p.locator('dialog[open] [name=sex]').selectOption('M')
 assert.ok((await pic.getAttribute('src')).endsWith('shiny/25.png'))
 await open(422,'',true)
 assert.equal(await pic.count(),0)
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})
test('Formes • Pokédex, doublon épinglé, fiche, statistiques, vitrine et export',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const p=await b.newPage({serviceWorkers:'block'})
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.route('https://**',r=>r.abort())
  await p.goto(process.env.BASE_URL)
  await p.evaluate(async()=>{
   S.spoil=false
   const c={sp:422,id:'east',form:'Mer Orient',game:'Platine',pin:true}
   S.catches=[{...c,id:'west',pin:false,form:'Mer Occident'},c]
   S.albums=[{title:'Test',ids:[422]}]
   const need=(x,msg)=>{if(!x)throw Error(msg)}
   render()
   need(document.querySelectorAll('#grid .tile').length===60,'pagination')
   F.q='Sancoki';grid()
   need(document.querySelector('#grid img').src.endsWith('/422-east.png'),'Pokédex')
   need(renderCollectionStats().includes('Sancoki · Mer Orient'),'stats')
   need(vitCard(c).includes('/422-east.png'),'vitrine')
   openSpecies(422)
   need(dlg.innerHTML.includes('/422-east.png')&&dlg.innerHTML.includes('/422.png'),'exemplaires')
   dlg.close()
   const urls=[],load=loadVisualSprite
   loadVisualSprite=url=>{urls.push(url);return load('./icon-180.png')}
   visual.fields.game=false
   visual.capture=c.id;visual.bingoGoal='0';visual.goal='0'
   for(const model of ['capture','team','bingo']){
    visual.model=model;urls.length=0
    const data=await getVisualData()
    need(urls.some(x=>x.endsWith('/422-east.png')),model)
    const canvas=document.createElement('canvas')
    drawVisualCard(canvas,data)
    need(canvas.toDataURL().startsWith('data:image/png;base64,'),'export '+model)
   }
   evolveCapture(c,423)
   need(formSprite(c.sp,c.form)==='423-east','évolution')
  })
 }finally{await b.close()}
})
