let party='',visible=[]
const parties=()=>[...new Set(S.catches.map(c=>c.party).filter(Boolean))]
const regions={Alola:'19 20 26 27 28 37 38 50 51 52 53 74 75 76 88 89 103 105',Galar:'52 77 78 79 80 83 110 122 144 145 146 199 222 263 264 554 555 562 618',Hisui:'58 59 100 101 157 211 215 503 549 570 571 628 705 706 713 724',Paldea:'128 194'}
function regional(sp){
 return Object.keys(regions).filter(r=>regions[r].split(' ').includes(String(sp)))
}
function formFields(c){
 const forms=displayForms[c.sp]
 if(forms){
  const choices=forms.map(([label])=>label)
  // Conserver à l’identique les anciens libellés, même les alias.
  if(c.form&&!choices.includes(c.form))choices.push(c.form)
  return `<label>Forme<select name="form">${opts(choices,c.form,'Non renseignée')}</select></label>${field('Partie','party',c.party)}`
 }
 return `<label>Forme<input name="form" list="variants" value="${esc(c.form)}"><datalist id="variants">${opts(regional(c.sp))}</datalist></label>${field('Partie','party',c.party)}`
}
function panel(title,body){
 dlg.innerHTML=`<div class="row heading"><h2>${esc(title)}</h2><button data-a="close">Fermer</button></div>${body}`
 if(!dlg.open)dlg.showModal()
}
function record(h,sp,result,total,nick,captureId){
 S.journal.unshift({target:h.sp,game:h.game,place:h.place,method:h.method,sp,result,n:h.n,total,nick,captureId,date:new Date().toLocaleDateString('fr-FR')})
}
function phase(h){
 const choices=SPECIES.filter(([id])=>id!==h.sp).map(([id,label])=>[id,hidden(id,got())?'#'+id:label])
 panel('Terminer la phase '+(h.phases+1),`<form>${sel('Shiny hors cible','sp',choices,'','Choisir un Pokémon')}
 <label class="row"><input type="checkbox" name="missed">Shiny raté / non capturé</label>
 ${field('Surnom (facultatif)','nick','')}
 <p>${encounterCount(h.n)} rencontres seront conservées dans le cumul. La phase suivante commencera à 0.</p>
 <div class="row"><button class="pri">Valider la phase</button><button type="button" data-a="close">Annuler</button></div></form>`)
 const form=dlg.querySelector('form'),species=form.elements.sp,missed=form.elements.missed
 species.required=true
 missed.onchange=()=>{species.required=!missed.checked;form.elements.nick.disabled=missed.checked}
 form.onsubmit=e=>{
  e.preventDefault()
  const sp=Number(species.value)||null
  const result=missed.checked?'Shiny raté':'Shiny hors cible capturé'
  const nick=missed.checked?'':form.elements.nick.value.trim()
  const captureId=missed.checked?undefined:uid()
  const entry={number:h.phases+1,sp,n:h.n,result,nick,journaled:true,captureId}
  record(h,sp,result,undefined,nick,captureId)
  h.phaseLog=[...(Array.isArray(h.phaseLog)?h.phaseLog:[]),entry]
  if(!missed.checked&&sp)S.catches.push({
   id:captureId,sp,nick,game:h.game,method:h.method,place:h.place,date:new Date().toLocaleDateString('sv'),
   n:h.n,time:0,notes:`Phase ${entry.number} · shasse de ${name(h.sp)}`
  })
  h.phases++
  h.total+=h.n
  h.n=0
  save(false,captureId&&sp?[[null,S.catches.at(-1)]]:[]);dlg.close();render()
 }
}
function forms(){
 const rows=[]
 for(const [sp,n] of SPECIES){
  const variants=regional(sp)
  if(!variants.length)continue
  for(const r of ['',...variants]){
   const owned=S.catches.some(c=>c.sp===sp&&regionalMatch(c,r))
   rows.push(`<button data-a="new" data-v="${sp}" data-region="${r}" class="${owned?'got':''}">${owned?'✓ ':''}${S.spoil&&!owned?'#'+sp:esc(n)} · ${r||'Origine'}</button>`)
  }
 }
 panel('Formes régionales',`<p>${rows.filter(x=>x.includes('✓')).length} / ${rows.length} formes · Cliquez pour ajouter une capture</p><div class="row">${rows.join('')}</div>`)
}
const goalModels={
 ...Object.fromEntries([1,152,252,387,495,650,722,810,906].map((n,i)=>['Starters '+(i+1)+'G',[n,n+3,n+6]])),
 'Oiseaux légendaires':[144,145,146],
 'Fauves légendaires':[243,244,245],
 'Golems de Hoenn':[377,378,379],
 'Trio météo':[382,383,384],
 'Gardiens des lacs':[480,481,482],
 'Trio de la création':[483,484,487],
 'Trio des dragons d’Unys':[643,644,646],
 'Évolutions d’Évoli':[134,135,136,196,197,470,471,700],
 ...Object.fromEntries(Array.from({length:9},(_,i)=>['Génération '+(i+1),SPECIES.filter(s=>s[2]===i+1).map(s=>s[0])])),
 'Dream Team Quest':[]
}
// Keep legacy ids for backup/export compatibility; targets are ordered slots.
function goalTargets(a){
 return Array.isArray(a.targets)?a.targets.map(t=>({id:t.id,form:knownForm(t.id,t.form)?.[0]||t.form||''})):(a.ids||[]).map(id=>({id,form:''}))
}
function validGoalTargets(a){
 return Array.isArray(a.ids)&&a.ids.every(id=>BY.has(id))&&(!Object.hasOwn(a,'targets')||
  Array.isArray(a.targets)&&a.targets.length===a.ids.length&&a.targets.every((t,i)=>t&&t.id===a.ids[i]&&typeof t.form==='string'&&(!t.form||!!knownForm(t.id,t.form))))
}
function goalMembers(a,owned){
 const targets=goalTargets(a),byId=new Map(),used=new Map(),matched=new Map()
 const add=(id,c)=>{if(!byId.has(id))byId.set(id,[]);byId.get(id).push(c)}
 for(const c of S.catches){
  if(gameInScope(c.game,a.game))add(c.sp,c)
  if(a.mode==='living')continue
  for(const id of new Set(c.pastSpecies||[])){
   if(id===c.sp)continue
   const snapshot=(Array.isArray(c.pastForms)?c.pastForms:[]).find(x=>x?.sp===id)
   const past={...c,sp:id,form:snapshot?.form||'',sex:snapshot?.sex||'',game:snapshot?.game||c.game,evolved:true}
   if(gameInScope(past.game,a.game))add(id,past)
  }
 }
 // Reserve exact forms before flexible slots, and count distinct specimens per species.
 const order=targets.map((_,i)=>i).sort((a,b)=>Number(!!targets[b].form)-Number(!!targets[a].form))
 for(const i of order){
  const t=targets[i],seen=used.get(t.id)||new Set();used.set(t.id,seen)
  const candidates=(byId.get(t.id)||[]).filter(c=>!seen.has(c.id)&&(!t.form||knownForm(t.id,c.form)?.[0]===t.form))
  const c=candidates.filter(c=>!c.evolved).at(-1)||candidates.at(-1)
  if(c){seen.add(c.id);matched.set(i,c)}
 }
 return targets.map((t,i)=>{
  const c=matched.get(i),mask=!c&&(hidden(t.id,owned)||S.spoil&&!!t.form)
  return {id:t.id,c,form:t.form,mask,label:mask?'#'+t.id:name(t.id)+(t.form?' · '+t.form:'')}
 })
}
function albums(){
 if(dlg.open)dlg.close()
 tab='albums'
 render()
}
function renderAlbums(page){
 const owned=got()
 let complete=0
 const cards=S.albums.map((a,i)=>{
  const members=goalMembers(a,owned),count=members.filter(m=>m.c).length
  const done=count===members.length
  if(done)complete++
  return `<article class="goal"><h3>${esc(a.title)}</h3><div class="row"><small class="mut">${esc(a.game||'Tous les jeux')} · ${a.mode==='living'?'Living Dex strict':'Historique'}</small><strong>${done?'✦ Terminé · ':''}${count} / ${members.length}</strong></div>
  <progress aria-label="Progression" value="${count}" max="${members.length}"></progress>
  <div class="targets">${members.map(({id,c,form,mask,label},slot)=>`<button class="${c?'owned':'missing'}" data-member="${id}" data-slot-index="${slot}" data-index="${i}">${mask?'<span>?</span>':img(id,c?.form||form,c?.sex)}${esc(label)}<small>${c?(c.evolved?'✓ Évolué':'✓ Voir'):'＋ Shasser'}</small></button>`).join('')}</div>
  <div class="row"><button data-album="${i}">Modifier</button><button data-png="${i}">Exporter en PNG</button>${visualButton('team',i)}<button data-a="visual" data-model="bingo" data-v="${i}">Créer un bingo</button></div></article>`
 }).join('')
 page.innerHTML=`<div class="row"><button class="pri" id="createObjective">+ Nouvel objectif</button><b>${complete} / ${S.albums.length} objectifs terminés</b></div><div class="goals">${cards||'<p>Choisis un trio de starters, une Dream Team Quest ou crée ta propre liste. Tes captures compteront automatiquement.</p>'}</div>`
 presetPicker(page)
 page.querySelector('#createObjective').onclick=()=>editAlbum(S.albums.length)
 page.querySelectorAll('[data-member]').forEach(b=>b.onclick=()=>{
  const id=+b.dataset.member,a=S.albums[b.dataset.index]
  const m=goalMembers(a,got())[Number(b.dataset.slotIndex)]
  if(m?.c)openCapture(m.c.id)
  else huntForm(id,undefined,GAMES.includes(a.game)?a.game:undefined,m?.form)
  dlg.insertAdjacentHTML('beforeend','<button data-tool="albums">← Mes objectifs</button>')
 })
 page.querySelectorAll('[data-png]').forEach(b=>b.onclick=async()=>{
  b.disabled=true;b.textContent='Création…'
  try{await goalImage(S.albums[b.dataset.png])}
  catch{alert('Export impossible. Vérifie ta connexion pour charger les sprites puis réessaie.')}
  finally{b.disabled=false;b.textContent='Exporter en PNG'}
 })
}
async function goalImage(a){
 const members=goalMembers(a,got()),cols=Math.min(members.length,members.length<=6?3:6)
 const canvas=document.createElement('canvas'),tile=document.createElement('canvas')
 canvas.width=Math.max(600,cols*190+30)
 for(let start=0;start<members.length;start+=60){
  const page=members.slice(start,start+60)
  canvas.height=130+Math.ceil(page.length/cols)*200
  const ctx=canvas.getContext('2d'),mid=canvas.width/2
  ctx.fillStyle='#101923';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.textAlign='center';ctx.fillStyle='#62e7f5';ctx.font='bold 30px system-ui'
  ctx.fillText(a.title,mid,48,canvas.width-50)
  ctx.fillStyle='#bfd0df';ctx.font='17px system-ui'
  ctx.fillText(`Chromalogue · ${a.game||'Tous les jeux'} · ${members.filter(m=>m.c).length} / ${members.length}`,mid,84,canvas.width-32)
  for(let i=0;i<page.length;i+=cols){
   const row=page.slice(i,i+cols)
   const pics=await Promise.all(row.map(async m=>{
    if(m.mask)return null
    const pic=new Image()
    pic.crossOrigin='anonymous';pic.src=sprite(formSprite(m.id,m.c?.form||m.form,m.c?.sex))
    await pic.decode()
    return pic
   }))
   const sigils=await Promise.all(row.map(m=>loadGameSigil(m.c?.game||a.game)))
   row.forEach(({c,label,mask},j)=>{
    let pic=pics[j]
    if(pic&&!c){
     const shade=document.createElement('canvas')
     shade.width=shade.height=96
     const g=shade.getContext('2d')
     g.drawImage(pic,0,0,96,96);g.globalCompositeOperation='source-in';g.fillStyle='#101923';g.fillRect(0,0,96,96)
     pic=shade
    }
    posterCard(tile,pic,(c?'✓ ':mask?'? ':'')+label)
    drawGameSigil(tile.getContext('2d'),sigils[j],141,120,27)
    ctx.drawImage(tile,mid-row.length*95+j*190+3,108+i/cols*200)
   })
  }
  const blob=await new Promise(resolve=>canvas.toBlob(resolve))
  if(!blob)throw Error()
  download(blob,'Chromalogue-objectif-'+(start/60+1)+'.png')
 }
}
function editAlbum(i){
 const a=S.albums[i]||{ids:[],title:''},targets=goalTargets(a),owned=got()
 let team=!!a.team,only=!!S.albums[i],picked=0
 panel('Mon objectif',`<div class="f">${!S.albums[i]?sel('Modèle','model',Object.keys(goalModels),'','Personnalisé'):''}${field('Titre','title',a.title)}${sel('Jeux pris en compte','scope',GAMES,a.game,'Tous les jeux')}${sel('Progression','mode',[['history','Historique des captures'],['living','Living Dex strict']],a.mode==='living'?'living':'history')}</div>
 <div id="goalEdit" class="row"><input id="search" placeholder="Nom ou numéro"><button id="only"></button><button class="pri" id="commit"></button><button data-tool="albums">Retour</button>${S.albums[i]?'<button class="danger" id="remove">Supprimer</button>':''}</div><div id="goalPickForm" class="row" hidden></div><div id="goalSelected"></div><div class="grid" id="choices"></div>`)
 dlg.scrollTop=0
 const model=dlg.querySelector('[name=model]'),titleInput=dlg.querySelector('[name=title]'),scope=dlg.querySelector('[name=scope]'),mode=dlg.querySelector('[name=mode]')
 if(model)model.onchange=()=>{
  targets.splice(0,targets.length,...(goalModels[model.value]||[]).map(id=>({id,form:''})))
  team=model.value==='Dream Team Quest';titleInput.value=model.value
  only=!!targets.length;picked=0;$('#search').value='';draw()
 }
 scope.onchange=draw;mode.onchange=draw
 const add=(id,form='')=>{
  if(team&&targets.length>=6)return alert('Retire un Pokémon pour le remplacer.')
  if(targets.length>=2500)return alert('Cet objectif a atteint 2500 cibles.')
  targets.push({id,form});draw()
 }
 function draw(){
  const q=$('#search').value.toLowerCase(),selected=goalMembers({ids:targets.map(t=>t.id),targets,game:scope.value,mode:mode.value},owned)
  $('#only').textContent=only?'Toutes les espèces':'Ma sélection'
  $('#commit').textContent='Enregistrer ('+targets.length+(team?'/6':'')+')'
  $('#only').classList.toggle('on',only)
  $('#goalSelected').hidden=!only
  $('#goalSelected').innerHTML=only?selected.map((m,i)=>`<div class="goal-target-edit"><b>${esc(m.label)} ${m.c?'✓':''}</b><button data-target-add="${i}" aria-label="Ajouter un exemplaire">＋</button><button data-target-remove="${i}" aria-label="Retirer cet exemplaire">−</button></div>`).join(''):''
  $('#choices').innerHTML=only?'':SPECIES.filter(([id,n])=>String(id).includes(q)||(!hidden(id,owned)&&n.toLowerCase().includes(q))).map(([id,n])=>`<button data-choice="${id}" class="${targets.some(t=>t.id===id)?'on':''}">${hidden(id,owned)?'#'+id:esc(n)}${targets.some(t=>t.id===id)?' ×'+targets.filter(t=>t.id===id).length:''}</button>`).join('')
  const formBox=$('#goalPickForm')
  if(picked&&!only){
   formBox.hidden=false
   const previous=formBox.querySelector('select')?.value
   formBox.innerHTML=`<b>${hidden(picked,owned)?'#'+picked:esc(name(picked))}</b><select aria-label="Forme de la cible">${opts(hidden(picked,owned)?[]:(displayForms[picked]||[]).map(([f])=>f),previous,'Toutes les formes')}</select><button class="pri" id="addGoalTarget">Ajouter à l’objectif</button><button id="closeGoalTarget">Fermer</button>`
   $('#addGoalTarget').onclick=()=>add(picked,formBox.querySelector('select').value)
   $('#closeGoalTarget').onclick=()=>{picked=0;draw()}
  }else{formBox.hidden=true;formBox.innerHTML=''}
 }
 $('#choices').onclick=e=>{
  const id=Number(e.target.closest('[data-choice]')?.dataset.choice)
  if(!id)return
  if(displayForms[id]&&!hidden(id,owned)){picked=id;$('#goalPickForm').innerHTML='';draw()}
  else add(id)
 }
 $('#goalSelected').onclick=e=>{
  const addButton=e.target.closest('[data-target-add]'),removeButton=e.target.closest('[data-target-remove]')
  if(addButton){const t=targets[Number(addButton.dataset.targetAdd)];if(t)add(t.id,t.form)}
  if(removeButton){targets.splice(Number(removeButton.dataset.targetRemove),1);draw()}
 }
 $('#only').onclick=()=>{only=!only;draw()}
 $('#search').oninput=()=>{if(only)only=false;draw()}
 $('#commit').onclick=()=>{
  const title=titleInput.value.trim()
  if(!title||!targets.length)return alert('Choisis un titre et au moins une cible.')
  if(team&&targets.length!==6)return alert('Choisis six Pokémon pour ta Dream Team Quest.')
  S.albums[i]={title,ids:targets.map(t=>t.id),targets:targets.map(t=>({...t})),game:scope.value,mode:mode.value,team};save();albums()
 }
 if($('#remove'))$('#remove').onclick=()=>{if(confirm('Supprimer cet objectif ?')){S.albums.splice(i,1);save();albums()}}
 draw()
}
function snapshot(){
 return {...S,hunts:S.hunts.map(h=>({...h,time:elapsed(h),run:0}))}
}
function restore(raw,fromDrive=false){
 if(busy&&!fromDrive)throw Error('Une opération Drive est en cours. Attends sa fin avant de restaurer.')
 const next=clean(raw)
 for(const list of [next.catches,next.hunts]){
  if(new Set(list.map(x=>x.id)).size!==list.length||list.some(x=>!x.id))throw Error('Identifiants absents ou en double.')
 }
 const textFields=['nick','game','method','date','form','nature','ability','ball','sex','notes','place']
 for(const item of [...next.catches,...next.hunts]){
  if(textFields.some(k=>item[k]!=null&&typeof item[k]!=='string'))throw Error('Champ texte invalide.')
  if(item.phaseLog!=null&&!Array.isArray(item.phaseLog))throw Error('Historique invalide.')
 }
 if(next.albums.some(a=>!a||typeof a.title!=='string')||next.journal.some(j=>!j||typeof j.result!=='string'))throw Error('Collection ou journal invalide.')
 if(next.catches.length!==raw.catches.length||next.hunts.length!==raw.hunts.length||next.albums.some(a=>!validGoalTargets(a))||next.journal.some(j=>(!BY.has(j.sp)&&!(j.sp===null&&j.result==='Shiny raté'))||!BY.has(j.target)))throw Error('Données invalides')
 for(const h of next.hunts){
  if(h.raceId&&(typeof h.raceId!=='string'||typeof h.raceAccount!=='string'))throw Error('Course invalide.')
  if(h.phaseLog?.some(row=>!row||typeof row!=='object'))throw Error('Phase invalide.')
 }
 for(const j of next.journal){
  const f=j.raceFinish
  if(f&&(typeof f.room!=='string'||typeof f.account!=='string'||!f.payload||typeof f.payload!=='object'))throw Error('Fin de course invalide.')
 }
 const summary=d=>`${d.catches.length} captures, ${d.hunts.length} shasses, ${d.albums.length} collections`
 if(!confirm(`Sur cet appareil : ${summary(S)}\nSauvegarde : ${summary(next)}\nRemplacer les données locales ? Le partage automatique des captures sera suspendu si la collection change.`))return
 if(staleDex||(!broken&&localStorage.getItem(counterKey)!==lastCounters))throw Error('Le Dex a changé dans un autre onglet. Recharge la page avant la restauration.')
 const linked=[...next.hunts.filter(h=>h.raceId),...next.journal.filter(j=>j.raceFinish)]
 if(linked.length){
  const resume=confirm('Reprendre les courses de cette copie et envoyer leurs compteurs en ligne ? Annuler les met en pause dans Rivalités.')
  for(const item of linked)item.racePaused=!resume
 }
 const previous=broken&&!writeFailed?localStorage.getItem(KEY):JSON.stringify(snapshot())
 try{
  if(previous)localStorage.setItem(KEY+'.previous',previous)
  window.pauseRestoredShares?.(next.catches)
  storeSnapshot(next)
 }catch(error){
  if(error.name==='QuotaExceededError')throw Error('Espace de stockage du navigateur insuffisant. Les données actuelles ont été conservées.')
  throw Error('Impossible d’écrire dans le stockage du navigateur.')
 }
 previousClicks.clear()
 if(!fromDrive){auto=false;clearTimeout(syncTimer);baseline=latest=''}
 S=next;broken=false;writeFailed=false;party='';active=null;dlg.close();render()

 return true
}
function backup(){
 panel('Sauvegardes',`<h3>Parties Pokémon</h3><button data-file=".sav,.dsv,.bin,.pk8,.pk9">Importer un fichier</button><p class="mut">Parties des générations 2 à 7 ou Pokémon Switch individuels (.pk8, .pk9). Tu peux aussi déposer un fichier ici.</p><h3>Collection sur cet appareil</h3><div class="row"><button data-a="export">Exporter le JSON</button><button data-file=".json">Restaurer un JSON</button>${localStorage.getItem(KEY+'.previous')?'<button id="undo">Revenir à la copie précédente</button>':''}</div><h3>Google Drive</h3><div id="drive"></div>`)
 if($('#undo'))$('#undo').onclick=()=>restore(JSON.parse(localStorage.getItem(KEY+'.previous')))
 driveUI()
}
document.addEventListener('change',e=>{if(e.target.id==='party'){party=e.target.value;render()}})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.region!==undefined&&dlg.querySelector('[name=form]'))dlg.querySelector('[name=form]').value=d.region
 if(d.album!==undefined)editAlbum(+d.album)
 if(d.file){
  const input=document.createElement('input')
  input.type='file';input.accept=d.file
  input.onchange=()=>importFile(input.files[0])
  input.click()
 }
 if(d.tool)({albums,forms,backup,poster})[d.tool]()
})
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.onload=resolve;script.onerror=()=>reject(Error('Connexion nécessaire'))
  if(src==='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'){
   script.crossOrigin='anonymous'
   script.integrity='sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG'
  }else if(src!=='https://accounts.google.com/gsi/client')return reject(Error('Source non autorisée'))
  script.src=src;document.head.append(script)
 })
}
function download(blob,file){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=file;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const cardWidth=184,cardHeight=194,cardGap=14
function cardShape(ctx,x,y,w,h,r){
 ctx.beginPath()
 ctx.roundRect(x,y,w,h,r)
}
function posterCard(canvas,pic,label){
 canvas.width=cardWidth;canvas.height=cardHeight
 const ctx=canvas.getContext('2d')
 const center=cardWidth/2
 const fill=ctx.createRadialGradient(center,83,4,center,83,103)
 fill.addColorStop(0,'#2c5065')
 fill.addColorStop(1,'#192633')
 cardShape(ctx,7,7,170,180,15)
 ctx.fillStyle=fill
 ctx.shadowColor='#030b14'
 ctx.shadowBlur=10
 ctx.shadowOffsetY=4
 ctx.fill()
 ctx.shadowBlur=0;ctx.shadowOffsetY=0
 if(pic){
  ctx.imageSmoothingEnabled=false
  ctx.shadowColor='#09111d';ctx.shadowBlur=8;ctx.shadowOffsetY=4
  ctx.drawImage(pic,35,35,114,114)
  ctx.shadowBlur=0;ctx.shadowOffsetY=0
 }
 ctx.fillStyle='#eaf1f7';ctx.textAlign='center';ctx.font='700 16px system-ui'
 ctx.fillText(label,center,170,150)
}
function poster(){
 if(!visible.length)return alert('Aucune capture visible.')
 const saved=JSON.parse(localStorage.getItem(KEY+'.poster')||'null')
 let list=visible.slice(),selected=new Set(saved||list.map(c=>c.id)),title='Chromalogue',nick=true
 if(saved)list.sort((a,b)=>saved.indexOf(a.id)-saved.indexOf(b.id))
 function choose(){
  panel('Créer mon image',`<div class="row"><button id="all">Tout choisir</button><button id="none">Tout retirer</button><button id="unique">Un par espèce</button><button id="pins">Favoris</button><button id="num">Ordre du Pokédex</button><button id="preview" class="pri"></button></div><div class="grid" id="tiles"></div>`)
  function draw(){
   $('#tiles').innerHTML=list.map(c=>`<button class="tile ${selected.has(c.id)?'on':''}" data-pick="${c.id}">${img(c.sp,c.form,c.sex)}${esc(c.nick||name(c.sp))}<small>${esc(c.game)}</small></button>`).join('')
   $('#preview').textContent='Aperçu · '+list.filter(c=>selected.has(c.id)).length
  }
  $('#tiles').onclick=e=>{
   const id=e.target.closest('button')?.dataset.pick
   if(id){selected.has(id)?selected.delete(id):selected.add(id);draw()}
  }
  function select(rows){selected=new Set(rows.map(c=>c.id));draw()}
  $('#all').onclick=()=>select(list)
  $('#none').onclick=()=>select([])
  $('#pins').onclick=()=>select(list.filter(c=>c.pin))
  $('#unique').onclick=()=>select(list.filter((c,i)=>list.findIndex(x=>x.sp===c.sp)===i))
  $('#num').onclick=()=>{list.sort((a,b)=>a.sp-b.sp);draw()}
  $('#preview').onclick=()=>{if(list.some(c=>selected.has(c.id)))preview()}
  draw()
 }
 function preview(){
  const rows=list.filter(c=>selected.has(c.id))
  panel('Aperçu',`<div class="row"><button id="back">Modifier le choix</button><input id="title" maxlength="60" value="${esc(title)}"><label><input id="nick" type="checkbox" ${nick?'checked':''}>Surnoms</label><button class="pri" id="png">Télécharger ${rows.length>96?'le ZIP':'le PNG'}</button></div><p>Glisse une capture ou touche deux cartes pour les permuter.</p><div id="sheet"></div>`)
  $('#back').onclick=choose
  const sprites=new Map()
  function getSprite(sp){
   if(!sprites.has(sp)){
    const pic=new Image()
    pic.crossOrigin='anonymous';pic.src=sprite(sp)
    sprites.set(sp,pic.decode().then(()=>pic).catch(error=>{sprites.delete(sp);throw error}))
   }
   return sprites.get(sp)
  }
  const label=c=>nick&&c.nick||name(c.sp)
  const summary=()=>new Set(rows.map(c=>c.sp)).size+' espèces · '+rows.length+' shiny'
  function draw(){
   localStorage.setItem(KEY+'.poster',JSON.stringify(rows.map(c=>c.id)))
   $('#sheet').style.background='#111923'
   $('#sheet').innerHTML=`<h2 style="color:#62e7f4">${esc(title)}</h2><p class="mut">${summary()}</p><div class="grid">${rows.map((c,i)=>`<button draggable="true" data-pos="${i}" aria-label="${esc(label(c))}" class="tile" style="padding:0;background:none;border-color:transparent"><canvas style="width:100%;height:auto"></canvas></button>`).join('')}</div>`
   $('#sheet').querySelectorAll('canvas').forEach((canvas,i)=>{
    const capture=rows[i]
    posterCard(canvas,null,label(capture))
    Promise.all([getSprite(formSprite(capture.sp,capture.form,capture.sex)),loadGameSigil(capture.game)]).then(([pic,sigil])=>{
     if(!canvas.isConnected)return
     posterCard(canvas,pic,label(capture))
     drawGameSigil(canvas.getContext('2d'),sigil,141,120,27)
    }).catch(()=>{})
   })
  }
  $('#title').oninput=e=>{title=e.target.value;draw()}
  $('#nick').onchange=e=>{nick=e.target.checked;draw()}
  let from=null
  const pos=e=>Number(e.target.closest('button')?.dataset.pos)
  const swap=e=>{
   e.preventDefault()
   const to=pos(e)
   if(!Number.isInteger(to))return
   if(from===null){from=to;e.target.closest('button').classList.add('on');return}
   const a=list.indexOf(rows[from]),b=list.indexOf(rows[to])
   ;[list[a],list[b]]=[list[b],list[a]]
   ;[rows[from],rows[to]]=[rows[to],rows[from]]
   from=null;draw()
  }
  $('#sheet').onclick=swap
  $('#sheet').ondragstart=e=>{from=pos(e);e.dataTransfer.setData('text/plain',String(from))}
  $('#sheet').ondragover=e=>e.preventDefault()
  $('#sheet').ondrop=swap
  $('#png').onclick=async e=>{
   const button=e.target
   button.disabled=true
   try{
    const files=[]
    const selection=rows.slice(),heading=title||'Chromalogue',subtitle=summary()
    const labels=selection.map(label)
    const pageSize=96
    for(let i=0;i<selection.length;i+=pageSize){
     const page=selection.slice(i,i+pageSize),cols=Math.min(8,Math.max(3,Math.ceil(Math.sqrt(page.length*1.6))))
     const stepX=cardWidth+cardGap,stepY=cardHeight+cardGap
     const canvas=document.createElement('canvas')
     canvas.width=cols*stepX+34;canvas.height=126+Math.ceil(page.length/cols)*stepY
     const ctx=canvas.getContext('2d')
     const background=ctx.createLinearGradient(0,0,canvas.width,canvas.height)
     background.addColorStop(0,'#203d52');background.addColorStop(.6,'#111923');background.addColorStop(1,'#192633')
     ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height)
     ctx.textAlign='center';ctx.fillStyle='#62e7f4';ctx.font='bold 34px system-ui'
     ctx.fillText(heading,canvas.width/2,49,canvas.width-40)
     ctx.font='16px system-ui';ctx.fillStyle='#afc1d3'
     const pagination=selection.length>pageSize?' · '+(1+i/pageSize)+' / '+Math.ceil(selection.length/pageSize):''
     ctx.fillText(subtitle+pagination,canvas.width/2,81)
     const pics=await Promise.all(page.map(c=>getSprite(formSprite(c.sp,c.form,c.sex))))
     const sigils=await Promise.all(page.map(c=>loadGameSigil(c.game)))
     const tile=document.createElement('canvas')
     page.forEach((c,j)=>{
      const row=Math.floor(j/cols),rowCount=Math.min(cols,page.length-row*cols)
      const rowWidth=rowCount*stepX-cardGap
      const x=Math.round((canvas.width-rowWidth)/2)+j%cols*stepX
      posterCard(tile,pics[j],labels[i+j])
      drawGameSigil(tile.getContext('2d'),sigils[j],141,120,27)
      ctx.drawImage(tile,x,102+row*stepY)
     })
     files.push(await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG indisponible')))))
    }
    if(files.length===1)return download(files[0],'Chromalogue.png')
    if(!window.JSZip)await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')
    const zip=new JSZip()
    files.forEach((f,i)=>zip.file('Vitrine-'+(i+1)+'.png',f))
    download(await zip.generateAsync({type:'blob'}),'Chromalogue.zip')
   }catch{alert('Export impossible. Vérifie la connexion et les images.')}finally{button.disabled=false}
  }
  draw()
 }
 choose()
}
const clientId='252476073121-jg1rnu98i31k47b2lat8fn9an1rathgo.apps.googleusercontent.com'
let token='',copies=[],auto=false,busy=false,baseline='',latest='',syncTimer
function scheduleSync(){
 if(!auto||staleDex||broken)return
 clearTimeout(syncTimer)
 syncTimer=setTimeout(()=>{if(auto)driveTask('sync')},8000)
}
async function drive(path,options={}){
 const res=await fetch('https://www.googleapis.com/'+path,{...options,headers:{Authorization:'Bearer '+token,...options.headers}})
 if(res.status===401){token='';auto=false;copies=[];latest=baseline='';clearTimeout(syncTimer)}
 if(!res.ok)throw Error('Google Drive indisponible. Reconnecte-toi puis réessaie.')
 return res.status===204?null:res.json()
}
// Noms historiques dans appDataFolder : ne pas les renommer (compatibilité des sauvegardes).
const driveCopyName='MonShinyDex.json'
const automaticCopyName='MonShinyDex-auto.json'
const syncState=()=>JSON.stringify(S)
async function listDriveCopies(){
 const query="trashed = false and (name = 'MonShinyDex.json' or name = 'MonShinyDex-auto.json')"
 const files=[]
 let pageToken=''
 do{
  const params=new URLSearchParams({spaces:'appDataFolder',q:query,orderBy:'createdTime desc',fields:'nextPageToken,files(id,createdTime,name)',pageSize:'100'})
  if(pageToken)params.set('pageToken',pageToken)
  const page=await drive('drive/v3/files?'+params)
  files.push(...page.files)
  pageToken=page.nextPageToken
 }while(pageToken)
 return files
}
async function trimAutomaticCopies(){
 for(const file of copies.filter(copy=>copy.name===automaticCopyName).slice(10)){
  await drive('drive/v3/files/'+encodeURIComponent(file.id),{method:'DELETE'})
  copies=copies.filter(copy=>copy.id!==file.id)
 }
}
async function driveTask(action,id){
 if(busy||!token)return
 if(staleDex||broken){auto=false;return alert('Synchronisation suspendue. Vérifie ton Dex local.')}
 busy=true
 try{
  copies=await listDriveCopies()
  if(staleDex||broken)throw Error('La collection locale a changé. Recharge la page.')
  if(action==='read'&&!copies.some(c=>c.id===id))throw Error('Copie indisponible.')
  const head=copies[0]?.id||''
  const state=syncState()
  const automatic=action==='sync'
  if(action==='sync'){
   if(head!==latest){
    if(state!==baseline||!head)throw Error('Versions différentes. Synchronisation suspendue. Compare les copies dans Sauvegardes.')
    action='read';id=head
   }else if(state!==baseline)action='write'
  }
  if(action==='read'){
   const raw=await drive('drive/v3/files/'+encodeURIComponent(id)+'?alt=media')
   if(state!==syncState())throw Error('Changement local pendant la synchronisation. Vérifie les deux versions.')
   if(!restore(raw,true)){auto=false;return}
   baseline=syncState();latest=id;auto=auto&&id===head
  }
  if(action==='write'){
   if(broken)throw Error('Vérifie les données locales avant de sauvegarder.')
   const metadata={name:automatic?automaticCopyName:driveCopyName,parents:['appDataFolder']}
   const boundary='monshinydex-'+crypto.randomUUID()
   const body=new Blob([
    '--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',
    JSON.stringify(metadata),
    '\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n',
    JSON.stringify(snapshot()),
    '\r\n--'+boundary+'--\r\n'
   ],{type:'multipart/related; boundary='+boundary})
   const file=await drive('upload/drive/v3/files?uploadType=multipart&fields=id,createdTime,name',{method:'POST',body,headers:{'Content-Type':body.type}})
   copies.unshift(file);latest=file.id;baseline=state
   setBackupDate('last')
   if(automatic)await trimAutomaticCopies()
  }
 }catch(err){auto=false;alert(err.message)}
 finally{busy=false;if($('#drive'))driveUI()}
}
function driveUI(){
 const box=$('#drive')
 if(!clientId){box.textContent='Connexion en attente de configuration Google.';return}
 if(!token){
  box.innerHTML='<button id="connect">Connecter Google Drive</button>'
  $('#connect').onclick=async()=>{
   if(!window.google)await loadScript('https://accounts.google.com/gsi/client')
   google.accounts.oauth2.initTokenClient({client_id:clientId,scope:'https://www.googleapis.com/auth/drive.appdata',callback:r=>{
    if(!r.access_token||busy||token||!box.isConnected)return
    token=r.access_token;latest=baseline='';auto=false;copies=[];driveTask('list')
   }}).requestAccessToken()
  }
  return
 }
 box.innerHTML=`<div class="row"><button id="push">Sauvegarder sur Drive</button><button id="auto">${auto?'Suspendre':'Synchroniser pendant cette session'}</button><button id="logout">Déconnecter</button></div><p>Copies récentes · Restaurer une version</p>${copies.map(f=>`<button data-copy="${esc(f.id)}">${new Date(f.createdTime).toLocaleString('fr-FR')}</button>`).join('')}`
 $('#push').onclick=()=>driveTask('write')
 $('#auto').onclick=()=>{
  if(!auto&&(!baseline||latest!==copies[0]?.id))return alert('Sauvegarde ta version ou restaure la dernière copie pour commencer.')
  auto=!auto;driveUI();scheduleSync()
 }
 $('#logout').onclick=()=>{if(!busy){token='';auto=false;copies=[];latest=baseline='';clearTimeout(syncTimer);driveUI()}}
 box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>driveTask('read',b.dataset.copy))
}
setInterval(()=>{if(auto&&!document.hidden)driveTask('sync')},60000)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
render()

function bindFormPreview(form,sp){
 if((!displayForms[sp]&&!femaleSprites[sp])||hidden(sp,got()))return
 const picker=form.elements.namedItem('form')
 const sex=form.elements.namedItem('sex')
 const preview=document.createElement('img')
 preview.width=preview.height=80
 preview.className='form-preview'
 preview.crossOrigin='anonymous'
 picker.after(preview)
 const update=()=>{
  preview.hidden=false
  preview.alt=[name(sp),picker.value].filter(Boolean).join(' · ')
  preview.src=sprite(formSprite(sp,picker.value,sex.value))
 }
 preview.onerror=()=>{preview.hidden=true}
 sex.onchange=update
 picker.onchange=update
 update()
}
function regionalMatch(c,region){
 const label=knownForm(c.sp,c.form)?.[0]||String(c.form||'').trim()
 if(!region)return !label||label===displayForms[c.sp]?.[0][0]
 return normalizeForm(label)===normalizeForm(region)||
  (c.sp===128&&region==='Paldea'&&label.startsWith('Forme de Paldea ('))
}
