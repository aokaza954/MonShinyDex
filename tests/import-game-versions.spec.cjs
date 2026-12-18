/* node --test tests/import-game-versions.spec.cjs
   BASE_URL=http://127.0.0.1:8080 CHROMIUM=/usr/bin/chromium node --test tests/import-game-versions.spec.cjs
   Les seules données utilisées sont des fiches de test synthétiques. */
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const source=file=>fs.readFileSync(path.resolve(__dirname,'..',file.split('?')[0]),'utf8')
const worker=vm.createContext({
 self:{postMessage(msg){worker.output=msg}},
 importScripts(...files){for(const file of files)vm.runInContext(source(file),worker)}
})
vm.runInContext(source('save-worker.js'),worker)
const known=new Map([[25,[25,'Pikachu']]])
function read(bytes,gen=0){
 worker.self.onmessage({data:{bytes:new Uint8Array(bytes),gen,species:known}})
 assert.ifError(worker.output.error)
 return worker.output.result
}
function checksum(bytes){
 let sum=0
 for(let i=0;i<bytes.length;i+=2)sum+=bytes.readUInt16LE(i)
 return sum&65535
}
function crypt(bytes,seed){
 for(let i=0;i<bytes.length;i+=2){
  seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0
  bytes.writeUInt16LE(bytes.readUInt16LE(i)^(seed>>>16),i)
 }
}
function g3(version,species=25){
 const save=Buffer.alloc(0xe000)
 for(let i=0;i<14;i++){
  save.writeUInt16LE(i,i*4096+0xff4)
  save.writeUInt32LE(0x08012025,i*4096+0xff8)
 }
 const card=save.subarray(5*4096+4,5*4096+84)
 card.writeUInt32LE(1,4)
 card.writeUInt16LE(species,32)
 card.writeUInt16LE((version<<7)|1,32+36+2)
 const data=card.subarray(32)
 card.writeUInt16LE(checksum(data),28)
 for(let i=0;i<48;i+=4)data[i]^=1
 return save
}
function pk(version,{gen=4,language=3,met=0,encrypted=true,species=25,form=0,decoration=0}={}){
 const ds=gen<=5,switchCard=gen>7
 const record=Buffer.alloc(ds?136:switchCard?328:232)
 record.writeUInt32LE(1,0) // PID ou constante de chiffrement, permutation 0
 record.writeUInt16LE(species,8)
 if(switchCard){
  record[0x24]=form
  record.writeUInt32LE(decoration,gen===8?0xE4:0xD0)
 }else record[ds?0x40:0x1D]=form<<3
 record.writeUInt16LE(1,12)
 if(!ds)record.writeUInt32LE(1,switchCard?0x1C:0x18)
 if(switchCard)record[0x20]=1 // même nature que le PID de la fiche DS
 record[ds?0x5F:gen===8?0xDE:gen===9?0xCE:0xDF]=version
 if(!ds)record[gen===8?0xE2:gen===9?0xD5:0xE3]=language
 if(switchCard)record.writeUInt16LE(met,0x122)
 const body=record.subarray(8),sum=checksum(body)
 record.writeUInt16LE(sum,6)
 if(encrypted)crypt(body,ds?sum:1)
 return record
}
test('Origine GBA, DS et 3DS : versions distinctes, y compris les quatre codes d’Unys',()=>{
 for(const [code,label] of ['Saphir','Rubis','Émeraude','Rouge Feu','Vert Feuille'].entries())
  assert.equal(read(g3(code+1))[0].game,label)
 const groups=[
  [4,{7:'HeartGold',8:'SoulSilver',10:'Diamant',11:'Perle',12:'Platine',15:'Autre'}],
  [5,{20:'Blanc',21:'Noir',22:'Blanc 2',23:'Noir 2'}],
  [6,{24:'X',25:'Y',26:'Saphir Alpha',27:'Rubis Oméga'}],
  [7,{30:'Soleil',31:'Lune',32:'Ultra-Soleil',33:'Ultra-Lune',35:'Rouge (CV)',36:'Bleu (CV)',37:'Bleu (CV)',38:'Jaune (CV)',39:'Or (CV)',40:'Argent (CV)',41:'Cristal (CV)'}]
 ]
 for(const [gen,codes] of groups)
  for(const [code,label] of Object.entries(codes)){
   const rows=read(pk(+code,{gen}))
   assert.equal(rows.length,1)
   assert.ok(rows[0].shiny)
   assert.equal(rows[0].game,label)
  }
 assert.equal(read(pk(36,{gen:7,language:1}))[0].game,'Vert (CV)')
 assert.equal(read(pk(36,{gen:7,language:0}))[0].game,'Autre')
})
test('Switch : distinguer origine, transfert et sauvegarde hôte',()=>{
 for(const [code,label] of Object.entries({34:'Pokémon GO',42:"Let's Go Pikachu",43:"Let's Go Évoli",44:'Épée',45:'Bouclier',47:'Légendes Arceus',48:'Diamant Étincelant',49:'Perle Scintillante',50:'Écarlate',51:'Violet',52:'Légendes Z-A',99:'Autre'})){
  for(const encrypted of [true,false]){
   const gen=+code>49?9:8
   assert.equal(read(pk(+code,{gen,encrypted}),gen)[0].game,label)
  }
 }
 for(const [v,met,expected] of [[44,60000,'Légendes Arceus'],[44,59999,'Diamant Étincelant'],[45,59998,'Perle Scintillante'],[44,59997,'Écarlate'],[45,59996,'Violet'],[44,59998,'Autre']]){
  assert.equal(read(pk(v,{gen:8,met}),8)[0].game,expected)
 }
 assert.equal(read(pk(36,{gen:9,language:1}),9)[0].game,'Vert (CV)')
 assert.equal(read(pk(36,{gen:8,language:3}),8)[0].game,'Bleu (CV)')
 const broken=pk(7)
 broken[20]^=1
 assert.equal(read(broken).length,0)
})
test('L’origine non prouvée reste indéterminée',()=>{
 const g2=Buffer.alloc(0x8000)
 g2[0]=1;g2[1]=25;g2[2]=255;g2[22]=25;g2[22+31]=6;g2[22+21]=0x2a;g2[22+22]=0xaa
 assert.equal(read(g2)[0].game,'Or / Argent / Cristal')
 assert.equal(read(Buffer.concat([pk(7),pk(8)]))[0].game,'HeartGold / SoulSilver')
 assert.equal(read(Buffer.concat([pk(7),pk(11)]))[0].game,'Autre')
})
test('Réimport : identité, compatibilité, absence de doublons et de mutations avant confirmation',()=>{
 const p=read(pk(7))[0]
 const c={...p,id:'unique',game:'HeartGold / SoulSilver',nick:'Surnom local',notes:'texte à conserver'}
 const match=(found,captures)=>worker.matchImportedCaptures(found,captures)[0].status
 assert.equal(match([p],[c]),'match')
 assert.equal(worker.importGameRefinement(c,p),'HeartGold')
 assert.equal(worker.captureNeedsUpdate(c,p),true)
 assert.equal(worker.importGameRefinement({...c,game:'SoulSilver'},p),'')
 assert.equal(worker.importGameRefinement({...c,game:'Diamant / Perle / Platine'},p),'')
 assert.equal(worker.importGameRefinement({...c,sig:'',pid:'',nick:'Test'},{...p,nick:'Test'}),'')
 assert.equal(worker.importGameRefinement({...c,sig:'',nick:''},p),'HeartGold')
 assert.equal(worker.importGameRefinement({...c,sig:'',nick:'',ivs:[0]},p),'')
 assert.equal(match([p],[c,{...c,id:'second'}]),'ambiguous')
 assert.equal(match([p,p],[c]),'ambiguous')
 assert.equal(match([p],[{...c,pid:'2'}]),'ambiguous')
 assert.equal(match([p],[{...c,ivs:[21,21,21,21,21,21]}]),'ambiguous')
 assert.equal(worker.importGameRefinement({...c,game:'Noir / Blanc'},{...p,game:'Noir 2'}),'')
 assert.equal(worker.importGameRefinement({...c,game:'Noir / Blanc',notes:'Importé depuis une sauvegarde'},{...p,game:'Noir 2'}),'Noir 2')
 assert.equal(worker.importGameRefinement({...c,game:'Noir 2 / Blanc 2',notes:'Importé depuis une sauvegarde'},{...p,game:'Blanc'}),'Blanc')
 assert.equal(c.game,'HeartGold / SoulSilver')
 assert.equal(c.notes,'texte à conserver')
})
test('Réimport : les versions incompatibles ne partagent pas les données d’une fiche',()=>{
 const found=read(pk(7))[0]
 const manual={id:'manual',sp:25,game:'SoulSilver',nature:found.nature}
 const match=(row,local)=>worker.matchImportedCaptures([row],local)[0].status
 assert.equal(match(found,[manual]),'new')
 assert.equal(match(found,[{...manual,game:'Diamant / Perle / Platine'}]),'new')
 assert.equal(match(found,[{...manual,game:'HeartGold / SoulSilver'}]),'match')
 assert.equal(match(found,[{...manual,game:'Autre'}]),'match')
 assert.equal(match(found,[{...manual,game:''}]),'match')
 assert.equal(match(found,[{...manual,pid:found.pid}]),'ambiguous')
 assert.equal(match(found,[{...manual,sig:found.sig}]),'ambiguous')
 assert.equal(match(found,[{...manual,pid:found.pid},{...manual,id:'candidate',game:'HeartGold'}]),'ambiguous')
 assert.equal(match(found,[{...manual,pid:found.pid},{...found,id:'same-sig'}]),'match')
 for(const [code,group] of [[20,'Noir 2 / Blanc 2'],[23,'Noir / Blanc']]){
  const unys=read(pk(code))[0]
  assert.equal(match(unys,[{...unys,id:'old-import',game:group,notes:'Importé depuis une sauvegarde'}]),'match')
  assert.equal(match(unys,[{...unys,id:'manual',game:group}]),'ambiguous')
  assert.equal(match(unys,[{...unys,id:'manual',game:group,sig:'',notes:'Importé depuis une sauvegarde'}]),'ambiguous')
 }
})
test('Réimport : variantes HeartGold / SoulSilver, sans assouplir les preuves',()=>{
 const found=read(pk(7))[0]
 for(const game of ['HeartGold SoulSilver','HeartGold/SoulSilver']){
  const local={...found,id:'legacy',game}
  assert.equal(worker.matchImportedCaptures([found],[local])[0].status,'match')
  assert.equal(worker.importGameRefinement(local,found),'HeartGold')
  assert.equal(worker.importGameRefinement(local,read(pk(8))[0]),'SoulSilver')
  assert.equal(worker.importGameRefinement(local,{...found,game:'HeartGold / SoulSilver'}),'')
  assert.equal(worker.importGameRefinement({...local,sig:'',pid:'',nick:'Test'},{...found,nick:'Test'}),'')
  assert.equal(worker.importGameRefinement({...local,game:game+' (challenge)'},found),'')
  assert.equal(worker.matchImportedCaptures([{...found,game:'Platine'}],[local])[0].status,'ambiguous')
  assert.equal(worker.matchImportedCaptures([found],[local,{...local,id:'duplicate'}])[0].status,'ambiguous')
  assert.equal(local.game,game)
 }
})
for (const [label,mobile] of [['HeartGold / SoulSilver',false],['HeartGold SoulSilver',false],['HeartGold/SoulSilver',true],['Sancoki',true]])
test('Sauvegardes : précision, annulation et réimport sans doublon ('+label+(mobile?' · mobile':'')+')',

 {skip:!process.env.BASE_URL},async()=>{
 const {chromium,devices}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({...(mobile?devices['iPhone 13']:{}),serviceWorkers:'block'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('dialog',dialog=>{errors.push(dialog.message());dialog.dismiss()})
  await page.route('https://**',route=>route.abort())
  const shell=label==='Sancoki'
  const legacy={game:shell?'HeartGold':label,sp:shell?422:25,id:'importv1',sig:'1:1:0',nick:'Pika local',notes:'Mes notes',n:250}
  await page.addInitScript(c=>{
   if(!sessionStorage.importSeed){
    localStorage.setItem('monshinydex.v1',JSON.stringify({catches:[c],hunts:[],journal:[],albums:[],wish:[]}))
    localStorage.setItem('monshinydex.v1.patchnotes','9999')
    sessionStorage.importSeed='ok'
   }
  },legacy)
  await page.goto(process.env.BASE_URL)
  const image=Buffer.alloc(512*1024)
  pk(7,shell?{species:422,form:1}:{}).copy(image,256)
  async function upload(name,buffer,expected){
   const backup=page.locator('#nav [data-tool=backup]')
   if(mobile&&!await backup.isVisible())await page.locator('#mobileMore').click()
   await backup.click()
   const chooser=page.waitForEvent('filechooser')
   await page.getByText('Importer un fichier',{exact:true}).click()
   await (await chooser).setFiles({name,buffer,mimeType:'application/octet-stream'})
   await page.locator('#dlg .pick').filter({hasText:expected}).waitFor()
   return page.locator('#dlg .pick').textContent()
  }
  const check=page.locator('#dlg .pick input[name=p]')
  const inspect=()=>page.evaluate(()=>S.catches)
  const expected=shell?/préciser la forme : Mer Orient/:/préciser le jeu : HeartGold/
  const text=await upload('partie.sav',image,expected)
  assert.match(text,expected)
  assert.equal(await check.isChecked(),false)
  assert.equal((await inspect())[0].game,legacy.game)
  await page.locator('#dlg [data-a=close]').click()
  assert.equal((await inspect())[0].game,legacy.game)
  assert.equal((await inspect())[0].form||'','')
  await upload('partie.sav',image,expected)
  await check.check()
  await page.getByText('Enregistrer la sélection',{exact:true}).click()
  await page.reload()
  const after=await inspect()
  assert.equal(after.length,1)
  if(shell)assert.equal(after[0].form,"Mer Orient")
  for(const [key,value] of Object.entries({...legacy,game:'HeartGold'}))assert.equal(after[0][key],value)
  assert.match(await upload('partie.sav',image,/Déjà dans le Dex/),/Déjà dans le Dex/)
  assert.equal(await check.isChecked(),false)
  await page.locator('#dlg [data-a=close]').click()
  assert.match(await upload('echange.pk8',pk(8,{gen:8}),/Correspondance incertaine/),/Correspondance incertaine/)
  assert.equal(await check.isChecked(),false)
  await page.locator('#dlg [data-a=close]').click()
  assert.equal((await inspect())[0].game,'HeartGold')
  assert.equal((await inspect()).length,1)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})

test('Sauvegardes : deux Pikachu de versions différentes restent deux exemplaires',
 {skip:!process.env.BASE_URL},async()=>{
 const {chromium,devices}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']})
 const old={id:'manual',sp:25,game:'SoulSilver',nature:'Solo',notes:'À conserver'}
 try{
  for(const settings of [{viewport:{width:1280,height:960}},devices['iPhone 13']]){
   const page=await browser.newPage({...settings,serviceWorkers:'block'})
   page.setDefaultTimeout(5000)
   await page.route('https://**',route=>route.abort())
   await page.addInitScript(c=>{
    if(!sessionStorage.importSeed){
     localStorage.setItem('monshinydex.v1',JSON.stringify({catches:[c],hunts:[],journal:[],albums:[],wish:[]}))
     localStorage.setItem('monshinydex.v1.patchnotes','9999')
     sessionStorage.importSeed='ok'
    }
   },old)
   await page.goto(process.env.BASE_URL)
   if(settings.isMobile)await page.locator('#mobileMore').click()
   await page.locator('#nav [data-tool=backup]').click()
   const chooser=page.waitForEvent('filechooser')
   await page.getByText('Importer un fichier',{exact:true}).click()
   await (await chooser).setFiles({name:'partie.sav',buffer:pk(7),mimeType:'application/octet-stream'})
   const row=page.locator('#dlg .pick').filter({hasText:/Nouvel exemplaire/})
   await row.waitFor()
   assert.match(await row.textContent(),/Nouvel exemplaire/)
   assert.ok(await row.locator('input[name=p]').isChecked())
   await page.getByText('Enregistrer la sélection',{exact:true}).click()
   await page.reload()
   const rows=await page.evaluate(()=>S.catches)
   const ss=rows.find(c=>c.id===old.id),hg=rows.find(c=>c.game==='HeartGold')
   assert.equal(rows.length,2)
   for(const [key,value] of Object.entries(old))assert.equal(ss[key],value)
   assert.ok(!ss.pid&&!ss.sig&&!ss.ivs?.some(Number.isInteger))
   assert.equal(hg.sig,'1:1:0')
   await page.close()
  }
 }finally{await browser.close()}
})

test('Formes • Zarbi DV, PID et ponctuation, sauvegardes chiffrées et signatures contradictoires',()=>{
 for(const id of [19,201,422,423,479,487,646,666,869])known.set(id,[id,String(id)])
 const g2=Buffer.alloc(32768)
 g2[0]=1;g2[1]=201;g2[2]=255;g2[22]=201;g2[22+31]=10;g2[22+21]=0x2a;g2[22+22]=0xaa
 assert.equal(read(g2)[0].form,'I')
 assert.equal(read(g3(3,201))[0].form,'A')
 assert.equal(worker.unownPID(0x010202),'!')
 assert.equal(worker.unownPID(0x010203),'?')
 for(const [gen,ver] of [[4,7],[5,21],[6,24],[7,32],[8,44],[9,50]]){
  const one=(species,form)=>read(pk(ver,{gen,species,form}),gen>=8?gen:0)[0].form
  assert.equal(one(422,0),'Mer Occident')
  assert.equal(one(423,1),'Mer Orient')
  assert.equal(one(201,27),'?')
  assert.equal(one(422,3),'')
  assert.equal(one(487,1),'Origine')
  assert.equal(one(479,2),'Motisma Lavage')
 }
 const block=form=>pk(12,{species:422,form})
 assert.equal(read(Buffer.concat([block(0),block(1),block(1)]))[0].form,'')
 assert.equal(read(pk(21,{gen:5,species:646,form:1}))[0].form,'Kyurem Blanc')
 assert.equal(read(pk(24,{gen:6,species:666,form:6}))[0].form,'Motif Floraison')
 assert.equal(read(pk(32,{gen:7,species:19,form:1}))[0].form,'Alola')
 assert.equal(read(pk(44,{gen:8,species:869,form:0,decoration:0}),8)[0].form,'Lait Vanille Fraise en Sucre')
 assert.equal(worker.storedForm(925,0,9),'Famille de Trois')
 assert.equal(worker.storedForm(80,1,8),'')
 assert.equal(worker.storedForm(80,2,8),'Galar')
})

test('Réimport des formes : preuve forte, alias, conflits et doublons',()=>{
 known.set(422,[422,'Sancoki'])
 const p=read(pk(7,{species:422,form:1}))[0]
 const c={...p,id:'old',form:''}
 const refine=worker.importFormRefinement
 assert.equal(refine(c,p),'Mer Orient')
 assert.equal(refine({...c,pid:'',sig:''},p),'')
 assert.equal(refine({...c,game:'Platine'},p),'')
 assert.equal(refine({...c,form:'Ouest'},p),'')
 assert.equal(refine(c,{...p,form:'Inconnue'}),'')
 const match=(...rows)=>worker.matchImportedCaptures([p],rows)[0].status
 assert.equal(match({...c,form:'Est'}),'match')
 assert.equal(match({...c,form:'Ouest'}),'ambiguous')
 assert.equal(match(c,{...c,id:'second'}),'ambiguous')
 assert.equal(c.form,'')
})
