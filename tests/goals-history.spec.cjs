const {test}=require('node:test'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
test('Objectifs : deux formes, exemplaires distincts, évolution, mode strict et visuels',{skip:!process.env.BASE_URL},async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
  const p=await b.newPage({viewport:{width:375,height:844},serviceWorkers:'block'})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.route('https://**',r=>r.abort())
  await p.addInitScript(()=>localStorage.setItem('monshinydex.v1.patchnotes','9999'))
  await p.goto(process.env.BASE_URL)
  await p.evaluate(()=>{S.spoil=false;S.catches=[];S.albums=[];editAlbum(0)})
  await p.locator('#dlg [name=title]').fill('Deux Sancoki')
  await p.locator('#search').fill('Sancoki')
  await p.locator('[data-choice="422"]').click()
  await p.locator('#goalPickForm select').selectOption('Mer Orient')
  await p.locator('#addGoalTarget').click()
  await p.locator('#goalPickForm select').selectOption('Mer Occident')
  await p.locator('#addGoalTarget').click()
  await p.locator('#only').click()
  assert.match(await p.locator('#goalSelected').textContent(),/Mer Orient.*Mer Occident/s)
  assert.equal(await p.locator('#commit').textContent(),'Enregistrer (2)')
  await p.locator('#goalSelected [data-target-add="0"]').click()
  assert.equal(await p.locator('#commit').textContent(),'Enregistrer (3)')
  await p.locator('#goalSelected [data-target-remove="2"]').click()
  assert.equal(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1),true)
  await p.locator('#commit').click()
  await p.evaluate(async()=>{
   const need=(v,msg)=>{if(!v)throw Error(msg)}
   const a=S.albums[0],east={id:'east',sp:422,game:'Platine',form:'Mer Orient'},west={id:'west',sp:422,game:'Platine',form:'Mer Occident'},nose={id:'nose',sp:299,game:'Platine'}
   need(a.targets.length===2&&a.targets[0].form==='Mer Orient'&&a.targets[1].form==='Mer Occident','saved form targets')
   S.catches=[east,nose]
   need(goalMembers(a,got()).map(m=>!!m.c).join()==='true,false','only east credited')
   const duplicate={ids:[422,422],targets:[{id:422,form:'Mer Orient'},{id:422,form:'Mer Orient'}]}
   need(goalMembers(duplicate,got()).filter(m=>m.c).length===1,'one catch not two')
   S.catches.push(west)
   const wildcard={ids:[422,422],targets:[{id:422,form:''},{id:422,form:'Mer Orient'}]}
   need(goalMembers(wildcard,got()).map(m=>m.c.id).join()==='west,east','exact reserved before wildcard')
   evolveCapture(east,423);evolveCapture(nose,476)
   need(goalMembers(a,got()).map(m=>!!m.c).join()==='true,true','historical forms')
   need(goalMembers({...a,mode:'living'},got()).map(m=>!!m.c).join()==='false,true','strict living')
   const old={ids:[299],title:'Tarinor',game:'Platine'}
   need(goalMembers(old,got())[0].c.evolved&&goalMembers(old,got())[0].c.sp===299,'Tarinor historical')
   S.catches.push({id:'unknown',sp:423,game:'Platine',pastSpecies:[422]})
   need(goalMembers(duplicate,got()).filter(m=>m.c).length===1,'legacy unknown form not guessed')
   S.albums.push(old)
   S.spoil=true
   const urls=[],loader=loadVisualSprite
   loadVisualSprite=url=>{urls.push(url);return loader('./icon-180.png')}
   visual.fields.game=false;visual.bingoGoal='1';visual.goal='1'
   for(const model of ['team','bingo']){
    visual.model=model;urls.length=0
    const data=await getVisualData()
    need(urls.some(x=>x.endsWith('/299.png')),'original Tarinor sprite '+model)
    need(model==='bingo'?data.cells[0].owned:!!data.members[0].capture,'historical visual '+model)
    const canvas=document.createElement('canvas');drawVisualCard(canvas,data)
    need(canvas.toDataURL().startsWith('data:image/png;base64,'),'export')
   }
   visual.bingoGoal='0';visual.model='bingo';urls.length=0;await getVisualData()
   need(urls.some(x=>x.endsWith('/422-east.png'))&&urls.some(x=>x.endsWith('/422.png')),'both form sprites')
   S.spoil=false;huntForm(422,undefined,'Platine','Mer Orient')
   need(document.querySelector('[name=form]').value==='Mer Orient','hunt target prefilled')
   dlg.close();save();render()
   need(!document.querySelector('[data-tool=forms]'),'obsolete navigation gone')
  })
  await p.reload()
  assert.equal(await p.evaluate(()=>goalMembers(S.albums[0],got()).filter(m=>m.c).length),2)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})
