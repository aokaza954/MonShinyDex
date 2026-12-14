let party='',visible=[]
const parties=()=>[...new Set(S.catches.map(c=>c.party).filter(Boolean))]
const regions={Alola:'19 20 26 27 28 37 38 50 51 52 53 74 75 76 88 89 103 105',Galar:'52 77 78 79 80 83 110 122 144 145 146 199 222 263 264 554 555 562 618',Hisui:'58 59 100 101 157 211 215 503 549 570 571 628 705 706 713 724',Paldea:'128 194'}
function regional(sp){
 return Object.keys(regions).filter(r=>regions[r].split(' ').includes(String(sp)))
}
function formFields(c){
 return `<label>Forme<input name="form" list="variants" value="${esc(c.form)}"><datalist id="variants">${opts(regional(c.sp))}</datalist></label>${field('Partie','party',c.party)}`
}
function panel(title,body){
 dlg.innerHTML=`<div class="row heading"><h2>${esc(title)}</h2><button data-a="close">Fermer</button></div>${body}`
 if(!dlg.open)dlg.showModal()
}
function record(h,sp,result){
 S.journal.unshift({target:h.sp,game:h.game,sp,result,n:h.n,date:new Date().toLocaleDateString('fr-FR')})
}
function phase(h){
 panel('Fin de phase',`<form>${sel('Pokémon rencontré','sp',SPECIES.map(([i,n])=>[i,n]),h.sp)}
 ${sel('Résultat','result',['Shiny raté','Parasite capturé','Parasite raté'])}
 <p>${h.n} rencontres seront ajoutées au total. Le compteur de phase repartira à zéro.</p><button class="pri">Valider la phase</button></form>`)
 dlg.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(e.target),sp=Number(data.get('sp')),result=data.get('result')
  record(h,sp,result)
  if(result==='Parasite capturé')S.catches.push({id:uid(),sp,game:h.game,method:h.method,date:new Date().toLocaleDateString('sv'),n:0,time:0,notes:`Phase de ${h.n} rencontres comptée avec ${name(h.sp)}`})
  h.phases++
  h.total+=h.n
  h.n=0
  save();dlg.close();render()
 }
}
function historyView(){
 panel('Journal des shasses',S.journal.map(j=>`<p class="entry">${esc(j.date)} · ${esc(j.game)} · Cible : ${esc(name(j.target))}<br><b>${esc(name(j.sp))} · ${esc(j.result)}</b> · ${num(j.n)} rencontres</p>`).join('')||'Aucune phase enregistrée.')
}
function forms(){
 const rows=[]
 for(const [sp,n] of SPECIES){
  const variants=regional(sp)
  if(!variants.length)continue
  for(const r of ['',...variants]){
   const owned=S.catches.some(c=>c.sp===sp&&(c.form||'').trim().toLowerCase()===r.toLowerCase())
   rows.push(`<button data-a="new" data-v="${sp}" data-region="${r}" class="${owned?'got':''}">${owned?'✓ ':''}${S.spoil&&!owned?'#'+sp:esc(n)} · ${r||'Origine'}</button>`)
  }
 }
 panel('Formes régionales',`<p>${rows.filter(x=>x.includes('✓')).length} / ${rows.length} formes · Cliquez pour ajouter une capture</p><div class="row">${rows.join('')}</div>`)
}
function albums(){
 const owned=got()
 panel('Collections',`<button id="create">Nouvelle collection</button>`+S.albums.map((a,i)=>{
  const count=a.ids.filter(id=>owned.has(id)).length
  return `<div class="entry"><b>${esc(a.title)} · ${count} / ${a.ids.length}</b><progress value="${count}" max="${a.ids.length}"></progress><button data-album="${i}">Voir / modifier</button></div>`
 }).join(''))
 $('#create').onclick=()=>editAlbum(S.albums.length)
}
function editAlbum(i){
 const a=S.albums[i]||{ids:[],title:''},ids=new Set(a.ids),owned=got()
 panel('Objectif de collection',`${field('Titre','title',a.title)}<div class="row"><input id="search" placeholder="Nom ou numéro"><button id="only">Sélection</button><button class="pri" id="commit"></button>${S.albums[i]?'<button id="remove">Supprimer</button>':''}</div><div class="grid" id="choices"></div>`)
 let only=!!S.albums[i]
 function draw(){
  $('#commit').textContent='Enregistrer ('+ids.size+')'
  $('#only').classList.toggle('on',only)
  const q=$('#search').value.toLowerCase()
  $('#choices').innerHTML=SPECIES.filter(([id,n])=>(!only||ids.has(id))&&(String(id).includes(q)||(!hidden(id,owned)&&n.toLowerCase().includes(q)))).map(([id,n])=>`<button data-choice="${id}" class="${ids.has(id)?'on':''}">${owned.has(id)?'✓ ':''}${hidden(id,owned)?'#'+id:esc(n)}</button>`).join('')
 }
 $('#choices').onclick=e=>{
  const id=Number(e.target.dataset.choice)
  if(id){ids.has(id)?ids.delete(id):ids.add(id);draw()}
 }
 $('#only').onclick=()=>{only=!only;draw()}
 $('#search').oninput=draw
 $('#commit').onclick=()=>{
  const title=dlg.querySelector('[name=title]').value.trim()
  if(!title||!ids.size)return alert('Choisis un titre et au moins une espèce.')
  S.albums[i]={title,ids:[...ids]};save();albums()
 }
 if($('#remove'))$('#remove').onclick=()=>{if(confirm('Supprimer cet objectif ?')){S.albums.splice(i,1);save();albums()}}
 draw()
}
function snapshot(){
 return {...S,hunts:S.hunts.map(h=>({...h,time:elapsed(h),run:0}))}
}
function restore(raw){
 const next=clean(raw)
 if(next.catches.length!==raw.catches.length||next.hunts.length!==raw.hunts.length||next.albums.some(a=>!Array.isArray(a.ids)||a.ids.some(id=>!BY.has(id)))||next.journal.some(j=>!BY.has(j.sp)||!BY.has(j.target)))throw Error('Données invalides')
 const summary=d=>`${d.catches.length} captures, ${d.hunts.length} shasses, ${d.albums.length} collections`
 if(!confirm(`Sur cet appareil : ${summary(S)}\nSauvegarde : ${summary(next)}\nRemplacer les données locales ?`))return
 const previous=broken?localStorage.getItem(KEY):JSON.stringify(snapshot())
 try{
  if(previous)localStorage.setItem(KEY+'.previous',previous)
  localStorage.setItem(KEY,JSON.stringify(next))
 }catch(error){
  if(error.name==='QuotaExceededError')throw Error('Espace de stockage du navigateur insuffisant. Les données actuelles ont été conservées.')
  throw Error('Impossible d’écrire dans le stockage du navigateur.')
 }
 S=next;broken=false;party='';active=null;dlg.close();render()
 return true
}
function backup(){
 panel('Sauvegardes',`<h3>Parties Pokémon</h3><button data-file=".sav,.dsv,.bin">Importer une partie</button><p class="mut">Générations 2 à 7 · Tu peux aussi déposer un fichier ici.</p><h3>Collection sur cet appareil</h3><div class="row"><button data-a="export">Exporter le JSON</button><button data-file=".json">Restaurer un JSON</button>${localStorage.getItem(KEY+'.previous')?'<button id="undo">Revenir à la copie précédente</button>':''}</div><h3>Google Drive</h3><div id="drive"></div>`)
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
 if(d.tool==='pin'){
  const c=S.catches.find(x=>x.id===d.id)
  if(!c)return
  c.pin=!c.pin
  save()
  render()
  const card=document.querySelector('[data-capture="'+CSS.escape(c.id)+'"]')
  card?.querySelector('[data-tool="pin"]')?.focus({preventScroll:true})
  card?.scrollIntoView({block:'nearest'})
 }else if(d.tool)({albums,forms,history:historyView,backup,poster})[d.tool]()
})
function loadScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.onload=resolve;script.onerror=()=>reject(Error('Connexion nécessaire'))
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
function posterCard(canvas,pic,label,count){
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
 ctx.shadowOffsetY=0
 ctx.shadowColor='#62e7f4aa'
 ctx.shadowBlur=10
 ctx.strokeStyle='#62e7f4'
 ctx.lineWidth=1.5
 ctx.stroke()
 ctx.shadowBlur=0
 if(count>0){
  cardShape(ctx,38,16,108,23,11)
  ctx.fillStyle='#111923';ctx.fill()
  ctx.strokeStyle='#ffd27b80';ctx.stroke()
  ctx.fillStyle='#ffd27b';ctx.textAlign='center';ctx.font='600 12px system-ui'
  ctx.fillText(count.toLocaleString('fr-FR')+' rencontres',center,32,100)
 }
 if(pic){
  ctx.imageSmoothingEnabled=false
  const halo=document.createElement('canvas')
  halo.width=cardWidth;halo.height=cardHeight
  const layer=halo.getContext('2d')
  layer.imageSmoothingEnabled=false
  for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[-1,1],[1,-1],[1,1]])
   layer.drawImage(pic,35+dx,35+dy,114,114)
  layer.globalCompositeOperation='source-in'
  layer.fillStyle='#eaf1f7'
  layer.fillRect(0,0,cardWidth,cardHeight)
  ctx.shadowColor='#09111d';ctx.shadowBlur=7;ctx.shadowOffsetY=4
  ctx.drawImage(halo,0,0)
  ctx.shadowBlur=0;ctx.shadowOffsetY=0
  ctx.drawImage(pic,35,35,114,114)
 }
 ctx.fillStyle='#eaf1f7';ctx.textAlign='center';ctx.font='700 16px system-ui'
 ctx.fillText(label,center,170,150)
}
function poster(){
 if(!visible.length)return alert('Aucune capture visible.')
 const saved=JSON.parse(localStorage.getItem(KEY+'.poster')||'null')
 let list=visible.slice(),selected=new Set(saved||list.map(c=>c.id)),title='MonShinyDex',nick=true
 if(saved)list.sort((a,b)=>saved.indexOf(a.id)-saved.indexOf(b.id))
 function choose(){
  panel('Créer mon image',`<div class="row"><button id="all">Tout choisir</button><button id="none">Tout retirer</button><button id="unique">Un par espèce</button><button id="pins">Épinglés</button><button id="num">Ordre du Pokédex</button><button id="preview" class="pri"></button></div><div class="grid" id="tiles"></div>`)
  function draw(){
   $('#tiles').innerHTML=list.map(c=>`<button class="tile ${selected.has(c.id)?'on':''}" data-pick="${c.id}">${img(c.sp)}${esc(c.nick||name(c.sp))}<small>${esc(c.game)}</small></button>`).join('')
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
    posterCard(canvas,null,label(capture),capture.n)
    getSprite(capture.sp).then(pic=>{
     if(canvas.isConnected)posterCard(canvas,pic,label(capture),capture.n)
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
    const selection=rows.slice(),heading=title||'MonShinyDex',subtitle=summary()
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
     const pics=await Promise.all(page.map(c=>getSprite(c.sp)))
     const tile=document.createElement('canvas')
     page.forEach((c,j)=>{
      const row=Math.floor(j/cols),rowCount=Math.min(cols,page.length-row*cols)
      const rowWidth=rowCount*stepX-cardGap
      const x=Math.round((canvas.width-rowWidth)/2)+j%cols*stepX
      posterCard(tile,pics[j],labels[i+j],c.n)
      ctx.drawImage(tile,x,102+row*stepY)
     })
     files.push(await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG indisponible')))))
    }
    if(files.length===1)return download(files[0],'MonShinyDex.png')
    if(!window.JSZip)await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')
    const zip=new JSZip()
    files.forEach((f,i)=>zip.file('Vitrine-'+(i+1)+'.png',f))
    download(await zip.generateAsync({type:'blob'}),'MonShinyDex.zip')
   }catch{alert('Export impossible. Vérifie la connexion et les images.')}finally{button.disabled=false}
  }
  draw()
 }
 choose()
}
const clientId='252476073121-jg1rnu98i31k47b2lat8fn9an1rathgo.apps.googleusercontent.com'
let token='',copies=[],auto=false,busy=false,baseline='',latest='',syncTimer
function scheduleSync(){
 if(!auto)return
 clearTimeout(syncTimer)
 syncTimer=setTimeout(()=>{if(auto)driveTask('sync')},8000)
}
async function drive(path,options={}){
 const res=await fetch('https://www.googleapis.com/'+path,{...options,headers:{Authorization:'Bearer '+token,...options.headers}})
 if(res.status===401)token=''
 if(!res.ok)throw Error('Google Drive indisponible. Reconnecte-toi puis réessaie.')
 return res.status===204?null:res.json()
}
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
 busy=true
 try{
  copies=await listDriveCopies()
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
   const raw=await drive('drive/v3/files/'+id+'?alt=media')
   if(state!==syncState())throw Error('Changement local pendant la synchronisation. Vérifie les deux versions.')
   if(!restore(raw)){auto=false;return}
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
    if(!r.access_token)return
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
 $('#logout').onclick=()=>{if(!busy){token='';auto=false;copies=[];driveUI()}}
 box.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>driveTask('read',b.dataset.copy))
}
setInterval(()=>{if(auto&&!document.hidden)driveTask('sync')},60000)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
render()
