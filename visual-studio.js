const visualKey=KEY+'.visual'
const visualThemes={
 default:{label:'Par défaut',accent:'#65dfce',background:'#172431'},
 night:{label:'Nuit',accent:'#9fb5ff',background:'#10162a'},
 gold:{label:'Doré',accent:'#f2c75e',background:'#2b241a'},
 master:{label:'Master Ball',accent:'#df96ff',background:'#26143b'},
 light:{label:'Clair',accent:'#146760',background:'#f0f7f6'},
 winter:{label:'Hiver',accent:'#d2f3ff',background:'#0a1a2e'},
 sakura:{label:'Sakura',accent:'#ffb3d1',background:'#2a1626'},
 ocean:{label:'Océan',accent:'#5fe0f0',background:'#062a3a'},
 autumn:{label:'Automne',accent:'#ffa352',background:'#2b180d'},
 forest:{label:'Forêt',accent:'#8fe39a',background:'#0e2418'},
 gameboy:{label:'Game Boy',accent:'#9bbc0f',background:'#0f380f'}
}
const visualDefaults={model:'capture',format:'square',accent:'#65dfce',background:'#172431',transparent:false,
 title:'',author:'',capture:'',cardGame:'',goal:'',year:'',yearHero:'',seasonKind:'winter',seasonPeriod:'',bingoGoal:'',bingoSize:'auto',bingoPattern:'sparkles',bingoShadow:'shadow',bingoFree:true,favorite:'',favoriteTitle:'',seasonHero:'',team:[],fields:{game:true,ball:true,method:true,date:true,count:true,phases:true,missing:true,time:true,lines:true}}
let visualDraft
try{visualDraft=JSON.parse(localStorage.getItem(visualKey)||'null')}catch{}
const visual={...visualDefaults,...visualDraft,fields:{...visualDefaults.fields,...visualDraft?.fields}}
if(!visual.theme)visual.theme=Object.keys(visualThemes).find(key=>{
 const theme=visualThemes[key]
 return theme.accent===visual.accent&&theme.background===visual.background
})||'custom'
if(visual.theme==='winter'&&visual.accent==='#a6e9ff'&&visual.background==='#172c48'){
 visual.accent=visualThemes.winter.accent
 visual.background=visualThemes.winter.background
 saveVisualDraft()
}
function visualRgb(hex){
 return /^[#][0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)):[23,36,49]
}
function visualLuminance(rgb){
 return rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  .reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0)
}
function visualInk(background,selected){
 const base=visualLuminance(visualRgb(background))
 const contrast=rgb=>{
  const l=visualLuminance(rgb)
  return (Math.max(base,l)+.05)/(Math.min(base,l)+.05)
 }
 const foreground=contrast([0,0,0])>contrast([255,255,255])?'#000000':'#ffffff'
 const target=visualRgb(foreground),source=visualRgb(selected)
 for(let step=0;step<=20;step++){
  const color=source.map((value,i)=>Math.round(value+(target[i]-value)*step/20))
  if(contrast(color)>=4.5)return {foreground,accent:'#'+color.map(v=>v.toString(16).padStart(2,'0')).join('')}
 }
 return {foreground,accent:foreground}
}
const visualModels={capture:'Carte de capture',recap:'Bilan de shasse',team:'Dream Team / Objectif',seasonal:'Mois / Saison',bingo:'Bingo Card'}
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
function loadGameSigil(game){
 const url=gameSigilPath(game)
 return url?loadVisualSprite(url).catch(()=>null):Promise.resolve(null)
}
function drawGameSigil(ctx,image,x,y,size){
 if(!image)return
 const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height
 if(!w||!h)return
 const ratio=size/Math.max(w,h)
 ctx.save();ctx.imageSmoothingEnabled=true
 ctx.drawImage(image,x+(size-w*ratio)/2,y+(size-h*ratio)/2,w*ratio,h*ratio)
 ctx.restore()
}
function saveVisualDraft(){
 try{localStorage.setItem(visualKey,JSON.stringify(visual))}catch{}
}
function openVisual(model,id){
 visual.model=model
 if(model==='team')visual.goal=String(id)
 else if(model==='bingo')visual.bingoGoal=String(id)
 else {visual.capture=id;visual.cardGame=''}
 saveVisualDraft()
 tab='visual';render();window.scrollTo(0,0)
}
function visualButton(model,id){
 return `<button data-a="visual" data-model="${model}" data-v="${esc(id)}">Créer un visuel</button>`
}
function syncVisualTheme(root){
 root.querySelector('#themeStatus').textContent=visualThemes[visual.theme]?.label||'Personnalisé'
 for(const button of root.querySelectorAll('[data-visual-theme]')){
  button.setAttribute('aria-pressed',String(button.dataset.visualTheme===visual.theme))
 }
}
function teamSlot(i){
 const c=S.catches.find(c=>c.id===visual.team[i])
 return c?`${img(c.sp,c.form,c.sex)}<span>${esc(c.nick||name(c.sp))}</span>`:`+ Place ${i+1}`
}
function bindTeamPicker(root,preview){
 const slots=root.querySelector('.visual-slots')
 if(!slots)return
 const dialog=root.querySelector('.team-picker')
 const search=dialog.querySelector('input'),list=dialog.querySelector('.team-results')
 const more=dialog.querySelector('[data-more]')
 let slot,results,shown
 function append(){
  const fragment=results.slice(shown,shown+50).map(({c,index})=>
   `<button type="button" data-choice="${esc(c.id)}">${img(c.sp,c.form,c.sex)}<span>${esc([c.nick,name(c.sp),c.form,c.game,c.date].filter(Boolean).join(' · '))} · n° ${index+1}</span></button>`
  ).join('')
  list.insertAdjacentHTML('beforeend',fragment)
  shown+=50
  more.hidden=shown>=results.length
 }
 const normalize=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
 function filter(){
  const q=normalize(search.value.trim())
  results=S.catches.map((c,index)=>({c,index})).filter(({c})=>
   !q||normalize([name(c.sp),c.nick,c.game,c.form,c.sp].join(' ')).includes(q))
  shown=0
  list.textContent=results.length?'':'Aucun exemplaire trouvé.'
  list.scrollTop=0
  append()
 }
 slots.onclick=e=>{
  slot=e.target.closest('[data-slot]')
  if(!slot)return
  search.value=''
  filter()
  dialog.showModal()
  search.focus()
 }
 search.oninput=filter
 more.onclick=append
 dialog.onclose=()=>{list.replaceChildren();results=[]}
 dialog.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button===more)return
  if(button.hasAttribute('data-choice')){
   const i=Number(slot.dataset.slot)
   visual.team[i]=button.dataset.choice
   slot.innerHTML=teamSlot(i)
   saveVisualDraft()
   preview()
  }
  dialog.close()
 }
}
function visualSettings(root){
 const models=Object.entries(visualModels)
 if(annualYears().length)models.push(['annual',new Date().getMonth()===11?'Mon année shiny · Décembre':'Mon année shiny · Archives'])
 else if(visual.model==='annual')visual.model='capture'
 const team=visual.model==='team',annual=visual.model==='annual',seasonal=visual.model==='seasonal',bingo=visual.model==='bingo'
 const period=annual||seasonal
 const choices=team?[]:S.catches.filter(c=>visual.model!=='recap'||c.huntSummary)
 const names=choices.map(c=>[c.id,c.nick?c.nick+' · '+name(c.sp):name(c.sp)])
 const check=(key,label)=>`<label class="row"><input type="checkbox" name="${key}" ${visual.fields[key]?'checked':''}>${label}</label>`
 root.innerHTML=`
 <div class="visual-layout">
 <div class="visual-controls visual-source">
 <label>Modèle<select name="model">${opts(models,visual.model)}</select></label>
 ${!annual&&new Date().getMonth()===11?'<button type="button" class="pri" id="yearInReview">Créer mon bilan de l’année</button>':''}
 ${annual?annualSource():seasonal?seasonalSource():bingo?bingoSource():team?`<label>Source<select name="goal">${opts(S.albums.map((a,i)=>[String(i),a.title]),visual.goal,'Équipe personnalisée')}</select></label>
 ${visual.goal===''?`<div class="visual-slots">${Array.from({length:6},(_,i)=>`<button type="button" data-slot="${i}">${teamSlot(i)}</button>`).join('')}</div>
 <dialog class="team-picker" aria-label="Choisir un exemplaire">
 <label>Rechercher un Pokémon<input type="search" placeholder="Espèce, surnom, jeu ou numéro"></label>
 <div class="row"><button type="button" data-choice="">Vider la place</button><button type="button">Fermer</button></div>
 <div class="team-results"></div><button type="button" data-more>Afficher la suite</button></dialog>`:''}`
 :`<label>Exemplaire<select name="capture">${opts(names,visual.capture,'Choisir une capture')}</select></label>
 ${choices.some(c=>c.id===visual.capture)?`<label>Version sur la carte<select name="cardGame">${gameOptions(visual.cardGame,'Jeu de la capture')}</select></label>`:''}
 ${!choices.length?'<p class="mut">Aucune capture disponible pour ce modèle.</p>':''}`}
 </div><div class="visual-controls visual-custom">
 <details open><summary>Personnaliser</summary>
 <label>Titre<input name="title" maxlength="70" value="${esc(visual.title)}" placeholder="Titre du modèle"></label>
 <label>Pseudo<input name="author" maxlength="40" value="${esc(visual.author)}" placeholder="Facultatif"></label>
 ${period?'<p class="mut">Carte · Portrait 1080 × 1350</p>':bingo?`<p class="mut">Carte · 1080 × ${bingoGrid(S.albums[Number(visual.bingoGoal)]?.ids.length||0).height}</p>`:`<label>Format<select name="format">${opts([['square','Carré · 1080 × 1080'],['portrait','Portrait · 1080 × 1350']],visual.format)}</select></label>`}
 <fieldset class="visual-themes"><legend>Thème · <span id="themeStatus"></span></legend>
 <div class="row">${Object.entries(visualThemes).map(([id,theme])=>`<button type="button" data-visual-theme="${id}" aria-pressed="false"><span aria-hidden="true" style="background:${theme.accent};border-color:${theme.background}"></span>${theme.label}</button>`).join('')}</div></fieldset>
 <div class="row"><label>Accent<input name="accent" type="color" value="${esc(visual.accent)}"></label><label>Fond<input name="background" type="color" value="${esc(visual.background)}"></label></div>
 <label class="inline-check"><input name="transparent" type="checkbox" ${visual.transparent?'checked':''}>Fond transparent</label>
 </details>
 <details><summary>Informations affichées</summary>${bingo?check('game','Sigle du jeu')+check('lines','Lignes complètes (BINGO)'):period?(check('game','Jeu')+check('ball','Ball')+check('method','Méthode')+check('count','Rencontres et records')+check('time','Temps de shasse')):team?check('missing','Emplacements manquants')+check('game','Sigle du jeu'):check('game','Jeu')+check('ball','Ball')+check('method','Méthode')+check('date','Date')+check('count','Rencontres')+(visual.model==='recap'?check('phases','Phases et durée'):'')}</details>
 </div><div class="visual-output"><canvas id="visualCanvas" aria-label="Aperçu de la carte"></canvas>
 <p id="visualStatus" class="mut" role="status"></p><div class="row visual-actions"><button type="button" class="pri" id="visualDownload" disabled>Exporter en PNG</button>
 <button type="button" id="visualPsd" disabled>Exporter en PSD</button>
 <button type="button" id="visualShare" disabled>Partager</button></div><p id="visualShareNote" class="mut" role="status"></p></div>
 </div>`
}
function renderVisual(root){
 visualSettings(root)
 syncVisualTheme(root)
 bindTeamPicker(root,preview)
 const annualLink=root.querySelector('#yearInReview')
 if(annualLink)annualLink.onclick=()=>{
  visual.model='annual';visual.year=String(new Date().getFullYear());saveVisualDraft();renderVisual(root)
 }
 const canvas=root.querySelector('canvas'),status=root.querySelector('#visualStatus'),button=root.querySelector('#visualDownload')
 const psdButton=root.querySelector('#visualPsd')
 let exporting=false,currentData=null
 const shareButton=root.querySelector('#visualShare'),shareNote=root.querySelector('#visualShareNote')
 const supportsShare=typeof navigator.share==='function'&&typeof navigator.canShare==='function'
 const noShare='Le partage de fichiers est indisponible sur ce navigateur. Tu peux télécharger le PNG.'
 shareNote.textContent=supportsShare?'':noShare
 let token=0,shareFile=null
 const filename=()=> 'MonShinyDex-'+(visual.model==='annual'?'Annee-'+annualYear():visual.model==='seasonal'?'Saison-'+selectedSeasonPeriod():visual.model)+'.png'
 function prepareShare(rev){
  if(!supportsShare)return
  const name=filename()
  canvas.toBlob(blob=>{
   if(rev!==token||!canvas.isConnected)return
   if(!blob){shareNote.textContent='Impossible de préparer le PNG pour le partage.';return}
   const file=new File([blob],name,{type:'image/png'})
   try{
    if(navigator.canShare({files:[file]})){
     shareFile=file;shareButton.disabled=false;return
    }
   }catch{}
   shareNote.textContent=noShare
  },'image/png')
 }
 shareButton.onclick=async()=>{
  if(!shareFile)return
  try{await navigator.share({files:[shareFile]})}
  catch(error){
   if(error.name!=='AbortError')shareNote.textContent='Impossible de partager cette image. Tu peux télécharger le PNG.'
  }
 }
 async function preview(){
  const rev=++token
  button.disabled=true
  psdButton.disabled=true
  currentData=null
  shareButton.disabled=true
  shareFile=null
  shareNote.textContent=supportsShare?'':noShare
  status.textContent='Préparation de l’aperçu…'
  try{
   const data=await getVisualData()
   if(rev!==token||!root.isConnected)return
   drawVisualCard(canvas,data)
   status.textContent=data.ready?'':data.message||(data.annual?'Aucune capture datée pour cette période.':'Choisis une capture pour créer ton visuel.')
   button.disabled=!data.ready
   psdButton.disabled=exporting||!data.ready
   if(data.ready){currentData=data;prepareShare(rev)}
  }catch(error){
   if(rev===token&&root.isConnected)status.textContent=error.message+' Vérifie ta connexion puis réessaie.'
  }
 }
 for(const button of root.querySelectorAll('[data-visual-theme]'))button.onclick=()=>{
  const key=button.dataset.visualTheme,theme=visualThemes[key]
  visual.theme=key;visual.accent=theme.accent;visual.background=theme.background
  root.querySelector('[name=accent]').value=theme.accent
  root.querySelector('[name=background]').value=theme.background
  syncVisualTheme(root);saveVisualDraft();preview()
 }
 psdButton.onclick=async()=>{
  if(!currentData||exporting)return
  const file=filename().replace(/\.png$/,'.psd')
  exporting=true
  psdButton.disabled=true
  psdButton.textContent='Encodage PSD…'
  try{download(await exportVisualPsd(canvas,currentData),file)}
  catch{alert('Impossible de créer le fichier PSD. Réessaie après actualisation.')}
  finally{
   exporting=false
   psdButton.disabled=!currentData
   psdButton.textContent='Exporter en PSD'
  }
 }
 root.oninput=e=>{
  const field=e.target,key=field.name
  if(!key)return
  const value=field.type==='checkbox'?field.checked:field.value
  if(key==='accent'||key==='background'){
   visual[key]=value;visual.theme='custom'
   syncVisualTheme(root)
  }else if(Object.hasOwn(visual.fields,key))visual.fields[key]=value
  else visual[key]=value
  if(key==='capture')visual.cardGame=''
  saveVisualDraft()
  if(key==='capture'||key==='model'||key==='goal'||key==='year'||key==='seasonKind'||key==='seasonPeriod'||key==='bingoGoal'||key==='bingoSize')renderVisual(root)
  else preview()
 }
 button.onclick=()=>{
  const name=filename()
  canvas.toBlob(blob=>{
   if(blob)download(blob,name)
   else status.textContent='Impossible de créer le PNG.'
  },'image/png')
 }
 preview()
}
async function getVisualData(){
 const owned=got()
 const capture=S.catches.find(c=>c.id===visual.capture&&(visual.model!=='recap'||c.huntSummary))
 const goal=visual.goal===''?null:S.albums[Number(visual.goal)]
 const image=c=>c&&!hidden(c.sp,owned)?loadVisualSprite(sprite(formSprite(c.sp,c.form,c.sex))):null
 if(visual.model==='annual')return annualVisualData(image)
 if(visual.model==='seasonal')return seasonalVisualData(image)
 if(visual.model==='bingo')return bingoVisualData()
 if(visual.model==='team'){
  let members=goal?goalMembers(goal,owned).map(m=>({capture:m.c,target:m.mask?null:m.id,label:m.mask?'?':m.label}))
   :Array.from({length:6},(_,i)=>{
    const capture=S.catches.find(c=>c.id===visual.team[i])
    return {capture,label:capture?(capture.nick||name(capture.sp)):'À trouver'}
   })
  const total=members.length,ownedCount=members.filter(m=>m.capture).length
  if(!visual.fields.missing)members=members.filter(m=>m.capture)
  const shown=members.slice(0,12)
  return {ready:true,title:visual.title||(goal?.title||'Dream Team'),detail:ownedCount+' / '+total+' shiny',extra:members.length-shown.length,
   members:await Promise.all(shown.map(async m=>{
    if(m.capture||!m.target){
     const game=visual.fields.game?m.capture?.game:''
     const [portrait,sigil]=await Promise.all([image(m.capture),game?loadGameSigil(game):null])
     return {...m,image:portrait,game,sigil}
    }
    const source=await loadVisualSprite(sprite(m.target)).catch(()=>null)
    if(!source)return {...m,image:null}
    const shadow=document.createElement('canvas')
    shadow.width=source.naturalWidth||source.width
    shadow.height=source.naturalHeight||source.height
    const ctx=shadow.getContext('2d')
    ctx.drawImage(source,0,0)
    ctx.globalCompositeOperation='source-in'
    ctx.fillStyle=visualInk(visual.transparent?'#121e2a':visual.background,visual.accent).foreground
    ctx.globalAlpha=.5
    ctx.fillRect(0,0,shadow.width,shadow.height)
    return {...m,image:shadow}
   }))}
 }
 if(!capture)return {ready:false,title:visual.title||visualModels[visual.model]}
 const recap=visual.model==='recap'?huntRecapData(capture):null
 const ballMarkup=visual.fields.ball?captureBall(capture.ball):''
 const ballUrl=/src="([^"]+)"/.exec(ballMarkup)?.[1]
 const game=visual.cardGame||capture.game
 const [portrait,ball,sigil]=await Promise.all([image(capture),ballUrl?loadVisualSprite(ballUrl):null,visual.fields.game?loadGameSigil(game):null])
 const d=/^\d{4}-\d{2}-\d{2}$/.test(capture.date||'')?capture.date.split('-').reverse().join('/'):capture.date
 const fields=[
  ['game','Jeu',game],['ball','Ball',capture.ball],['method','Méthode',capture.method],
  ['date','Date',d],['count','Rencontres',capture.n>0&&!recap?encounterCount(capture.n):'']
 ].filter(([key,,value])=>visual.fields[key]&&value)
 return {ready:true,title:visual.title||capture.nick||name(capture.sp),portrait,ball,sigil,fields,
  recap:recap?{...recap,rows:visual.fields.phases?recap.rows:[]}:null}
}
function drawVisualCard(canvas,data,layers){
 if(data.bingo)return drawBingoVisual(canvas,data,layers)
 if(data.annual)return drawAnnualVisual(canvas,data,layers)
 const w=480,h=visual.format==='portrait'?600:480,k=1080/w
 canvas.width=w*k;canvas.height=h*k
 const [back,frame,sprites,ctx]=visualContexts(canvas,k,layers)
 const bw=visual.transparent?'#121e2a':visual.background
 if(!visual.transparent){back.fillStyle=bw;back.fillRect(0,0,w,h)}
 const {foreground:fg,accent}=visualInk(bw,visual.accent)
 function text(value,x,y,size,weight=500,color=fg,max=w-48,align='left'){
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`
  ctx.fillText(String(value??''),x,y,max)
 }
 function line(y){
  frame.strokeStyle=fg;frame.globalAlpha=.22;frame.beginPath();frame.moveTo(24,y);frame.lineTo(w-24,y);frame.stroke();frame.globalAlpha=1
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
   if(member.image)sprites.drawImage(member.image,x-size/2,y,size,size)
   else text('?',x,y+size*.7,28,600,accent,100,'center')
   text(member.label,x,y+size+13,13,650,fg,128,'center')
   if(member.sigil)drawGameSigil(sprites,member.sigil,x+size/2-18,y+size-18,18)
   else if(member.game)text(member.game,x+size/2,y+size-1,9,800,fg,65,'right')
  })
  if(data.extra)text('+'+data.extra+' autres cibles',24,h-20,12)
  return
 }
 const recap=data.recap
 const spriteSize=recap?96:138
 if(data.portrait)sprites.drawImage(data.portrait,w/2-spriteSize/2,42,spriteSize,spriteSize)
 if(data.ball)sprites.drawImage(data.ball,w/2-spriteSize/2-9,43,24,24)
 if(data.sigil)drawGameSigil(sprites,data.sigil,w-100,51,76)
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
