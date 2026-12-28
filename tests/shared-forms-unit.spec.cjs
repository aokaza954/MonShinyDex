const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const source=read('rivals.js'),section=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert.ok(start>=0&&end>start);return source.slice(start,end)}
const clean=x=>JSON.parse(JSON.stringify(x))
function setup(){
 const requests=[],labels=[],drawn=[]
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText(v){labels.push(v)},drawImage(im){drawn.push(im.id)}},{get:(target,key)=>target[key]??(()=>{})})
 const canvas=()=>({getContext:()=>ctx})
 const env=vm.createContext({localStorage:{getItem:()=>null},S:{spoil:false},generations:[1,2,3,4,5,6,7,8,9],name:id=>env.species.find(s=>s[0]===id)[1],num:n=>Number(n)||0,
  profile:{code:'test'},cleanName:v=>String(v).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim(),document:{createElement:canvas},
  img:(id,form,sex)=>String(env.api.formSprite(id,form,sex)),sprite:String,loadVisualSprite:async id=>{requests.push(id);return {id,width:20,height:30}},visiblePixels:()=>[0,0,20,30]})
 const specs=read('index.html').match(/^const SPECIES=.*$/m)[0]
 vm.runInContext(read('forms.js')+'\n'+read('dex-forms.js')+'\n'+specs+'\nconst BY=new Map(SPECIES.map(s=>[s[0],s]));\n'+
  section('const scoreText=','function previewChanges(')+section('function shareReceipt(','function activeShare(')+
  section('const livingKey=','async function exportLivingPsd(')+section('function livingExportRow(','function openLivingExport(')+
  '\n globalThis.species=SPECIES; globalThis.api={toScore,projection,manualScoreEntries,manualScorePayload,livingRows,livingStats,livingPortrait,sharedPortraitHtml,publishedForm,formSprite,livingExportRow,drawLivingExportPage}',env)
 return {...env.api,requests,labels,drawn,canvas}
}
const score=(pokemon,form)=>({pokemon,game:'Platine',gen:4,n:10,method:'Rencontres',date:'2026-12-10',...(form?{form}:{})})
const capture={sp:422,id:'a',game:'Platine',form:'Mer Orient',nick:'Secret',notes:'Privé',pid:'42',sex:'F',n:10,method:'Rencontres',date:'2026-12-10'}
test('Partage automatique : forme uniquement, ancien réglage privé, exclusion et désactivation',()=>{
 const api=setup(),base=api.toScore(capture)
 assert.deepEqual(clean(api.projection({excluded:[]})(capture)),clean(base))
 assert.deepEqual(clean(api.projection({excluded:[],forms:true})(capture)),clean({...base,form:'Mer Orient'}))
 assert.equal(api.projection({excluded:['a'],forms:true})(capture),null)
 const full=api.projection({excluded:[],details:true})(capture)
 assert.equal(full.form,'Mer Orient');assert.equal(full.nick,'Secret');assert.equal(full.pid,undefined);assert.equal(full.notes,undefined)
 assert.deepEqual(clean(api.projection({excluded:[],forms:true})({...capture,form:''})),clean(base))
 assert.deepEqual(clean(api.projection({excluded:[],forms:true})({...capture,form:'Est'})),clean({...base,form:'Mer Orient'}))
})
test('Partage manuel : pas de nouvelle forme sans consentement, republication et retrait',()=>{
 const api=setup(),base=api.toScore(capture),entries=api.manualScoreEntries([base],[capture],[base]),checks=[{checked:true}]
 assert.deepEqual(clean(api.manualScorePayload(entries,checks,false,false,false)),[clean(base)])
 assert.deepEqual(clean(api.manualScorePayload(entries,checks,false,false,true)),[clean(base)])
 assert.deepEqual(clean(api.manualScorePayload(entries,checks,false,true,true)),[clean({...base,form:'Mer Orient'})])
 assert.deepEqual(clean(api.manualScorePayload(entries,[{checked:false}],false,true,true)),[])
 const existing=api.manualScoreEntries([base],[capture],[{...base,form:'Mer Occident'}])
 assert.equal(api.manualScorePayload(existing,checks,false,false,true)[0].form,'Mer Occident')
 assert.equal(api.manualScorePayload(existing,checks,false,true,true)[0].form,'Mer Orient')
})
test('Vues opposées : Même sprite confirmé, formes dissociées, doublons et progression',()=>{
 const api=setup(),east=score('Sancoki','Mer Orient'),west=score('Sancoki','Mer Occident')
 for(const [id,n] of [[422,'Sancoki'],[423,'Tritosor']]){
  const other=[score(n,'Mer Orient')],first=api.livingRows({mine:[],other},false).find(r=>r.sp===id)
  const portrait=api.livingPortrait(first,false)
  assert.equal(api.formSprite(id,portrait.form),id+'-east');assert.equal(portrait.title,'Mer Orient')
  assert.equal(api.livingPortrait(api.livingRows({mine:other,other:[]},false).find(r=>r.sp===id),false).form,portrait.form)
  const split=api.livingRows({mine:[],other},true).filter(r=>r.sp===id)
  assert.equal(split.find(r=>r.form==='Mer Orient').state,'rival')
  assert.equal(split.find(r=>r.form==='Mer Occident').state,'none')
 }
 const one=api.livingRows({mine:[east,east],other:[west]},false).find(r=>r.sp===422)
 const two=api.livingRows({mine:[west],other:[east,east]},false).find(r=>r.sp===422)
 assert.equal(one.me.length,2);assert.equal(one.state,'both')
 assert.deepEqual(clean(api.livingPortrait(one,false)),clean(api.livingPortrait(two,false)))
 assert.equal(api.livingPortrait(one,false).title,'Mer Occident · +1')
 const split=api.livingRows({mine:[east,east],other:[west]},true).filter(r=>r.sp===422)
 assert.equal(api.livingStats(split).obtained,2)
})
test('Forme inconnue : aucun sprite trompeur, aucune inférence locale, union intacte',()=>{
 const api=setup()
 for(const form of [undefined,'forme inexistante']){
  const duel={mine:[],other:[score('Sancoki',form)]},row=api.livingRows(duel,false).find(r=>r.sp===422)
  const portrait=api.livingPortrait(row,false)
  assert.equal(portrait.unknownForm,true)
  assert.match(api.sharedPortraitHtml(422,portrait),/Forme non précisée/)
  assert.equal(api.livingStats([row]).obtained,1)
  const rows=api.livingRows(duel,true).filter(r=>r.sp===422)
  assert.equal(api.livingStats(rows).obtained,0)
  assert.equal(rows.find(r=>!r.catalog).state,'rival')
 }
 assert.equal(api.publishedForm(101,{form:'Kanto'}),'Standard')
 assert.equal(api.publishedForm(101,{form:'Hisui'}),'Hisui')
 assert.equal(api.publishedForm(101,{}),null)
})
test('Export : mêmes formes pour PNG et calques PSD, portrait/paysage, pas de chargement trompeur',async()=>{
 const api=setup(),duel={mine:[score('Sancoki','Mer Orient')],other:[score('Tritosor')]},
 rows=api.livingRows(duel,false).filter(r=>[422,423].includes(r.sp)),data={left:'A',right:'B',scope:'Test',stats:api.livingStats(rows),rows:rows.map(r=>api.livingExportRow(r,false))}
 for(const orientation of ['portrait','landscape']){
  api.requests.length=api.labels.length=api.drawn.length=0
  const result=await api.drawLivingExportPage(api.canvas(),data,0,null,null,null,orientation)
  assert.deepEqual(api.requests,['422-east']);assert.deepEqual(api.drawn,['422-east']);assert.equal(result.failed,0)
  assert.ok(api.labels.includes('Mer Orient')&&api.labels.includes('Forme non précisée'))
  const layers=[];api.requests.length=api.drawn.length=0
  await api.drawLivingExportPage(api.canvas(),data,0,layers,result.images,null,orientation)
  assert.equal(api.requests.length,0);assert.deepEqual(api.drawn,['422-east'])
  assert.deepEqual(layers.map(l=>l.name),['Fond','Cadres et progression','Sprites obtenus','Textes et compteurs','Sprites manquants'])
 }
})
