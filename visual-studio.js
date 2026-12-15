const visualKey=KEY+'.visual'
const visualDefaults={model:'capture',format:'square',accent:'#65dfce',background:'#172431',transparent:false,
 title:'',author:'',capture:'',goal:'',year:'',yearHero:'',team:[],fields:{game:true,ball:true,method:true,date:true,count:true,phases:true,missing:true,time:true}}
let visualDraft
try{visualDraft=JSON.parse(localStorage.getItem(visualKey)||'null')}catch{}
const visual={...visualDefaults,...visualDraft,fields:{...visualDefaults.fields,...visualDraft?.fields}}
const visualModels={capture:'Carte de capture',recap:'Bilan de shasse',team:'Dream Team / Objectif'}
const visualSprites=new Map()
function loadVisualSprite(url){
 if(!visualSprites.has(url)){
  const image=new Image()
  image.crossOrigin='anonymous'
  const load=new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Un sprite n’a pas pu être chargé.')),7000)
   image.onload=()=>{clearTimeout(timeout);resolve(image)}
   image.onerror=()=>{clearTimeout(timeout);reject(Error('Un sprite n’a pas pu être chargé.'))}
   image.src=url
  }).catch(error=>{visualSprites.delete(url);throw error})
  visualSprites.set(url,load)
 }
 return visualSprites.get(url)
}
function saveVisualDraft(){
 try{localStorage.setItem(visualKey,JSON.stringify(visual))}catch{}
}
function openVisual(model,id){
 visual.model=model
 if(model==='team')visual.goal=String(id)
 else visual.capture=id
 saveVisualDraft()
 tab='visual';render();window.scrollTo(0,0)
}
function visualButton(model,id){
 return `<button data-a="visual" data-model="${model}" data-v="${esc(id)}">Créer un visuel</button>`
}
function visualSettings(root){
 const models=Object.entries(visualModels)
 if(annualYears().length)models.push(['annual',new Date().getMonth()===11?'Mon année shiny · Décembre':'Mon année shiny · Archives'])
 else if(visual.model==='annual')visual.model='capture'
 const team=visual.model==='team',annual=visual.model==='annual'
 const choices=S.catches.filter(c=>visual.model!=='recap'||c.huntSummary)
 const names=choices.map(c=>[c.id,c.nick?c.nick+' · '+name(c.sp):name(c.sp)])
 const check=(key,label)=>`<label class="row"><input type="checkbox" name="${key}" ${visual.fields[key]?'checked':''}>${label}</label>`
 root.innerHTML=`
 <div class="visual-layout">
 <div class="visual-controls visual-source">
 <label>Modèle<select name="model">${opts(models,visual.model)}</select></label>
 ${!annual&&new Date().getMonth()===11?'<button type="button" class="pri" id="yearInReview">Créer mon bilan de l’année</button>':''}
 ${annual?annualSource():team?`<label>Source<select name="goal">${opts(S.albums.map((a,i)=>[String(i),a.title]),visual.goal,'Équipe personnalisée')}</select></label>
 ${visual.goal===''?`<div class="visual-slots">${Array.from({length:6},(_,i)=>`<label>Place ${i+1}<select name="slot${i}">${opts(names,visual.team[i]||'','À trouver')}</select></label>`).join('')}</div>`:''}`
 :`<label>Exemplaire<select name="capture">${opts(names,visual.capture,'Choisir une capture')}</select></label>
 ${!choices.length?'<p class="mut">Aucune capture disponible pour ce modèle.</p>':''}`}
 </div><div class="visual-controls visual-custom">
 <details open><summary>Personnaliser</summary>
 <label>Titre<input name="title" maxlength="70" value="${esc(visual.title)}" placeholder="Titre du modèle"></label>
 <label>Pseudo<input name="author" maxlength="40" value="${esc(visual.author)}" placeholder="Facultatif"></label>
 ${annual?'<p class="mut">Carte annuelle · Portrait 1080 × 1350</p>':`<label>Format<select name="format">${opts([['square','Carré · 1080 × 1080'],['portrait','Portrait · 1080 × 1350']],visual.format)}</select></label>`}
 <div class="row"><label>Accent<input name="accent" type="color" value="${esc(visual.accent)}"></label><label>Fond<input name="background" type="color" value="${esc(visual.background)}"></label></div>
 <label class="inline-check"><input name="transparent" type="checkbox" ${visual.transparent?'checked':''}>Fond transparent</label>
 </details>
 <details><summary>Informations affichées</summary>${annual?(check('game','Jeu')+check('ball','Ball')+check('method','Méthode')+check('count','Rencontres et records')+check('time','Temps de shasse')):team?check('missing','Emplacements manquants'):check('game','Jeu')+check('ball','Ball')+check('method','Méthode')+check('date','Date')+check('count','Rencontres')+(visual.model==='recap'?check('phases','Phases et durée'):'')}</details>
 </div><div class="visual-output"><canvas id="visualCanvas" aria-label="Aperçu de la carte"></canvas>
 <p id="visualStatus" class="mut" role="status"></p><button type="button" class="pri" id="visualDownload" disabled>Exporter en PNG</button></div>
 </div>`
}
function renderVisual(root){
 visualSettings(root)
 const annualLink=root.querySelector('#yearInReview')
 if(annualLink)annualLink.onclick=()=>{
  visual.model='annual';visual.year=String(new Date().getFullYear());saveVisualDraft();renderVisual(root)
 }
 const canvas=root.querySelector('canvas'),status=root.querySelector('#visualStatus'),button=root.querySelector('#visualDownload')
 let token=0
 async function preview(){
  const rev=++token
  button.disabled=true
  status.textContent='Préparation de l’aperçu…'
  try{
   const data=await getVisualData()
   if(rev!==token||!root.isConnected)return
   drawVisualCard(canvas,data)
   status.textContent=data.ready?'':data.annual?'Aucune capture datée pour cette année.':'Choisis une capture pour créer ton visuel.'
   button.disabled=!data.ready
  }catch(error){
   if(rev===token&&root.isConnected)status.textContent=error.message+' Vérifie ta connexion puis réessaie.'
  }
 }
 root.oninput=e=>{
  const field=e.target,key=field.name
  if(!key)return
  const value=field.type==='checkbox'?field.checked:field.value
  if(key.startsWith('slot'))visual.team[Number(key.slice(4))]=value
  else if(Object.hasOwn(visual.fields,key))visual.fields[key]=value
  else visual[key]=value
  saveVisualDraft()
  if(key==='model'||key==='goal'||key==='year')renderVisual(root)
  else preview()
 }
 button.onclick=()=>canvas.toBlob(blob=>{
  if(blob)download(blob,'MonShinyDex-'+(visual.model==='annual'?'Annee-'+annualYear():visual.model)+'.png')
  else status.textContent='Impossible de créer le PNG.'
 },'image/png')
 preview()
}
async function getVisualData(){
 const owned=got()
 const capture=S.catches.find(c=>c.id===visual.capture&&(visual.model!=='recap'||c.huntSummary))
 const goal=visual.goal===''?null:S.albums[Number(visual.goal)]
 const image=c=>c&&!hidden(c.sp,owned)?loadVisualSprite(sprite(formSprite(c.sp,c.form))):null
 if(visual.model==='annual')return annualVisualData(image)
 if(visual.model==='team'){
  let members=goal?goalMembers(goal,owned).map(m=>({capture:m.c,label:m.mask?'?':m.label}))
   :Array.from({length:6},(_,i)=>{
    const capture=S.catches.find(c=>c.id===visual.team[i])
    return {capture,label:capture?(capture.nick||name(capture.sp)):'À trouver'}
   })
  const total=members.length,ownedCount=members.filter(m=>m.capture).length
  if(!visual.fields.missing)members=members.filter(m=>m.capture)
  const shown=members.slice(0,12)
  return {ready:true,title:visual.title||(goal?.title||'Dream Team'),detail:ownedCount+' / '+total+' shiny',extra:members.length-shown.length,
   members:await Promise.all(shown.map(async m=>({...m,image:await image(m.capture)})))}
 }
 if(!capture)return {ready:false,title:visual.title||visualModels[visual.model]}
 const recap=visual.model==='recap'?huntRecapData(capture):null
 const ballMarkup=visual.fields.ball?captureBall(capture.ball):''
 const ballUrl=/src="([^"]+)"/.exec(ballMarkup)?.[1]
 const [portrait,ball]=await Promise.all([image(capture),ballUrl?loadVisualSprite(ballUrl):null])
 const d=/^\d{4}-\d{2}-\d{2}$/.test(capture.date||'')?capture.date.split('-').reverse().join('/'):capture.date
 const fields=[
  ['game','Jeu',capture.game],['ball','Ball',capture.ball],['method','Méthode',capture.method],
  ['date','Date',d],['count','Rencontres',capture.n>0&&!recap?encounterCount(capture.n):'']
 ].filter(([key,,value])=>visual.fields[key]&&value)
 return {ready:true,title:visual.title||capture.nick||name(capture.sp),portrait,ball,fields,
  recap:recap?{...recap,rows:visual.fields.phases?recap.rows:[]}:null}
}
function drawVisualCard(canvas,data){
 if(data.annual)return drawAnnualVisual(canvas,data)
 const w=480,h=visual.format==='portrait'?600:480,k=1080/w
 canvas.width=w*k;canvas.height=h*k
 const ctx=canvas.getContext('2d')
 ctx.scale(k,k);ctx.imageSmoothingEnabled=false
 const bw=visual.transparent?'#121e2a':visual.background
 if(!visual.transparent){ctx.fillStyle=bw;ctx.fillRect(0,0,w,h)}
 const light=color=>[1,3,5].reduce((sum,i,j)=>sum+[.213,.715,.072][j]*parseInt(color.slice(i,i+2),16),0)>155
 const fg=light(bw)?'#101a23':'#eff8ff'
 const accent=light(bw)?'#153c40':visual.accent
 function text(value,x,y,size,weight=500,color=fg,max=w-48,align='left'){
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`
  ctx.fillText(String(value??''),x,y,max)
 }
 function line(y){
  ctx.strokeStyle=fg;ctx.globalAlpha=.22;ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(w-24,y);ctx.stroke();ctx.globalAlpha=1
 }
 text(visualModels[visual.model],24,33,15,700,accent)
 text(visual.author||'MonShinyDex',w-24,h-20,12,650,fg,300,'right')
 if(data.members){
  text(data.title,w/2,80,31,750,fg,w-48,'center')
  text(data.detail,w/2,107,16,700,accent,360,'center')
  const rows=Math.max(1,Math.ceil(data.members.length/3)),cell=(h-155)/rows
  data.members.forEach((member,i)=>{
   const x=24+(i%3)*144+72,y=123+Math.floor(i/3)*cell
   const size=Math.min(110,cell-22)
   if(member.image)ctx.drawImage(member.image,x-size/2,y,size,size)
   else text('?',x,y+size*.7,28,600,accent,100,'center')
   text(member.label,x,y+size+13,13,650,fg,128,'center')
  })
  if(data.extra)text('+'+data.extra+' autres cibles',24,h-20,12)
  return
 }
 const recap=data.recap
 const spriteSize=recap?96:138
 if(data.portrait)ctx.drawImage(data.portrait,w/2-spriteSize/2,42,spriteSize,spriteSize)
 if(data.ball)ctx.drawImage(data.ball,w/2-spriteSize/2-9,43,24,24)
 const titleY=recap?157:206
 text(data.title,w/2,titleY,32,750,fg,w-48,'center')
 let y=titleY+27
 if(recap){
  if(visual.fields.count){text(recap.count+' rencontres',w/2,y,23,750,accent,w-48,'center');y+=27}
  if(visual.fields.phases){text(recap.time+' · Phase '+recap.phase,w/2,y,14,600,fg,w-48,'center');y+=23}
 }
 for(const [,label,value] of data.fields||[]){
  line(y);y+=19;text(label,24,y,13,650);text(value,w-24,y,14,550,fg,290,'right');y+=12
 }
 if(recap?.rows.length){
  const max=Math.max(1,Math.floor((h-58-y)/31))
  const rows=recap.rows.slice(-max)
  if(rows.length<recap.rows.length){text('+'+(recap.rows.length-rows.length)+' phase(s) précédente(s)',24,y+12,12,600,accent);y+=20}
  rows.forEach(row=>{
   line(y);text(row.label,24,y+13,12,700,row.finish?accent:fg,145)
   text(row.detail,140,y+13,12,500,fg,245)
   text(row.count,w-24,y+13,13,750,fg,65,'right')
   y+=28
  })
 }
}
