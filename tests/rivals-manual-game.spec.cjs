const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const root=join(__dirname,'..')
const source=readFileSync(join(root,'rivals.js'),'utf8')
function sandbox(){
 const dom=new Map(), sent=[]
 const context=vm.createContext({sent,
  esc:String, name:()=> 'Pikachu', BY:new Map([[25,[25,'Pikachu',1]]]),num:Number,
  S:{catches:[]},dlg:{close(){}},authGeneration:1,profile:{},panel(){},home(){},run:callback=>callback(),
  request(_path,payload){if(payload.op==='list')return Promise.resolve({duels:[{...context.currentDuel,accepted:true}]});sent.push(payload);return Promise.resolve({duels:[{id:payload.argument,mine:payload.scores}]})},
  $:id=>{
   if(!dom.has(id))dom.set(id,{
    insertAdjacentHTML(where,html){if(id==='#picks'&&where==='beforebegin')context.$('#shareDetails').checked=html.includes(' checked')},
    querySelectorAll(){return this.inputs||[]},
    set innerHTML(html){this.html=html;this.inputs=[...html.matchAll(/<input type="checkbox" (checked)?>/g)].map(match=>({checked:!!match[1]}))},
    get innerHTML(){return this.html}
   })
   return dom.get(id)
  },
 })
 vm.runInContext(readFileSync(join(root,'games.js'),'utf8'),context)
 vm.runInContext('let players=[],archive=[];'+
  source.slice(source.indexOf('const cleanName'),source.indexOf('function parseRows'))+
  source.slice(source.indexOf('const scoreText'),source.indexOf('// Les sauvegardes sans modification'))+
  source.slice(source.indexOf('function localScores'),source.indexOf('function compare'))+
  source.slice(source.indexOf('function selectScores'),source.indexOf('window.renderRivals'))
  .replace('function selectScores(duel){','function selectScores(duel){globalThis.currentDuel=duel;')
  .replace('previewShare([duel],selected,()=>run(async()=>{','return previewShare([duel],selected,()=>run(async()=>{')+
  '\npreviewShare=(_duels,_selected,apply)=>apply();',context)
 return context
}
test('legacy manually shared scores survive save until visibly unchecked and explicitly replaced',async()=>{
 const context=sandbox()
 await vm.runInContext(`(async()=>{
  S.catches=[{sp:25,game:'HeartGold',n:16,nick:'Local privé',pid:'no',notes:'private'}]
  const duel={id:'fixture',name:'Rival',mine:[{pokemon:'Pikachu',gen:1,game:'HeartGold / SoulSilver',method:'',n:16,date:'',nick:'Déjà partagé',notes:'private data',pid:'secret'},
   {pokemon:'Évoli',gen:1,game:'Émeraude',n:42,approx:true}]}
  selectScores(duel)
  globalThis.initial=$('#picks').inputs.map(c=>c.checked)
  globalThis.visible=$('#picks').innerHTML
  await $('#publish').onclick()
  $('#picks').inputs[0].checked=true
  $('#picks').inputs[1].checked=false
  $('#shareDetails').checked=false
  await $('#publish').onclick()
 })()`,context)
 assert.deepEqual(Array.from(context.initial),[false,true,true])
 assert.match(context.visible,/Déjà partagé · absent/)
 assert.equal(context.sent[0].scores.length,2)
 assert.equal(context.sent[0].scores[0].game,'HeartGold / SoulSilver')
 assert.equal(context.sent[0].scores[0].nick,'Déjà partagé')
 assert.equal(context.sent[0].scores[0].notes,undefined)
 assert.equal(context.sent[0].scores[0].pid,undefined)
 assert.equal(context.sent[0].scores[1].game,'Émeraude')
 assert.equal(context.sent[1].scores.length,2)
 assert.equal(context.sent[1].scores[0].game,'HeartGold')
 assert.equal(context.sent[1].scores[0].nick,undefined)
 assert.equal(context.sent[1].scores[1].game,'Émeraude')
})
test('the same checked score does not silently disclose newer private capture details',async()=>{
 const context=sandbox()
 await vm.runInContext(`(async()=>{
  S.catches=[{sp:25,game:'HeartGold',n:16,nick:'Nouveau surnom',nature:'Modeste',notes:'secret'}]
  selectScores({id:'fixture',name:'Rival',mine:[{pokemon:'Pikachu',gen:1,game:'HeartGold',method:'',n:16,date:'',nick:'Ancien surnom'}]})
  await $('#publish').onclick()
 })()`,context)
 const score=context.sent[0].scores[0]
 assert.equal(score.nick,'Ancien surnom')
 assert.equal(score.nature,undefined)
 assert.equal(score.notes,undefined)
})
test('workbook canonicalization recognizes unambiguous aliases and retains historical groups',()=>{
 const context=sandbox()
 const labels=vm.runInContext(`['PKM HGSS','PKM Emeraude','heartgold ','Épée','ULTRA SOLEIL','Noir/Blanc','Onglet libre'].map(workbookGameLabel)`,context)
 assert.deepEqual(Array.from(labels),['HeartGold / SoulSilver','Émeraude','HeartGold','Épée','Ultra-Soleil','Noir / Blanc','Onglet libre'])
})
