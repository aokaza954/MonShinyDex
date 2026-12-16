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
function g3(version){
 const save=Buffer.alloc(0xe000)
 for(let i=0;i<14;i++){
  save.writeUInt16LE(i,i*4096+0xff4)
  save.writeUInt32LE(0x08012025,i*4096+0xff8)
 }
 const card=save.subarray(5*4096+4,5*4096+84)
 card.writeUInt32LE(1,4)
 card.writeUInt16LE(25,32)
 card.writeUInt16LE((version<<7)|1,32+36+2)
 const data=card.subarray(32)
 card.writeUInt16LE(checksum(data),28)
 for(let i=0;i<48;i+=4)data[i]^=1
 return save
}
function pk(version,{gen=4,language=3,met=0,encrypted=true}={}){
 const ds=gen<=5,switchCard=gen>7
 const record=Buffer.alloc(ds?136:switchCard?328:232)
 record.writeUInt32LE(1,0) // PID ou constante de chiffrement, permutation 0
 record.writeUInt16LE(25,8)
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
test('Sauvegardes > Importer un fichier : confirmer une précision, recharger puis réimporter sans doublon',
 {skip:!process.env.BASE_URL},async()=>{
 const {chromium}=require('playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('dialog',dialog=>{errors.push(dialog.message());dialog.dismiss()})
  await page.route('https://**',route=>route.abort())
  const legacy={game:'HeartGold / SoulSilver',sp:25,id:'importv1',sig:'1:1:0',nick:'Pika local',notes:'Mes notes',n:250}
  await page.addInitScript(c=>{
   if(!sessionStorage.importSeed){
    localStorage.setItem('monshinydex.v1',JSON.stringify({catches:[c],hunts:[],journal:[],albums:[],wish:[]}))
    localStorage.setItem('monshinydex.v1.patchnotes','9999')
    sessionStorage.importSeed='ok'
   }
  },legacy)
  await page.goto(process.env.BASE_URL)
  async function upload(name,buffer){
   await page.locator('#nav [data-tool=backup]').click()
   const chooser=page.waitForEvent('filechooser')
   await page.getByText('Importer un fichier',{exact:true}).click()
   await (await chooser).setFiles({name,buffer,mimeType:'application/octet-stream'})
   await page.locator('#dlg .pick').waitFor()
   return page.locator('#dlg .pick').innerText()
  }
  const check=page.locator('#dlg .pick input[name=p]')
  const inspect=()=>page.evaluate(()=>S.catches)
  const text=await upload('partie.sav',pk(7))
  assert.match(text,/préciser le jeu : HeartGold/)
  assert.equal(await check.isChecked(),false)
  assert.equal((await inspect())[0].game,legacy.game)
  await page.locator('#dlg [data-a=close]').click()
  assert.equal((await inspect())[0].game,legacy.game)
  await upload('partie.sav',pk(7))
  await check.check()
  await page.getByText('Enregistrer la sélection',{exact:true}).click()
  await page.reload()
  const after=await inspect()
  assert.equal(after.length,1)
  for(const [key,value] of Object.entries({...legacy,game:'HeartGold'}))assert.equal(after[0][key],value)
  assert.match(await upload('partie.sav',pk(7)),/Déjà dans le Dex/)
  assert.equal(await check.isChecked(),false)
  await page.locator('#dlg [data-a=close]').click()
  assert.doesNotMatch(await upload('echange.pk8',pk(8,{gen:8})),/préciser le jeu/)
  await check.check()
  await page.getByText('Enregistrer la sélection',{exact:true}).click()
  assert.equal((await inspect())[0].game,'HeartGold')
  assert.equal((await inspect()).length,1)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
