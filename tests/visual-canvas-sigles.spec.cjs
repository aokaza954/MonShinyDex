/* NODE_PATH=<directory containing @napi-rs/canvas> node --test tests/visual-canvas-sigles.spec.cjs */
const {test}=require('node:test')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const root=join(__dirname,'..')
test('Visuel: sigles réels, compatibilité ancienne et rendu Bingo à 16 %',async()=>{
 const context=vm.createContext({
  KEY:'test',localStorage:{getItem:()=>null},document:{createElement:()=>createCanvas(1,1)},
  S:{albums:[{game:'HeartGold / SoulSilver',title:'Bingo',ids:[25,26]}],catches:[]},
  got:()=>new Set([25,26]),goalMembers:()=>[
   {id:25,c:{game:'HeartGold'}},{id:26,c:{game:'HeartGold / SoulSilver'}}
  ],
  sprite:()=> './icon-180.png',name:()=> 'Pikachu',formSprite:()=>25,hidden:()=>false,captureBall:()=>'',createCanvas
 })
 for(const file of ['games.js','visual-psd.js','visual-studio.js','bingo-visual.js','annual-visual.js']){
  vm.runInContext(readFileSync(join(root,file),'utf8'),context,{filename:file})
 }
 context.readImage=url=>loadImage(readFileSync(join(root,url)))
 const result=await vm.runInContext(`(async()=>{
  loadVisualSprite=readImage
  visual.model='bingo';visual.bingoGoal='0'
  const data=await getVisualData()
  const canvas=createCanvas(1,1)
  let sigilSize=0
  const draw=drawGameSigil
  drawGameSigil=(ctx,img,x,y,size)=>{sigilSize=size;return draw(ctx,img,x,y,size)}
  drawVisualCard(canvas,data)
  const before=canvas.toBuffer('image/png')
  const bingoSize=sigilSize
  visual.fields.game=false
  drawVisualCard(canvas,data)
  const after=canvas.toBuffer('image/png')
  visual.model='capture';visual.capture='sample';visual.fields.game=true
  S.catches=[{id:'sample',sp:25,game:'HeartGold / SoulSilver'}]
  visual.cardGame='SoulSilver'
  const card=await getVisualData()
  drawVisualCard(canvas,card)
  const cardPng=canvas.toBuffer('image/png').toString('hex',0,8)
  const cardGame=card.fields.find(row=>row[0]==='game')[2]
  const originalGame=S.catches[0].game
  return {cardPng,cardGame,originalGame,cardSigil:!!card.sigil,sigilSize:bingoSize,game:data.cells[0].game,known:!!data.cells[0].sigil,legacy:data.cells[1].game,legacySigil:data.cells[1].sigil?.length,png:before.toString('hex',0,8),changed:!before.equals(after),
   missing:!!await loadGameSigil('Pokémon GO'),other:!!await loadGameSigil('SoulSilver')}
 })()`,context)
 assert.equal(result.cardPng,'89504e470d0a1a0a')
 assert.equal(result.cardGame,'SoulSilver')
 assert.equal(result.cardSigil,true)
 assert.equal(result.originalGame,'HeartGold / SoulSilver')
 assert.equal(result.known,true)
 assert.equal(result.game,'HeartGold')
 assert.equal(result.legacy,'HeartGold / SoulSilver')
 assert.equal(result.legacySigil,2)
 assert.equal(result.missing,false)
 assert.equal(result.other,true)
 assert.equal(result.png,'89504e470d0a1a0a')
 assert.equal(result.changed,true)
 assert.ok(Math.abs(result.sigilSize-(1000-36)/3*.16)<1e-8)
})

