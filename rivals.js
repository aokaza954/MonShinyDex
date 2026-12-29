(()=>{
const server='https://rkxjovarsezfugsoonkg.supabase.co'
const key='sb_publishable_EyguyxTxEjng1u0T1gAkSQ_0FeSqaC5'
const redirect='?redirect_to='+encodeURIComponent('https://aokaza954.github.io/MonShinyDex/')
let session='',profile={},archive=[],players=[],busy=false
const {mountRaceBattle,scheduleRace}=initRaceBattle({request,getSession:()=>session,getProfile:()=>profile})
const cleanName=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
const archiveGames={'orargentcristal':'Or / Argent / Cristal','pkm lffr':'Rouge Feu / Vert Feuille','pkm emeraude':'Émeraude','pkm pdpl':'Diamant / Perle / Platine','pkm hgss':'HeartGold / SoulSilver','pkm nb':'Noir / Blanc','pkm n2b2':'Noir 2 / Blanc 2','usul':'Ultra-Soleil / Ultra-Lune'}
const workbookGameKey=value=>cleanName(value).replace(/[’‘]/g,"'").replace(/[–—−]/g,'-').replace(/\s*[/]\s*/g,' / ').replace(/[-\s]+/g,' ')
const workbookGames=new Map([...GAMES,...GAME_LEGACY_MEMBERS.keys()].map(game=>[workbookGameKey(game),game]))
function workbookGameLabel(sheet){
 const alias=cleanName(sheet)
 return Object.hasOwn(archiveGames,alias)?archiveGames[alias]:workbookGames.get(workbookGameKey(sheet))||sheet
}
function parseRows(sheet,rows){
 const game=workbookGameLabel(sheet)
 const header=rows.find(row=>row[2]&&row[3]&&!row[0])
 if(header&&!players.length)players=header.slice(2,4)
 for(const row of rows){
  if(!row[0])continue
  const species=SPECIES.find(s=>cleanName(s[1])===cleanName(row[0]))
  for(const column of [1,2,3]){
   const value=String(row[column]||'').replace(/\s/g,'')
   if(!value||value==='-')continue
   const player=header?players.indexOf(header[column]):-1
   const valid=/^[≈≃~]?\d+(?:\.0+)?$/.test(value)
   archive.push({pokemon:species?.[1]||row[0],gen:species?.[2],game,player,
    n:valid?Number(value.replace(/^\D/,'')):0,approx:/^[≈≃~]/.test(value),raw:value})
  }
 }
}
async function readWorkbook(file){
 if(!file||file.size>8000000)throw Error('Choisis un classeur de moins de 8 Mo.')
 if(!window.JSZip)await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js')
 const zip=await JSZip.loadAsync(file)
 let remaining=32000000
 async function xml(path){
  const item=zip.file(path)
  if(!item||!Number.isSafeInteger(item._data?.uncompressedSize)||(remaining-=item._data.uncompressedSize)<0)throw Error('Classeur incomplet ou trop volumineux.')
  const source=await item.async('string')
  return new DOMParser().parseFromString(source,'application/xml')
 }
 const strings=zip.file('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).querySelectorAll('si'),item=>item.textContent):[]
 const book=await xml('xl/workbook.xml')
 const rels=await xml('xl/_rels/workbook.xml.rels')
 archive=[];players=[]
 for(const sheet of book.querySelectorAll('sheet')){
  const rel=Array.from(rels.querySelectorAll('Relationship')).find(item=>item.getAttribute('Id')===sheet.getAttribute('r:id'))
  const path=rel.getAttribute('Target')
  const page=await xml(path.startsWith('/')?path.slice(1):'xl/'+path)
  const rows=Array.from(page.querySelectorAll('row'),row=>{
   const cells=[]
   for(const cell of row.querySelectorAll('c')){
    const col=cell.getAttribute('r').replace(/\d/g,'')
    if(!/^[A-D]$/.test(col))continue
    const value=cell.querySelector('v')?.textContent||cell.querySelector('is')?.textContent
    cells[col.charCodeAt(0)-65]=cell.getAttribute('t')==='s'?strings[Number(value)]:value
   }
   return cells
  })
  parseRows(sheet.getAttribute('name'),rows)
 }
 if(players.length!==2)throw Error('Les noms des deux joueurs sont attendus en colonnes C et D.')
}
function localScores(){
 return S.catches.map(toScore)
}
function compare(left,right,names){
 const valid=s=>s&&typeof s.pokemon==='string'&&typeof s.game==='string'&&Number.isSafeInteger(s.n)&&s.n>=0
 left=left.filter(valid)
 right=right.filter(valid)
 const all=[...left,...right]
 if(!all.length){
  $('#comparison').innerHTML='<h3>Comparaison des scores</h3><div class="rival-card"><h3>Comparaison des scores</h3><p>Aucun score partagé. Utilisez « Choisir mes scores » pour commencer.</p></div>'
  return
 }
 const filters=['game','gen','method'].map((field,i)=>{
  const choices=[...new Set(all.map(s=>s[field]).filter(Boolean))].sort()
  return '<select data-filter="'+field+'">'+opts(choices,'',['Tous les jeux','Toutes générations','Toutes méthodes'][i])+'</select>'
 })
 $('#comparison').innerHTML='<h3>Comparaison des scores</h3><div class="row">'+filters.join('')+'<input type="search" placeholder="Pokémon" id="rSearch"></div><div id="ranking"></div>'
 function draw(){
  const groups=new Map()
  const filters=Array.from(document.querySelectorAll('#comparison [data-filter]'))
  const summaries=[left,right].map((list,i)=>{
   const rows=list.filter(s=>filters.every(f=>!f.value||String(s[f.dataset.filter])===f.value)&&cleanName(s.pokemon).includes(cleanName($('#rSearch').value)))
   for(const score of rows){
    const id=JSON.stringify([score.game,score.pokemon])
    if(!groups.has(id))groups.set(id,{score,values:[[],[]]})
    groups.get(id).values[i].push(score)
   }
   const counted=rows.filter(s=>s.n>0)
   const unique=new Set(rows.map(s=>s.pokemon)).size
   const avg=counted.length?Math.round(counted.reduce((sum,s)=>sum+s.n,0)/counted.length):'—'
   return '<p><b>'+esc(names[i])+'</b> · '+unique+' espèces · '+(rows.length-unique)+' doublons · moyenne '+avg+' rencontres</p>'
  })
  const table=Array.from(groups.values()).map(({score,values})=>{
   const cells=values.map(scores=>scores.map(s=>s.n?(s.approx?'≈ ':'')+s.n.toLocaleString('fr-FR'):'Obtenu').join(' / ')||'—')
   const best=values.map(scores=>Math.min(...scores.filter(s=>s.n).map(s=>s.n)))
   const winner=best.every(Number.isFinite)&&best[0]!==best[1]&&!values.flat().some(s=>s.approx)?best.indexOf(Math.min(...best)):-1
   return '<tr><td>'+esc(score.pokemon)+'<br><small>'+esc(score.game)+'</small></td>'+cells.map((c,i)=>'<td>'+(i===winner?'★ ':'')+esc(c)+'</td>').join('')+'</tr>'
  })
  $('#ranking').innerHTML=summaries.join('')+'<p class="mut">★ Moins de rencontres · — Aucun résultat partagé</p><div style="overflow:auto"><table><thead><tr><th>Pokémon</th><th>'+esc(names[0])+'</th><th>'+esc(names[1])+'</th></tr></thead><tbody>'+table.join('')+'</tbody></table></div>'
 }
 document.querySelectorAll('#comparison [data-filter]').forEach(f=>f.onchange=draw)
 $('#rSearch').oninput=draw
 draw()
}
const rivalSessionKey='monshinydex.rival.session'
let refreshToken='',expiresAt=0,rememberId='',renewing=null,authGeneration=0
function storedRivalSession(){
 try{return JSON.parse(localStorage.getItem(rivalSessionKey)||'null')}catch{return null}
}
function persistRivalSession(){
 if(!rememberId||!refreshToken)return
 try{localStorage.setItem(rivalSessionKey,JSON.stringify({id:rememberId,session,refreshToken,expiresAt}))}
 catch{rememberId='';alert('Ce navigateur ne permet pas de mémoriser la connexion.')}
}
function clearRivalSession(){
 authGeneration++
 favoriteMark=null;favoritePending=null;clearTimeout(favoriteTimer)
 checkedProfile=checkedConfig=null;shareNote='';clearTimeout(shareTimer)
 session='';refreshToken='';expiresAt=0;rememberId='';profile={}
 try{localStorage.removeItem(rivalSessionKey)}catch{}
}
function acceptRivalSession(result,remember){
 authGeneration++
 favoriteMark=null;favoritePending=null;clearTimeout(favoriteTimer)
 checkedProfile=checkedConfig=null;shareNote='';clearTimeout(shareTimer)
 session=result.access_token
 refreshToken=result.refresh_token||''
 expiresAt=Date.now()+1000*(Number(result.expires_in)||3600)
 rememberId=remember&&refreshToken?crypto.randomUUID():''
 if(rememberId)persistRivalSession()
 else try{localStorage.removeItem(rivalSessionKey)}catch{}
}
async function renewRivalSession(force=false){
 if(!refreshToken||(!force&&Date.now()+60000<expiresAt))return
 if(renewing)return renewing
 const generation=authGeneration
 const renew=async()=>{
  if(generation!==authGeneration)return
  const cached=rememberId&&storedRivalSession()
  if(cached?.id===rememberId&&cached.refreshToken!==refreshToken){
   session=cached.session;refreshToken=cached.refreshToken;expiresAt=cached.expiresAt
   if(Date.now()+60000<expiresAt)return
  }
  if(rememberId&&cached?.id!==rememberId){clearRivalMemory();throw Error('La session a été fermée sur cet appareil.')}
  const response=await fetch(server+'/auth/v1/token?grant_type=refresh_token',{
   method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})
  })
  if(generation!==authGeneration)return
  if(!response.ok){
   if([400,401,403].includes(response.status)){
    clearRivalSession()
    if(tab==='rivals')home()
    throw Error('Ta session a expiré. Reconnecte-toi à Rivalités.')
   }
   throw Error('Impossible de renouveler la connexion pour le moment.')
  }
  const result=await response.json()
  if(generation!==authGeneration)return
  if(rememberId&&storedRivalSession()?.id!==rememberId){clearRivalMemory();throw Error('Session modifiée sur cet appareil.')}
  session=result.access_token;refreshToken=result.refresh_token||refreshToken
  expiresAt=Date.now()+1000*(Number(result.expires_in)||3600)
  persistRivalSession()
 }
 renewing=(rememberId&&navigator.locks?navigator.locks.request(rivalSessionKey,renew):renew()).finally(()=>{renewing=null})
 return renewing
}
function clearRivalMemory(){
 authGeneration++
 favoriteMark=null;favoritePending=null;clearTimeout(favoriteTimer)
 checkedProfile=checkedConfig=null;shareNote='';clearTimeout(shareTimer)
 session='';refreshToken='';expiresAt=0;rememberId='';profile={}
}
async function restoreRivalSession(){
 if(!session){
  const stored=storedRivalSession()
  if(!stored?.session||!stored.refreshToken||!stored.id)return
  session=stored.session;refreshToken=stored.refreshToken;expiresAt=stored.expiresAt;rememberId=stored.id
 }
 await refresh()
}
window.addEventListener('storage',event=>{
 if((event.key!==rivalSessionKey&&event.key!==null)||!rememberId)return
 const stored=storedRivalSession()
 if(stored?.id!==rememberId){
  clearRivalMemory()
  if(dlg.open)dlg.close()
  if(tab==='rivals')home()
 }
})

async function request(path,data,retry=true,allowed=null){
 const generation=authGeneration
 const checkSession=()=>{if(generation!==authGeneration)throw Error('Compte modifié pendant la requête.')}
 if(path.startsWith('/rest/')&&session)await renewRivalSession()
 checkSession()

 if(data?.op==='share'&&(staleDex||broken||!session))throw Error('Partage suspendu. Vérifie la session et la sauvegarde.')
 if(allowed&&!allowed())throw Error('Partage suspendu : réglages modifiés.')
 const headers={apikey:key,'Content-Type':'application/json'}
 if(session)headers.Authorization='Bearer '+session
 const response=await fetch(server+path,{method:'POST',headers,body:JSON.stringify(data)})
 const result=await response.json()
 checkSession()
 if(response.status===401&&path.startsWith('/rest/')){
  if(retry&&refreshToken){await renewRivalSession(true);checkSession();return request(path,data,false,allowed)}
  clearRivalSession()
  if(tab==='rivals')home()
 }
 if(result.code==='PGRST202')throw Error('La base Rivalités est en attente de configuration.')
 if(result.error_code==='email_not_confirmed')throw Error('Adresse à confirmer. Clique sur « Renvoyer le mail de confirmation ».')
 if(response.status===429)throw Error('Trop de demandes. Patiente avant de réessayer.')
 if(!response.ok)throw Error(result.message||result.msg||'Connexion impossible')
 return result
}
async function run(task){
 if(busy)return
 busy=true
 try{await task()}catch(error){alert(error.message)}finally{busy=false}
}
async function refresh(op='list',argument='',scores=[]){
 profile=safeProfile(await request('/rest/v1/rpc/dex_rivals',{op,argument,scores}))
 if(tab==='rivals')home()
}
const inviteKey='monshinydex.invitation'
const page=new URL(location.href)
const invitationHash=new URLSearchParams(page.hash.slice(1))
const incoming=invitationHash.get('invite')??page.searchParams.get('invite')
const validLink=value=>/^(?:[a-f0-9]{12}|[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/i.test(value)
let pending=''
try{
 const saved=JSON.parse(localStorage.getItem(inviteKey))
 if(saved?.until>Date.now()&&validLink(saved.value))pending=saved.value
}catch{}
function remember(value){
 pending=value
 try{
  if(value)localStorage.setItem(inviteKey,JSON.stringify({value,until:Date.now()+604800000}))
  else localStorage.removeItem(inviteKey)
 }catch{}
}
if(incoming!==null){
 remember(validLink(incoming)?incoming:'')
 page.searchParams.delete('invite')
 if(invitationHash.has('invite')){invitationHash.delete('invite');page.hash=invitationHash.toString()}
 history.replaceState(null,'',page.pathname+page.search+page.hash)
}
async function copyInvite(){
 const result=await request('/rest/v1/rpc/dex_rivals',{op:'new_link'})
 const url=new URL('https://aokaza954.github.io/MonShinyDex/')
 url.hash=new URLSearchParams({invite:result.ticket||profile.code})
 const message=result.ticket?'Lien à usage unique valable 7 jours. Créer un nouveau lien remplace le précédent.':'Ton ami pourra t’envoyer une demande. Clique sur Actualiser puis Accepter.'
 try{
  await navigator.clipboard.writeText(url.href)
  $('#copyStatus').textContent='Lien copié. '+message
 }catch{
  prompt('Copie ce lien. '+message,url.href)
 }
}
function inviteUI(){
 if($('#invite')){
  $('#inviteLink').insertAdjacentHTML('afterbegin','<button class="pri" id="copyLink">Copier mon lien d’invitation</button><p class="mut" id="copyStatus" role="status"></p>')
  $('#copyLink').onclick=()=>run(copyInvite)
 }
 if(!pending)return
 const ticket=pending.includes('-')
 const self=pending.toUpperCase()===profile.code
 const action=ticket?'Accepter la rivalité':'Envoyer la demande'
 const info=self?'Ce lien est le tien.':profile.code?'Invitation à une rivalité':'Connecte-toi ou crée un compte pour rejoindre la rivalité.'
 $('#rivals').insertAdjacentHTML('afterbegin','<section class="entry"><p>'+info+'</p><div class="row">'+(profile.code&&!self?'<button class="pri" id="join">'+action+'</button>':'')+'<button id="ignore">Ignorer</button></div></section>')
 $('#ignore').onclick=()=>{remember('');home()}
 if($('#join'))$('#join').onclick=()=>run(async()=>{
  const result=await request('/rest/v1/rpc/dex_rivals',{op:ticket?'redeem':'invite',argument:pending})
  profile=result
  remember('')
  home()
  $('#copyStatus').textContent=ticket?'Rivalité acceptée. Choisis les scores à partager.':'Consulte la liste des invitations ci-dessous.'
 })
}
async function googleLogin(container){
 const response=await fetch(server+'/auth/v1/settings',{headers:{apikey:key}})
 if(!response.ok||!(await response.json()).external?.google||!container.isConnected)return
 if(!window.google?.accounts?.id)await loadScript('https://accounts.google.com/gsi/client')
 const nonce=crypto.randomUUID()
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nonce))
 const hash=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
 if(!container.isConnected)return
 google.accounts.id.initialize({
  client_id:clientId,
  nonce:hash,
  callback:({credential})=>run(async()=>{
   if(!container.isConnected||session)return
   try{
    const result=await request('/auth/v1/token?grant_type=id_token',{
     provider:'google',id_token:credential,nonce
    })
    if(!result.access_token)throw Error('Connexion Google impossible.')
    acceptRivalSession(result,$('#rememberRivals')?.checked)
    await refresh()
   }finally{
    if(container.isConnected)home()
   }
  })
 })
 google.accounts.id.renderButton(container,{
  theme:'filled_black',size:'large',text:'continue_with',locale:'fr',shape:'pill'
 })
}

/* ---- Partage automatique : réglages propres à chaque compte, sur cet appareil ---- */
const shareStore='monshinydex.v1.rivalshare'
let shareAll={},shareTimer,sharing=false,shareNote=''
function readSharing(){
 const data=JSON.parse(localStorage.getItem(shareStore)||'{}')
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Préférences de partage illisibles.')
 return data
}
try{shareAll=readSharing()}catch{}
const shareConfig=()=>{
 const c=shareAll[profile.code]
 return c&&Array.isArray(c.excluded)&&c.excluded.every(id=>typeof id==='string')&&
  (c.details===undefined||typeof c.details==='boolean')&&
  (c.forms===undefined||typeof c.forms==='boolean')&&typeof c.auto==='boolean'?c:{auto:false,excluded:[]}
}
function setShareConfig(value){
 try{
  const fresh=readSharing()
  fresh[profile.code]=value
  localStorage.setItem(shareStore,JSON.stringify(fresh))
  shareAll=fresh
  return true
 }catch{
  clearTimeout(shareTimer);shareRevision++
  shareAll={};shareNote='Enregistrement impossible. Partage suspendu dans cet onglet.'
  alert(shareNote+' Vérifie les réglages avant de recharger.')
  return false
 }
}
window.addEventListener('storage',e=>{
 if(e.key!==shareStore&&e.key!==null)return
 clearTimeout(shareTimer);shareRevision++
 try{shareAll=readSharing()}catch{shareAll={}}
 checkedConfig=null;shareNote=''
 if($('#shareSave')||$('#publish'))dlg.close()
 if(tab==='rivals')home(true)
})
function approvedShare(){
 try{return activeShare()&&JSON.stringify(readSharing()[profile.code])===JSON.stringify(shareConfig())}
 catch{return false}
}
const scoreText=(v,fallback='')=>typeof v==='string'&&v?v:fallback
const toScore=c=>({pokemon:name(c.sp),gen:BY.get(c.sp)[2],game:scoreText(c.game,'Autre'),method:scoreText(c.method),n:num(c.n),date:scoreText(c.date)})
const sharedTextFields=['nick','ball','form','sex','nature','ability']
function shareableDetails(capture){
 const details={}
 for(const key of sharedTextFields){
  const value=capture[key]
  if(typeof value==='string'&&value.trim())details[key]=value.trim().slice(0,100)
 }
 for(const [key,length,max] of [['ivs',6,31],['dvs',5,15]]){
  if(!Array.isArray(capture[key]))continue
  const values=Array.from({length},(_,i)=>{
   const value=capture[key][i]
   return Number.isInteger(value)&&value>=0&&value<=max?value:null
  })
  if(values.some(value=>value!==null))details[key]=values
 }
 if(capture.leafCrown===true)details.leafCrown=true
 if(Array.isArray(capture.distinctions)){
  const labels=[...new Set(capture.distinctions.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,100)))].slice(0,160)
  if(labels.length)details.distinctions=labels
 }
 return details
}
const rivalScoreKeys=['pokemon','game','gen','method','n','date','approx']
const basicScore=score=>Object.fromEntries(rivalScoreKeys.flatMap(key=>{
 const value=score[key]
 return typeof value==='string'||typeof value==='number'||typeof value==='boolean'?[[key,value]]:[]
}))
const manualScoreKey=score=>JSON.stringify(basicScore(score))
function manualScoreEntries(rows,captures,shared){
 const unused=shared.slice()
 const entries=rows.map((score,i)=>{
  const key=manualScoreKey(score),capture=captures[i],form=capture&&publishedForm(capture.sp,capture)
  let index=form?unused.findIndex(known=>manualScoreKey(known)===key&&publishedForm(capture.sp,known)===form):-1
  if(index<0)index=unused.findIndex(known=>manualScoreKey(known)===key)
  const previous=index<0?null:unused.splice(index,1)[0]
  return {score:basicScore(score),capture:captures[i],previous}
 })
 for(const previous of unused){
  entries.push({score:basicScore(previous),previous,retained:true})
 }
 return entries
}
// Une forme non publiée (ou illisible) ne prouve jamais la forme standard.
function publishedForm(sp,score){
 const raw=typeof score?.form==='string'?score.form.trim():''
 if(!raw||!displayForms[sp])return null
 const known=knownForm(sp,raw)
 if(known)return known[0]
 const entries=displayForms[sp]
 if(entries.some(([label])=>formArea(label))&&
  [normalizeForm(dexOrigins[BY.get(sp)?.[2]]),'standard','normale','origine'].includes(normalizeForm(raw)))return entries[0][0]
 return null
}
function formOnlyDetails(capture){
 const sp=capture.sp||SPECIES.find(([,label])=>cleanName(label)===cleanName(capture.pokemon))?.[0]
 const form=publishedForm(sp,capture)
 return form?{form}:{}
}
function manualScorePayload(entries,checks,details,refreshDetails,forms=false){
 return entries.flatMap((entry,i)=>{
  if(!checks[i].checked)return []
  // Un enregistrement déjà partagé ne reçoit pas de nouveaux détails sans choix explicite.
  const source=entry.previous&&!refreshDetails?entry.previous:entry.capture||entry.previous
  return [{...entry.score,...(source?(details?shareableDetails(source):forms?formOnlyDetails(source):{}):{})}]
 })
}
function shareDetailsOption(checked,forms=false){
 return `<label class="row"><input type="checkbox" id="shareForms" ${forms?'checked':''}>Partager la forme du Pokémon (même sans les autres détails)</label>
 <label class="row"><input type="checkbox" id="shareDetails" ${checked?'checked':''}>Partager les détails de la capture</label>
 <p class="mut">Avec les détails : surnom, Ball, forme, sexe, nature, talent, IV/DV et distinctions. Le PID et les notes restent privés. Sans la forme, le Living Dex ne peut pas identifier une variante.</p>`
}
const validShared=s=>s&&typeof s==='object'&&typeof s.pokemon==='string'&&typeof s.game==='string'
const safeScores=rows=>Array.isArray(rows)?rows.filter(validShared):[]
const signature=rows=>safeScores(rows).map(s=>JSON.stringify(s,Object.keys(s).sort())).sort().join()
function safeProfile(p){
 if(!p||typeof p!=='object')return {}
 return {...p,duels:Array.isArray(p.duels)?p.duels.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string').map(d=>({...d,mine:safeScores(d.mine),other:safeScores(d.other),myFavorites:Array.isArray(d.myFavorites)?safeScores(d.myFavorites).slice(0,6):null,otherFavorites:Array.isArray(d.otherFavorites)?safeScores(d.otherFavorites).slice(0,6):null})):[]}
}
function previewChanges(before,after){
 const pending=before.map(s=>signature([s]))
 let added=0,unchanged=0
 for(const s of after){const i=pending.indexOf(signature([s]));if(i<0)added++;else{unchanged++;pending.splice(i,1)}}
 return {added,removed:pending.length,unchanged}
}
function previewShare(duels,selected,apply){
 const html=duels.map(d=>{const x=previewChanges(d.mine,selected);return '<h3>Vu par '+esc(d.name)+'</h3><p>Ajoutés : '+x.added+' · Retirés : '+x.removed+' · Inchangés : '+x.unchanged+'</p>'}).join('')
 const preview=document.createElement('section')
 preview.className='rival-card share-preview'
 preview.innerHTML=html+'<p class="mut">'+esc(shareReceipt(selected))+'</p><details><summary>Pokémon et détails qui seront visibles</summary><ul>'+selected.map(s=>'<li>'+esc([s.pokemon,s.game,s.method,s.date,s.n,...Object.entries(shareableDetails(s)).map(([k,v])=>k+': '+v)].filter(Boolean).join(' · '))+'</li>').join('')+'</ul></details><div class="row"><button id="previewCancel">Modifier</button><button class="pri" id="previewConfirm">Confirmer le partage</button></div>'
 const host=$('#dlg');host.append(preview)
 const buttons=[...host.querySelectorAll('button,input,select')].filter(e=>!preview.contains(e)&&!e.disabled)
 buttons.forEach(e=>e.disabled=true)
 const close=()=>{preview.remove();buttons.forEach(e=>e.disabled=false)}
 $('#previewCancel').onclick=close
 $('#previewConfirm').onclick=()=>{close();apply()}
 preview.scrollIntoView({block:'nearest'})
}

function verifySharedScores(result,duelId,scores){
 const stored=result.duels?.find(duel=>duel.id===duelId)?.mine
 if(!stored||signature(stored)!==signature(scores))throw Error('Le serveur n’a pas confirmé les données envoyées. Réessaie puis actualise Rivalités.')
}
function shareReceipt(scores){
 const count=scores.filter(s=>Object.keys(shareableDetails(s)).some(k=>k!=='form')).length,forms=scores.filter(s=>!!s.form).length
 return count?count+' capture(s) envoyée(s) avec leurs détails.':forms?forms+' forme(s) envoyée(s), sans autre détail supplémentaire.':scores.length+' score(s) envoyé(s), sans détail supplémentaire.'
}
// Les sauvegardes sans modification de capture ne passent pas par ce filtre.
function projection(config){
 const excluded=new Set(config.excluded)
 return c=>!c||excluded.has(c.id)?null:{...toScore(c),...(config.details?shareableDetails(c):config.forms?formOnlyDetails(c):{})}
}
function activeShare(){
 return session&&profile.code&&!broken&&!staleDex&&shareConfig().auto
}
let checkedProfile,checkedConfig,checkedGeneration,shareRevision=0
function needsShareCheck(){
 const config=shareConfig()
 if(checkedGeneration!==authGeneration||!checkedProfile||checkedProfile.code!==profile.code||config!==checkedConfig)return true
 if(checkedProfile===profile)return false
 // Le Dex adverse et les noms peuvent changer sans modifier nos envois.
 const mine=p=>p.duels.filter(d=>d.accepted).map(d=>[d.id,d.mine])
 return JSON.stringify(mine(checkedProfile))!==JSON.stringify(mine(profile))
}
function scheduleShare(){
 shareRevision++
 clearTimeout(shareTimer)
 if(!activeShare())return
 const generation=authGeneration
 shareTimer=setTimeout(()=>{if(generation===authGeneration)autoShare()},1500)
}
async function autoShare(){
 /* Un appareil sans capture ne doit pas effacer le partage existant */
 if(!activeShare()||!S.catches.length)return
 if(sharing||busy)return scheduleShare()
 sharing=true
 const generation=authGeneration,revision=shareRevision,config=shareConfig(),account=profile.code
 const current=()=>generation===authGeneration&&profile.code===account&&config===shareConfig()&&revision===shareRevision&&activeShare()
 let changed=false
 try{
  const scores=S.catches.map(projection(config)).filter(Boolean),mark=signature(scores)
  for(const duel of profile.duels.filter(d=>d.accepted)){
   if(signature(duel.mine)===mark)continue
   const result=await request('/rest/v1/rpc/dex_rivals',{op:'share',argument:duel.id,scores},true,()=>current()&&approvedShare())
   if(generation!==authGeneration||profile.code!==account||result.code!==account)return
   verifySharedScores(result,duel.id,scores)
   // Une modification pendant le transfert peut même rétablir les valeurs initiales.
   const target=profile.duels.find(d=>d.id===duel.id)
   if(target)target.mine=scores
   if(!current())return
   changed=true
  }
  const receipt=shareReceipt(scores)
  if(shareNote!==receipt){shareNote=receipt;changed=true}
 }catch(error){if(!current())return;checkedProfile=null;shareNote='Partage non envoyé : '+error.message;changed=true}
 finally{sharing=false}
 if(changed&&tab==='rivals'&&!rivalEditing())mountDuo()
}
const favoriteRows=()=>favorites().slice(0,6).map(c=>({pokemon:name(c.sp),game:scoreText(c.game,'Autre')}))
let favoriteMark=null,favoriteTimer,favoriteBusy=false,favoritePending=null
function scheduleFavorites(){
 if(!session||!profile.code||broken||staleDex)return
 const rows=favoriteRows(),mark=JSON.stringify(rows)
 if(favoriteMark===null){favoriteMark=mark;return}
 if(mark!==favoriteMark){favoriteMark=mark;if(profile.duels.some(d=>d.accepted&&Array.isArray(d.myFavorites)))favoritePending={rows,generation:authGeneration,account:profile.code}}
 if(!favoritePending)return
 clearTimeout(favoriteTimer);favoriteTimer=setTimeout(flushFavorites,500)
}
async function flushFavorites(){
 if(favoriteBusy||busy||!favoritePending||!navigator.onLine){if(favoritePending)favoriteTimer=setTimeout(flushFavorites,2000);return}
 const batch=favoritePending,{rows,generation,account}=batch
 if(generation!==authGeneration||account!==profile.code){favoritePending=null;return}
 favoriteBusy=true
 try{
  for(const d of profile.duels.filter(d=>d.accepted&&Array.isArray(d.myFavorites))){
   const updated=await request('/rest/v1/rpc/dex_rivals',{op:'favorites_update',argument:d.id,scores:rows},true,()=>generation===authGeneration&&account===profile.code&&favoritePending===batch)
   if(generation!==authGeneration)return
   const target=profile.duels.find(x=>x.id===d.id),fresh=updated.duels?.find(x=>x.id===d.id)
   if(target&&fresh)target.myFavorites=fresh.myFavorites
  }
  if(favoritePending===batch)favoritePending=null
  favoriteNote=''
  if(tab==='rivals'&&!rivalEditing())mountDuo()
 }catch{favoriteNote='Favoris en attente de synchronisation.'}
 finally{favoriteBusy=false;if(favoritePending)favoriteTimer=setTimeout(flushFavorites,2000)}
}
window.addEventListener('online',()=>{if(favoritePending)flushFavorites()})
let favoriteNote=''
function favoriteAction(duel){
 const enabled=Array.isArray(duel.myFavorites),rows=enabled?[]:favoriteRows()
 const generation=authGeneration
 panel('Vu par '+duel.name,'<p>'+ (enabled?'Tes favoris seront retirés de la vue de ce rival.':'Ce rival verra les Pokémon et jeux de tes six favoris, et leurs changements. Aucun autre détail de capture n’est envoyé.')+'</p><ul>'+rows.map(s=>'<li>'+esc(s.pokemon+' · '+s.game)+'</li>').join('')+'</ul><div class="row"><button id="favoriteCancel">Annuler</button><button class="pri" id="favoriteConfirm">'+(enabled?'Retirer le partage':'Partager mes favoris')+'</button></div>')
 $('#favoriteCancel').onclick=()=>dlg.close()
 $('#favoriteConfirm').onclick=()=>run(async()=>{
  const updated=await request('/rest/v1/rpc/dex_rivals',{op:enabled?'favorites_disable':'favorites_enable',argument:duel.id,scores:rows},true,()=>generation===authGeneration)
  if(generation!==authGeneration)return
  profile=safeProfile(updated)
  const target=profile.duels.find(d=>d.id===duel.id)
  if(!target||Array.isArray(target.myFavorites)===enabled)throw Error('Le serveur n’a pas confirmé le partage des favoris.')
  favoriteMark=JSON.stringify(favoriteRows())
  dlg.close();home(true)
 })
}
const baseSave=save
save=function(countersOnly,changes){
 baseSave(countersOnly)
 scheduleRace()
 scheduleFavorites()
 if(!changes?.length||!activeShare())return
 const score=projection(shareConfig())
 if(changes.some(([a,b])=>JSON.stringify(score(a))!==JSON.stringify(score(b))))scheduleShare()
}
window.pauseRestoredShares=next=>{
 if(JSON.stringify(next)===JSON.stringify(S.catches))return
 const fresh=readSharing()
 let paused=false
 for(const config of Object.values(fresh)){
  if(config?.auto===true){config.auto=false;paused=true}
 }
 if(paused)localStorage.setItem(shareStore,JSON.stringify(fresh))
 clearTimeout(shareTimer);shareRevision++;shareAll=fresh
 checkedConfig=null
 shareNote=paused?'Partage suspendu après restauration. Vérifie les captures à partager.':''
}
window.addEventListener('online',()=>{if(activeShare()&&!checkedProfile)scheduleShare()})

function chooseShared(){
 const config=shareConfig(),excluded=new Set(config.excluded)
 const rows=S.catches.slice().sort((a,b)=>a.sp-b.sp)
 panel(config.auto?'Ce que je partage':'Activer le partage automatique',`<p>Tout ce qui est coché est visible par <b>tous tes rivaux</b>. Décoche ce que tu veux garder pour toi. Les nouvelles captures seront partagées automatiquement.</p>
 ${config.auto?'':'<p class="mut">Ceci remplace ton partage actuel, y compris les scores Excel ajoutés à la main.</p>'}
 ${shareDetailsOption(config.details,config.forms)}
 <div class="row"><input type="search" id="shareSearch" placeholder="Pokémon, surnom ou jeu" aria-label="Rechercher une capture"><button id="shareYes">Tout cocher</button><button id="shareNo">Tout décocher</button></div>
 <div id="shareList">${rows.map(c=>`<label class="share-row"><input type="checkbox" value="${esc(c.id)}" ${excluded.has(c.id)?'':'checked'}>${img(c.sp,c.form,c.sex)}<span><b>${esc(name(c.sp))}</b>${c.nick?' · '+esc(c.nick):''}<br><small class="mut">${esc([c.game,c.method,c.n?c.n+' rencontres':''].filter(Boolean).join(' · '))}</small></span></label>`).join('')||'<p>Aucune capture pour le moment.</p>'}</div>
 <div class="row rival-share"><span id="shareCount" role="status"></span><button class="pri" id="shareSave">${config.auto?'Enregistrer':'Activer le partage'}</button></div>`)
 const checks=Array.from($('#shareList').querySelectorAll('input'))
 const count=()=>{$('#shareCount').textContent=checks.filter(c=>c.checked).length+' / '+checks.length+' partagée(s)'}
 $('#shareSearch').oninput=e=>{const q=cleanName(e.target.value);checks.forEach(c=>{c.parentElement.hidden=!cleanName(c.parentElement.textContent).includes(q)})}
 for(const [id,value] of [['shareYes',true],['shareNo',false]])$('#'+id).onclick=()=>{checks.filter(c=>!c.parentElement.hidden).forEach(c=>{c.checked=value});count()}
 $('#shareList').onchange=count
 $('#shareSave').onclick=()=>{
  const next={auto:true,details:$('#shareDetails').checked,forms:$('#shareForms').checked,excluded:checks.filter(c=>!c.checked).map(c=>c.value)}
  if(config.auto&&!!config.details===next.details&&!!config.forms===next.forms&&excluded.size===next.excluded.length&&next.excluded.every(id=>excluded.has(id))){
   dlg.close();home();return
  }
  const selected=S.catches.map(projection(next)).filter(Boolean)
  previewShare(profile.duels.filter(d=>d.accepted),selected,()=>{
   if(!setShareConfig(next))return
   shareNote=S.catches.length?'Envoi des captures en cours…':'';dlg.close();home()
  })
 }
 count()
}

/* ---- Pokédex comparé ---- */
let duo={rival:'',filter:'all',q:'',gen:'',view:'shared'}
const duoViewKey=id=>'monshinydex.rival.view.'+profile.code+'.'+id
function readDuoView(id){try{return localStorage.getItem(duoViewKey(id))==='full'?'full':'shared'}catch{return 'shared'}}

const duoLabels={both:'En commun',me:'Chez moi seulement',rival:'Chez mon rival seulement',none:'Aucun des deux'}
// Living Dex: only the two confirmed publications, never local or favorite data.
const livingKey=id=>'monshinydex.rival.living.v1.'+profile.code+'.'+id
function readLiving(id){
 const defaults={mode:'compare',gens:[],showMissing:false,missingOnly:false,split:false,q:''}
 try{
  const v=JSON.parse(localStorage.getItem(livingKey(id))||'null')
  if(!v||typeof v!=='object')return defaults
  return {...defaults,mode:v.mode==='living'?'living':'compare',
   gens:Array.isArray(v.gens)?[...new Set(v.gens.filter(g=>generations.includes(g)))]:[],
   showMissing:v.showMissing===true||v.missingOnly===true,missingOnly:v.missingOnly===true,
   split:v.split===true,q:typeof v.q==='string'?v.q.slice(0,100):''}
 }catch{return defaults}
}
let living=readLiving('')
function saveLiving(id){try{localStorage.setItem(livingKey(id),JSON.stringify(living))}catch{}}
function livingRows(duel,split){
 const catalog=split?collectDexForms(SPECIES,[],false):SPECIES.map(([sp,nm,gen])=>({sp,nm,gen,form:'',title:'',catalog:true}))
 const byId=new Map(),byName=new Map(SPECIES.map(([id,n])=>[cleanName(n),id]))
 const rows=catalog.map((r,i)=>{
  const row={...r,key:'r'+i,me:[],rival:[]}
  if(!byId.has(r.sp))byId.set(r.sp,[])
  byId.get(r.sp).push(row)
  return row
 })
 const uncertain=new Map()
 for(const [side,scores] of [['me',duel.mine],['rival',duel.other]]){
  for(const score of safeScores(scores)){
   const id=byName.get(cleanName(score.pokemon)),candidates=byId.get(id)
   if(!candidates?.length)continue
   let row=candidates[0]
   if(split&&displayForms[id]){
    const form=publishedForm(id,score)
    row=form!==null?candidates.find(r=>r.form===form):null
    if(!row){
     if(!uncertain.has(id)){
      const sample=candidates[0]
      const unknown={...sample,key:'u'+id,form:'',title:'Forme non précisée',catalog:false,me:[],rival:[]}
      uncertain.set(id,unknown);rows.push(unknown)
     }
     row=uncertain.get(id)
    }
   }
   row[side].push(score)
  }
 }
 for(const r of rows)r.state=r.me.length?(r.rival.length?'both':'me'):(r.rival.length?'rival':'none')
 return rows.sort((a,b)=>a.sp-b.sp)
}
// Even in grouped mode both accounts must see the same confirmed form.
function sharedPortrait(sp,scores){
 if(!scores.length)return {form:'',sex:undefined,title:'',unknownForm:false}
 if(!displayForms[sp])return {form:'',sex:scores.map(c=>c.sex).filter(Boolean).sort()[0],title:'',unknownForm:false}
 const known=scores.map(score=>({form:publishedForm(sp,score),sex:score.sex})).filter(c=>c.form!==null)
 if(!known.length)return {form:'',title:'Forme non précisée',unknownForm:true}
 const forms=displayForms[sp].map(([label])=>label).filter(label=>known.some(c=>c.form===label))
 const form=forms[0],sex=known.filter(c=>c.form===form).map(c=>c.sex||'').sort()[0]
 return {form,sex,title:form+(forms.length>1?' · +'+(forms.length-1):''),unknownForm:false}
}
function livingPortrait(r,split){
 const scores=[...r.me,...r.rival],sample=sharedPortrait(r.sp,scores)
 if(split)return {...sample,form:r.form,title:r.title,unknownForm:!r.catalog}
 return sample
}
function sharedPortraitHtml(sp,portrait){
 return portrait.unknownForm?'<span class="ph" role="img" aria-label="Forme non précisée">◇</span>':img(sp,portrait.form,portrait.sex)
}
function livingStats(rows){
 const counts={me:0,rival:0,both:0,none:0}
 for(const r of rows)if(r.catalog)counts[r.state]++
 const obtained=counts.me+counts.rival+counts.both,total=obtained+counts.none
 return {...counts,obtained,total,percent:total?obtained/total*100:0}
}
function livingMask(r){return S.spoil&&r.state==='none'}
function livingPercent(n){return n.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %'}
function livingExportScope(duel){
 const all=livingRows(duel,living.split),pool=all.filter(r=>!living.gens.length||living.gens.includes(r.gen))
 const q=cleanName(living.q).replace(/^#/,'')
 const rows=pool.filter(r=>(living.missingOnly?r.catalog&&r.state==='none':living.showMissing||r.state!=='none')&&
  (!q||String(r.sp)===q||!livingMask(r)&&cleanName(r.nm+' '+livingPortrait(r,living.split).title).includes(q)))
 return {all,pool,rows,stats:livingStats(pool)}
}
// Les grandes grilles restent dans un budget compatible avec le PNG et les cinq calques PSD.
const livingPageSize=orientation=>orientation==='landscape'?108:60
function livingExportLayout(count,integral,orientation='portrait'){
 if(orientation==='landscape'){
  // 12 × 9 (2724 × 1716) pour les pages paysage ; grille élargie pour l'intégral.
  const cols=integral&&count>108?Math.max(12,Math.ceil(Math.sqrt(count*1.13))):12
  const gridRows=integral?Math.max(9,Math.ceil(count/cols)):9
  const width=72+cols*210+(cols-1)*12,height=212+gridRows*150+(gridRows-1)*12+58
  const scale=Math.min(1,4096/width,4096/height,Math.sqrt(5000000/(width*height)))
  return {cols,width,height,scale,pixelWidth:Math.max(1,Math.floor(width*scale)),pixelHeight:Math.max(1,Math.floor(height*scale))}
 }
 const cols=integral&&count>120?Math.max(6,Math.ceil(Math.sqrt(count*.6))):6
 const width=cols*176+44,height=265+Math.ceil(count/cols)*176+54
 const scale=integral?Math.min(1,4096/width,4096/height,Math.sqrt(5000000/(width*height))):1
 return {cols,width,height,scale,pixelWidth:Math.max(1,Math.floor(width*scale)),pixelHeight:Math.max(1,Math.floor(height*scale))}
}
async function drawLivingExportPage(canvas,data,page,layers=null,loaded=null,onProgress=null,orientation='portrait'){
 const colors={me:'#65dfeb',rival:'#ffa38d',both:'#fbd785',none:'#83969e'}
 const landscape=orientation==='landscape',pageSize=livingPageSize(orientation),integral=page==='all',rows=integral?data.rows:data.rows.slice(page*pageSize,page*pageSize+pageSize),cell=landscape?210:166,cellHeight=landscape?150:166,gap=landscape?12:10,margin=landscape?36:25,top=landscape?212:265
 const {cols,width,height,scale,pixelWidth,pixelHeight}=livingExportLayout(rows.length,integral,orientation)
 canvas.width=pixelWidth;canvas.height=pixelHeight
 const layer=name=>{
  if(!layers){const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);return ctx}
  const surface=document.createElement('canvas');surface.width=pixelWidth;surface.height=pixelHeight
  layers.push({name,surface});const ctx=surface.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);return ctx
 }
 const back=layer('Fond'),frame=layer('Cadres et progression'),owned=layer('Sprites obtenus'),ctx=layer('Textes et compteurs'),missing=layer('Sprites manquants')
 const gradient=back.createLinearGradient(0,0,width,height);gradient.addColorStop(0,'#244c52');gradient.addColorStop(1,'#10212c');back.fillStyle=gradient;back.fillRect(0,0,width,height)
 const label=(txt,x,y,size,color,weight='600',max=width-50,align='left')=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui';ctx.textAlign=align;ctx.fillText(String(txt),x,y,max)}
 if(landscape){
  label('✦ Chromalogue',margin,41,23,'#79ded7');label(new Date().getFullYear(),width-margin,41,24,'#79ded7','600',100,'right')
  const sx=Math.max(1180,Math.floor(width*.43)),sw=width-margin-sx
  label('Living Dex à deux',margin,105,58,'#f6fafb','800',sx-margin-30)
  label(data.left+' & '+data.right,margin,148,30,'#edf5f5','700',sx-margin-30)
  label(data.scope,margin,180,22,'#b5cad3','600',sx-margin-30)
  label(data.stats.obtained+' / '+data.stats.total,sx,97,46,'#f6fafb','800',sw/2)
  label(livingPercent(data.stats.percent),width-margin,97,46,colors.me,'800',sw/2,'right')
  let x=sx
  for(const state of ['me','rival','both','none']){
   const w=sw*data.stats[state]/(data.stats.total||1)
   frame.fillStyle=colors[state];frame.fillRect(x,113,w,13);x+=w
  }
  const legend=[['me',data.left+' seul'],['rival',data.right+' seul'],['both','En commun'],['none','Manquants']]
  legend.forEach(([state,title],i)=>{
   const x=sx+i*sw/4;frame.fillStyle=colors[state];frame.beginPath();frame.roundRect(x,148,11,11,3);frame.fill()
   label(data.stats[state]+' · '+title,x+20,160,20,colors[state],'700',sw/4-25)
  })
 }else{
 label('✦ Chromalogue',margin,33,20,'#79ded7');label(new Date().getFullYear(),width-margin,33,20,'#79ded7','600',100,'right')
 label('Living Dex à deux',width/2,80,43,'#f6fafb','800',width-50,'center')
 label(data.left+' & '+data.right,width/2,115,23,'#edf5f5','700',width-60,'center')
 label(data.scope,width/2,142,18,'#b5cad3','500',width-60,'center')
 label(data.stats.obtained+' / '+data.stats.total,margin,184,30,'#f6fafb','800')
 label(livingPercent(data.stats.percent),width-margin,184,30,colors.me,'800',300,'right')
 let x=margin
 for(const state of ['me','rival','both','none']){
  const w=(width-margin*2)*data.stats[state]/(data.stats.total||1)
  frame.fillStyle=colors[state];frame.fillRect(x,194,w,10);x+=w
 }
 const legend=[['me',data.left+' seul'],['rival',data.right+' seul'],['both','En commun'],['none','Manquants']]
 legend.forEach(([state,title],i)=>{const x=margin+i*(width-50)/4;label(data.stats[state]+' · '+title,x,236,18,colors[state],'700',(width-50)/4-15)})
 }
 const images=loaded||[]
 if(!loaded){
  for(let start=0;start<rows.length;start+=16){
   if(onProgress&&onProgress(start,rows.length)===false)return {images,failed:0,cancelled:true}
   images.push(...await Promise.all(rows.slice(start,start+16).map(r=>r.mask||!r.catalog||r.unknownForm?null:loadVisualSprite(sprite(formSprite(r.sp,r.form,r.sex))).catch(()=>null))))
  }
  if(onProgress&&onProgress(rows.length,rows.length)===false)return {images,failed:0,cancelled:true}
 }
 rows.forEach((r,i)=>{
  const x=margin+(i%cols)*(cell+gap),y=top+Math.floor(i/cols)*(cellHeight+gap)
  frame.fillStyle='#192e38';frame.strokeStyle=colors[r.state];frame.lineWidth=landscape?(r.state==='none'?1.5:2.5):2;frame.setLineDash(r.state==='none'?[6,4]:[])
  frame.beginPath();frame.roundRect(x,y,cell,cellHeight,12);frame.fill();frame.stroke();frame.setLineDash([])
  label('#'+String(r.sp).padStart(4,'0'),x+(landscape?12:10),y+(landscape?23:19),landscape?15:13,'#afc4ce')
  if(images[i]){
   const art=r.state==='none'?missing:owned;art.save();art.imageSmoothingEnabled=false
   if(r.state==='none'){art.filter='grayscale(70%) brightness(46%)';art.globalAlpha=.72}
   if(landscape){
    // Même cadrage que la maquette : bornes visibles du sprite d'origine, pas de halo ajouté.
    const box=visiblePixels(images[i]),k=Math.min(78/Math.max(box[2],box[3]),3.2),dw=box[2]*k,dh=box[3]*k
    art.drawImage(images[i],...box,x+cell/2-dw/2,y+55-dh/2,dw,dh)
   }else art.drawImage(images[i],x+40,y+22,86,86)
   art.restore()
  }
  else label(r.mask?'?':'◇',x+cell/2,y+(landscape?67:78),34,'#83969e','600',cell-10,'center')
  label(r.label,x+cell/2,y+(landscape?(r.title?110:119):121),landscape?21:17,'#edf5f5','700',cell-12,'center')
  if(r.title)label(r.title,x+cell/2,y+(landscape?128:140),13,'#b5cad3','500',cell-12,'center')
  const status=r.state==='both'?'Vous deux':r.state==='me'?data.left:r.state==='rival'?data.right:'Non partagé'
  const counts=r.state==='both'&&(r.me>1||r.rival>1)?' · ×'+r.me+'/×'+r.rival:r.me>1?' · ×'+r.me:r.rival>1?' · ×'+r.rival:''
  label(status+counts,x+cell/2,y+(landscape?(r.title?144:139):158),landscape?15:13,colors[r.state],'600',cell-12,'center')
 })
 label('Données partagées · '+data.rows.length+' résultat(s) · '+(integral?'Visuel intégral':'Page '+(page+1)+' / '+Math.ceil(data.rows.length/pageSize)),width/2,height-20,landscape?20:16,'#b5cad3','500',width-40,'center')
 return {images,failed:images.filter((im,i)=>!im&&!rows[i].mask&&rows[i].catalog&&!rows[i].unknownForm).length}
}
async function exportLivingPsd(canvas,data,page,images,orientation='portrait'){
 const layers=[],scratch=document.createElement('canvas')
 try{
  await drawLivingExportPage(scratch,data,page,layers,images,null,orientation)
  const {width,height}=canvas
  const read=surface=>surface.getContext('2d').getImageData(0,0,width,height).data
  const composite=read(canvas)
  // Le lecteur Photoshop empile ces enregistrements du fond vers le premier plan.
  const buffers=layers.map(({name,surface})=>{
   const pixels=read(surface);surface.width=0;return {name,pixels}
  })
  return await workerTask('./psd-worker.js',{width,height,composite,layers:buffers},[composite.buffer,...buffers.map(l=>l.pixels.buffer)])
 }finally{scratch.width=0;for(const {surface} of layers)surface.width=0}
}
function livingExportRow(r,split){
 const mask=livingMask(r),portrait=livingPortrait(r,split)
 return {sp:r.sp,state:r.state,catalog:r.catalog,mask,label:mask?'???':r.nm,...portrait,title:mask?'':portrait.title,me:r.me.length,rival:r.rival.length}
}
function openLivingExport(duel){
 const {rows,stats}=livingExportScope(duel)
 if(!rows.length)return alert('Aucun Pokémon dans ces filtres.')
 // Freeze only the confirmed and filtered public rows; never use the local Dex.
 const data={left:profile.name,right:duel.name,stats,scope:(living.gens.length?'Générations '+living.gens.join(' + '):'Toutes générations')+' · '+(living.split?'Formes dissociées':'Formes regroupées')+(living.missingOnly?' · Manquants seuls':living.showMissing?' · Avec manquants':' · Obtenus')+(living.q?' · Recherche : '+living.q:''),
  rows:rows.map(r=>livingExportRow(r,living.split))}
 const options=orientation=>{const count=Math.ceil(rows.length/livingPageSize(orientation));return [...Array.from({length:count},(_,i)=>[i,'Page '+(i+1)+' / '+count]),['all','Visuel intégral · '+rows.length+' Pokémon']]}
 const fileName=(page,ext,orientation)=>'Chromalogue-Living-Dex-'+(page==='all'?'Integral':page+1)+(orientation==='landscape'?'-Paysage':'')+'.'+ext
 panel('Visuel · Living Dex à deux',`<p class="mut">Progression des générations sélectionnées, grille correspondant aux filtres actifs. Choisis une page ou une planche intégrale. Les grandes grilles sont adaptées à la résolution disponible.</p><div class="row"><label>Orientation<select id="livingExportOrientation"><option value="portrait">Portrait</option><option value="landscape">Paysage</option></select></label><label>Format<select id="livingExportPage">${opts(options('portrait'),0)}</select></label><button class="pri" id="livingExportDownload" disabled>Exporter en PNG</button><button id="livingExportPsd" disabled>Exporter en PSD</button></div><p id="livingExportStatus" class="mut" role="status"></p><canvas id="livingExportCanvas" style="width:100%;height:auto;display:block"></canvas>`)
 const canvas=$('#livingExportCanvas'),pick=$('#livingExportPage'),orient=$('#livingExportOrientation'),status=$('#livingExportStatus'),button=$('#livingExportDownload'),psd=$('#livingExportPsd')
 let generation=0,ready=null,exporting=false,orientation='portrait'
 const preview=async()=>{
  const token=++generation,page=pick.value==='all'?'all':Number(pick.value),layout=orientation;ready=null;button.disabled=psd.disabled=true;status.textContent='Création du visuel…'
  const temp=document.createElement('canvas')
  try{
   const {images,failed,cancelled}=await drawLivingExportPage(temp,data,page,null,null,(done,total)=>{
    if(token!==generation||!canvas.isConnected||!dlg.open)return false
    status.textContent='Création du visuel… '+done+' / '+total
    return true
   },layout)
   if(cancelled||token!==generation||!canvas.isConnected||!dlg.open)return
   canvas.width=temp.width;canvas.height=temp.height;canvas.getContext('2d').drawImage(temp,0,0)
   status.textContent=(failed?failed+' sprite(s) indisponible(s) : symbole affiché.':'Aperçu prêt.')+(page==='all'?' · '+canvas.width+' × '+canvas.height+' px · '+rows.length+' Pokémon':'')
   ready={page,images,orientation:layout};button.disabled=psd.disabled=false
  }catch{if(token===generation&&canvas.isConnected)status.textContent='Impossible de générer le visuel. Réessaie.'}
  finally{temp.width=0}
 }
 pick.onchange=preview
 orient.onchange=()=>{
  const prior=pick.value,oldSize=livingPageSize(orientation);orientation=orient.value
  const next=prior==='all'?'all':Math.floor(Number(prior)*oldSize/livingPageSize(orientation))
  pick.innerHTML=opts(options(orientation),next);preview()
 }
 button.onclick=()=>{if(!ready||exporting)return;const {page,orientation}=ready;canvas.toBlob(blob=>{if(blob)download(blob,fileName(page,'png',orientation))},'image/png')}
 psd.onclick=async()=>{
  if(!ready||exporting)return
  const {page,images,orientation}=ready,previous=status.textContent
  exporting=true;orient.disabled=pick.disabled=button.disabled=psd.disabled=true;psd.textContent='Encodage PSD…';status.textContent='Création des calques PSD…'
  try{
   const blob=await exportLivingPsd(canvas,data,page,images,orientation)
   if(canvas.isConnected&&dlg.open){download(blob,fileName(page,'psd',orientation));status.textContent=previous}
  }catch{if(canvas.isConnected)status.textContent='Impossible de créer le PSD. Tu peux réessayer ou exporter en PNG.'}
  finally{exporting=false;orient.disabled=pick.disabled=button.disabled=psd.disabled=false;psd.textContent='Exporter en PSD'}
 }
 preview()
}
function renderLiving(duel){
 const {all,pool,rows,stats}=livingExportScope(duel),unit=living.split?'formes':'espèces'
 const names={me:'Toi seul',rival:duel.name+' seul',both:'En commun',none:'Manquants'}
 const status={me:'Toi',rival:duel.name,both:'Vous deux',none:'Non partagé'}
 const count=key=>stats[key]
 $('#livingSummary').innerHTML=`<div class="living-top"><div><h3>Living Dex à deux</h3><span class="mut">${living.gens.length?'Générations '+living.gens.join(' + '):'Toutes générations'} · ${unit} uniques</span></div><span class="mut">Partage confirmé</span></div>
 <div class="living-progress"><strong>${stats.obtained} <small>/ ${stats.total}</small></strong><b>${livingPercent(stats.percent)}</b></div>
 <div class="living-bar" role="progressbar" aria-label="Progression commune" aria-valuenow="${stats.obtained}" aria-valuemin="0" aria-valuemax="${stats.total||1}">${['me','rival','both','none'].map(k=>`<i class="living-${k}" style="width:${stats.total?100*count(k)/stats.total:0}%"></i>`).join('')}</div>
 <div class="living-stats">${['me','rival','both','none'].map(k=>`<div class="duo-${k}"><strong>${count(k)}</strong><small>${esc(names[k])}</small></div>`).join('')}</div>`
 $('#livingGens').innerHTML=generations.map(g=>`<button data-living-gen="${g}" aria-pressed="${living.gens.includes(g)}">G${g}</button>`).join('')
 $('#livingGenLabel').textContent=living.gens.length?living.gens.length+' sélectionnée(s)':'Toutes'
 $('#livingInclude').checked=living.showMissing
 $('#livingMissing').textContent='Manquants seuls · '+stats.none
 $('#livingMissing').setAttribute('aria-pressed',String(living.missingOnly))
 $('#livingForms').value=living.split?'split':'grouped'
 const uncertain=pool.filter(r=>!r.catalog&&r.state!=='none').length
 $('#livingUncertain').textContent=uncertain?uncertain+' espèce(s) avec une forme non précisée : hors progression des formes.':''
 $('#livingResult').textContent=rows.length+' résultat(s) · par nº national'
 $('#livingGenStats').innerHTML=generations.map(g=>{
  const v=livingStats(all.filter(r=>r.gen===g))
  return `<button data-living-only-gen="${g}" aria-label="Filtrer uniquement la génération ${g}" class="${living.gens.includes(g)?'on':''}"><b>G${g}</b><span>${v.obtained}/${v.total}</span><span>${livingPercent(v.percent)}</span></button>`
 }).join('')
 paged($('#livingList'),rows,r=>{
  const mask=livingMask(r),sample=livingPortrait(r,living.split)
  const portrait=mask?'<span class="ph">?</span>':sharedPortraitHtml(r.sp,sample)
  return `<button class="duo-tile duo-${r.state} living-tile" data-living-row="${r.key}" data-species="${r.sp}">
   ${portrait}<small>#${String(r.sp).padStart(4,'0')}</small><strong>${mask?'???':esc(r.nm)}</strong>${!mask&&sample.title?`<span class="living-form">${esc(sample.title)}</span>`:''}
   <span>${esc(status[r.state])}</span><div class="duo-counts">${r.me.length>1?'<b>Moi ×'+r.me.length+'</b>':''}${r.rival.length>1?'<b>Rival ×'+r.rival.length+'</b>':''}</div></button>`
 },['living',duel.id,living.gens.join(','),living.q,living.showMissing,living.missingOnly,living.split].join('|'),'<p class="mut">Aucun Pokémon pour ces filtres.</p>')
}
function mountLiving(duel,box){
 box.innerHTML=`<section class="rival-card living-panel"><div id="livingSummary"></div><button class="pri" id="livingExport">Créer un visuel du Living Dex</button>
 <div class="living-filters"><div class="living-top"><b>Générations</b><div class="row"><small id="livingGenLabel" class="mut"></small><button id="livingAllGen">Tout</button></div></div>
 <div id="livingGens" class="living-gens"></div>
 <input id="livingSearch" type="search" aria-label="Rechercher dans le Living Dex" placeholder="Nom ou numéro" value="${esc(living.q)}">
 <label class="living-switch"><span>Afficher les non-possédés</span><input id="livingInclude" type="checkbox" role="switch"></label>
 <div class="living-options"><select id="livingForms" aria-label="Formes"><option value="grouped">Formes : regroupées</option><option value="split">Formes : dissociées</option></select><button id="livingMissing" aria-pressed="false"></button></div>
 <details class="living-gen-details"><summary>Progression par génération</summary><div id="livingGenStats"></div></details>
 </div></section>
 <div class="living-top"><b id="livingResult" role="status"></b><span class="mut">Données partagées</span></div><p class="mut living-privacy">Les espèces non partagées ne sont pas forcément manquantes dans vos collections privées.</p>
 <p id="livingUncertain" class="mut"></p><div id="livingList"></div>`
 const update=()=>{saveLiving(duel.id);renderLiving(duel)}
 $('#livingGens').onclick=e=>{const b=e.target.closest('[data-living-gen]');if(!b)return;const g=Number(b.dataset.livingGen);living.gens=living.gens.includes(g)?living.gens.filter(x=>x!==g):[...living.gens,g].sort((a,b)=>a-b);update();$('#livingGens [data-living-gen="'+g+'"]')?.focus({preventScroll:true})}
 $('#livingAllGen').onclick=()=>{living.gens=[];update()}
 $('#livingSearch').oninput=e=>{living.q=e.target.value;update()}
 $('#livingInclude').onchange=e=>{living.showMissing=e.target.checked;if(!living.showMissing)living.missingOnly=false;update()}
 $('#livingMissing').onclick=()=>{living.missingOnly=!living.missingOnly;if(living.missingOnly)living.showMissing=true;update()}
 $('#livingForms').onchange=e=>{living.split=e.target.value==='split';update()}
 $('#livingGenStats').onclick=e=>{const b=e.target.closest('[data-living-only-gen]');if(b){living.gens=[Number(b.dataset.livingOnlyGen)];update()}}
 $('#livingExport').onclick=()=>openLivingExport(duel)
 $('#livingList').onclick=e=>{const b=e.target.closest('[data-living-row]');if(b)openFreshRivalCapture(duel,Number(b.dataset.species),b.dataset.livingRow,living.split)}
 renderLiving(duel)
}
function duoData(duel){
 const group=rows=>safeScores(rows).reduce((map,s)=>{const k=cleanName(s.pokemon);map.set(k,[...(map.get(k)||[]),s]);return map},new Map())
 /* Pour moi : ce que j'ai sur cet appareil, à défaut ce que j'ai partagé */
 const samples=new Map()
 for(const c of S.catches)if(!samples.has(c.sp))samples.set(c.sp,c)
 const local=group(S.catches.map(toScore)),mine=group(duel.mine),other=group(duel.other)
 return SPECIES.map(([id,label,gen])=>{
  const k=cleanName(label),me=(duo.view==='full'?local:mine).get(k)||[],rival=other.get(k)||[]
  return{id,label,gen,me,rival,portrait:(duo.view==='full'?samples.get(id):null)||sharedPortrait(id,[...me,...rival]),state:me.length?(rival.length?'both':'me'):(rival.length?'rival':'none'),secret:duo.view==='full'&&local.has(k)&&!mine.has(k)}
 })
}
function drawDuo(duel){
 const all=duoData(duel),pool=all.filter(r=>!duo.gen||r.gen==duo.gen),owned=got()
 const total=key=>pool.filter(r=>r.state===key).length
 const both=total('both'),me=total('me'),rival=total('rival')
 $('#duoScore').innerHTML=`<div class="duo-me"><small>${esc(profile.name)}</small><strong>${me+both}</strong></div><div class="duo-both"><small>En commun</small><strong>${both}</strong></div><div class="duo-rival"><small>${esc(duel.name)}</small><strong>${rival+both}</strong></div>`
 $('#duoChips').innerHTML=[['all','Obtenus',pool.length-total('none')],...Object.keys(duoLabels).map(k=>[k,duoLabels[k],total(k)])].map(([k,l,n])=>`<button data-duo="${k}" class="duo-chip duo-${k}" aria-pressed="${duo.filter===k}">${l} · ${n}</button>`).join('')
 const q=cleanName(duo.q).replace(/^#/,'')
 const rows=pool.filter(r=>(duo.filter==='all'?r.state!=='none':r.state===duo.filter)&&(!q||String(r.id)===q||((!hidden(r.id,owned)||r.me.length||r.rival.length)&&cleanName(r.label).includes(q))))
 paged($('#duoList'),rows,r=>{
  const secret=hidden(r.id,owned)&&!r.me.length&&!r.rival.length
  return `<button class="duo-tile duo-${r.state}" data-species="${r.id}">${secret?'<span class="ph">?</span>':sharedPortraitHtml(r.id,r.portrait)}<small>#${String(r.id).padStart(4,'0')}</small><strong>${secret?'???':esc(r.label)}</strong><span>${duoLabels[r.state]}${r.secret?' · non partagé':''}</span><div class="duo-counts">${r.me.length>1?'<b>Moi ×'+r.me.length+'</b>':''}${r.rival.length>1?'<b>Rival ×'+r.rival.length+'</b>':''}</div></button>`
 },[duel.id,duo.filter,duo.q,duo.gen].join('|'),'<p class="mut">Aucun Pokémon pour ces filtres.</p>')
}
function duoDetail(duel,id,livingRow=null,split=false){
 const livingEntry=livingRow?livingRows(duel,split).find(row=>row.key===livingRow&&row.sp===id):null
 const r=livingRow?(livingEntry?{...livingEntry,label:livingEntry.nm+(livingEntry.title?' · '+livingEntry.title:'')}:null):duoData(duel).find(row=>row.id===id)
 if(!r){if(livingRow)panel('Living Dex','<p class="mut">Cette entrée n’est plus disponible dans le partage.</p>');return}
 if((livingRow?livingMask(r):hidden(id,got()))&&!r.me.length&&!r.rival.length){
  panel('#'+id,'<p class="mut">Fiche masquée par le mode No spoil.</p>')
  return
 }
 const local=S.catches.filter(capture=>capture.sp===id)
 const fromScore=score=>({...shareableDetails(score),sp:id,game:score.game,method:scoreText(score.method),date:scoreText(score.date),n:Number.isSafeInteger(score.n)&&score.n>=0?score.n:0,approx:score.approx===true})
 const column=(title,rows,empty,remote=false,shared=true)=>`<section class="rival-capture-column"><h3>${esc(title)}</h3>
 ${rows.length?rows.map((capture,index)=>captureCard(capture,index,false,{readOnly:true,unknownForm:shared&&!!displayForms[id]&&publishedForm(id,capture)===null})+(remote&&!Object.keys(shareableDetails(capture)).length?'<p class="mut">Aucun détail supplémentaire partagé pour cet exemplaire.</p>':'')).join(''):`<p class="mut">${empty}</p>`}</section>`
 panel(r.label,`<p id="rivalDetailStatus" class="mut" role="status" style="margin:0"></p><p class="mut capture-meta">#${String(id).padStart(3,'0')}</p><div class="rival-capture-columns">
 ${column(profile.name,!livingRow&&duo.view==='full'?local:r.me.map(fromScore),'Aucune capture enregistrée',false,!!livingRow||duo.view!=='full')}
 ${column(duel.name,r.rival.map(fromScore),'Aucune capture partagée',true)}</div>`)
}
async function openFreshRivalCapture(duel,id,livingRow=null,split=false){
 duoDetail(duel,id,livingRow,split)
 const status=$('#rivalDetailStatus')
 if(!status)return
 const token=session
 status.textContent='Vérification des dernières données partagées…'
 try{
  const fresh=await request('/rest/v1/rpc/dex_rivals',{op:'list'})
  if(!dlg.open||!status.isConnected||session!==token)return
  const updated=safeProfile(fresh).duels?.find(item=>item.id===duel.id&&item.accepted)
  if(!updated){status.textContent='Cette rivalité n’est plus disponible.';return}
  profile=safeProfile(fresh)
  duoDetail(updated,id,livingRow,split)
 }catch{
  if(status.isConnected)status.textContent='Impossible d’actualiser. Dernières données connues affichées.'
 }
}
function mountDuo(){
 const accepted=profile.duels.filter(d=>d.accepted),box=$('#duo')
 if(!accepted.length){box.innerHTML='<p class="mut">Ton Pokédex comparé apparaîtra ici dès qu’une rivalité sera acceptée.</p>';return}
 const remembered=(()=>{try{return localStorage.getItem('monshinydex.rival.selected.'+profile.code)}catch{return null}})()
 const duel=accepted.find(d=>d.id===remembered)||accepted.find(d=>d.id===duo.rival)||accepted[0]
 duo.rival=duel.id
 duo.view=readDuoView(duel.id)
 living=readLiving(duel.id)
 const config=shareConfig()
 box.innerHTML=`<section class="rival-card rival-focus"><div class="row"><h3>Mon rival</h3><select id="duoRival" aria-label="Rival">${opts(accepted.map(d=>[d.id,d.name]),duel.id)}</select><button id="duoPublish">Gérer le partage</button></div></section>
 <div class="duo-views living-tabs"><button data-duo-mode="compare" aria-pressed="${living.mode==='compare'}">Comparaison</button><button data-duo-mode="living" aria-pressed="${living.mode==='living'}">Living Dex à deux</button></div><div id="livingPane" ${living.mode==='living'?'':'hidden'}></div><div id="duoComparison" ${living.mode==='compare'?'':'hidden'}><section class="rival-card rival-focus">
 <h4>Les six favoris de ${esc(duel.name)}</h4><div class="rival-favs">${Array.isArray(duel.otherFavorites)?(duel.otherFavorites.map(s=>{const row=SPECIES.find(([,label])=>cleanName(label)===cleanName(s.pokemon));return '<div>'+ (row?img(row[0]):'') +'<b>'+esc(s.pokemon)+'</b><small>'+esc(s.game)+'</small></div>'}).join('')||'<p class="mut">Aucun favori sélectionné.</p>'):'<p class="mut">Favoris non partagés.</p>'}</div>
 <button id="favoriteToggle">${Array.isArray(duel.myFavorites)?'Retirer mes favoris du partage':'Partager mes six favoris'}</button><p class="mut" role="status">${esc(favoriteNote)}</p></section>
 <details class="rival-card duo-share"><summary>Partage automatique · ${config.auto?'activé':'désactivé'}</summary><div><b>Partage automatique ${config.auto?'activé':'désactivé'}</b><p class="mut" role="status">${esc(shareNote)||(config.auto?(S.catches.length?'Tes captures sont envoyées à tes rivaux.':'Aucune capture sur cet appareil : ton partage précédent est conservé.'):'Ton rival ne voit que ce que tu as partagé à la main.')}</p></div>
 <div class="row"><button class="${config.auto?'':'pri'}" id="shareChoose">${config.auto?'Choisir ce que je partage':'Activer'}</button>${config.auto?'<button id="shareStop">Désactiver</button>':''}</div></details>
 <h3>Dex comparés</h3><div class="duo-views"><button data-view="shared" aria-pressed="${duo.view==='shared'}">Ce que mon rival voit</button><button data-view="full" aria-pressed="${duo.view==='full'}">Mon Dex complet</button></div><p class="mut">${duo.view==='shared'?'Données déjà partagées avec '+esc(duel.name)+'.':'Ta collection locale ; les réglages de partage sont inchangés.'}</p>
 <div class="row"><input type="search" id="duoSearch" placeholder="Nom ou numéro" aria-label="Rechercher un Pokémon" value="${esc(duo.q)}"><select id="duoGen" aria-label="Génération">${opts([1,2,3,4,5,6,7,8,9].map(i=>[i,'Génération '+i]),duo.gen,'Toutes générations')}</select></div>
 <div id="duoScore"></div><button id="artDuel">Créer une carte de comparaison</button><div id="duoChips" class="row"></div>
 ${duel.other.length?'':`<p class="mut">${esc(duel.name)} n’a encore rien partagé.</p>`}
 <div id="duoList"></div></div>`
 const wrappedRows=scores=>scores.flatMap(score=>{
  const sp=SPECIES.find(([,label])=>cleanName(label)===cleanName(score.pokemon))
  if(!sp)return []
  const form=publishedForm(sp[0],score)
  return [{sp:sp[0],label:sp[1],gen:sp[2],date:score.date,n:num(score.n),game:score.game,method:typeof score.method==='string'?score.method:'',form:form||'',unknown:!!displayForms[sp[0]]&&!form,sex:score.sex}]
 })
 const wrapYears=ChromaWrapped.years([...wrappedRows(duel.mine),...wrappedRows(duel.other)])
 if(new Date().getMonth()===11&&!wrapYears.includes(String(new Date().getFullYear())))wrapYears.unshift(String(new Date().getFullYear()))
 const wrapHost=document.createElement('div')
 box.querySelector('.rival-focus').after(wrapHost)
 WrappedApp.entry(wrapHost,wrapYears,async year=>{
  const token=session,code=profile.code
  const fresh=safeProfile(await request('/rest/v1/rpc/dex_rivals',{op:'list'}))
  const current=fresh.duels?.find(d=>d.id===duel.id&&d.accepted)
  if(!current||token!==session||code!==profile.code||fresh.code!==code)throw Error('Rivalité indisponible. Actualise les données et réessaie.')
  return ChromaWrapped.build({year,rows:wrappedRows(current.mine),other:wrappedRows(current.other),name:fresh.name,rival:current.name,palette:WrappedApp.palette()})
 },true)
 box.querySelectorAll('[data-duo-mode]').forEach(b=>b.onclick=()=>{living.mode=b.dataset.duoMode;saveLiving(duel.id);mountDuo();box.querySelector('[data-duo-mode="'+living.mode+'"]')?.focus({preventScroll:true})})
 $('#duoPublish').onclick=()=>config.auto?chooseShared():selectScores(duel)
 $('#favoriteToggle').onclick=()=>favoriteAction(duel)
 box.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  duo.view=b.dataset.view
  try{localStorage.setItem(duoViewKey(duel.id),duo.view)}catch{}
  mountDuo()
 })
 $('#artDuel').onclick=()=>{
  const pool=duoData(duel).filter(r=>!duo.gen||r.gen==duo.gen)
  shareArtwork('duel',{left:profile.name,right:duel.name,total:pool.length,scope:duo.gen?'Génération '+duo.gen:'National',
   mine:pool.filter(r=>r.me.length).length,theirs:pool.filter(r=>r.rival.length).length,both:pool.filter(r=>r.state==='both').length})
 }
 $('#shareChoose').onclick=chooseShared
 if($('#shareStop'))$('#shareStop').onclick=()=>{
  if(!setShareConfig({...shareConfig(),auto:false})){home(true);return}
  clearTimeout(shareTimer);home()
  alert('Partage automatique désactivé. Ce qui a déjà été envoyé reste visible : utilise « Partager à la main » pour le modifier.')
 }
 if($('#duoRival'))$('#duoRival').onchange=e=>{duo.rival=e.target.value;try{localStorage.setItem('monshinydex.rival.selected.'+profile.code,duo.rival)}catch{};home()}
 $('#duoSearch').oninput=e=>{duo.q=e.target.value;drawDuo(duel)}
 $('#duoGen').onchange=e=>{duo.gen=e.target.value;drawDuo(duel)}
 $('#duoChips').onclick=e=>{const b=e.target.closest('[data-duo]');if(b){duo.filter=b.dataset.duo;drawDuo(duel)}}
 $('#duoList').onclick=e=>{const b=e.target.closest('[data-species]');if(b)openFreshRivalCapture(duel,Number(b.dataset.species))}
 syncLivingRace();if(living.mode==='living')mountLiving(duel,$('#livingPane'));else drawDuo(duel)
}
function syncLivingRace(){
 const race=$('#raceBattle')
 if(!race)return
 const compact=living.mode==='living'&&profile.duels?.some(d=>d.accepted)
 race.classList.toggle('living-race-compact',!!compact)
 if(compact&&$('#racePanel'))$('#racePanel').open=false
 let button=$('#livingRaceExpand')
 if(!button){button=document.createElement('button');button.id='livingRaceExpand';button.textContent='Afficher les courses';race.prepend(button)}
 button.hidden=!compact
 const summary=$('#raceCompactSummary')
 if(summary?.textContent)button.textContent=summary.textContent.startsWith('Course terminée')?'Voir la course':'Reprendre la course'
 button.onclick=()=>{living.mode='compare';saveLiving(duo.rival);mountDuo();race.scrollIntoView({block:'start'})}
}
function duelCard(duel){
 const status=duel.accepted
  ? `Toi · ${duel.mine.length} score(s) partagé(s) / ${esc(duel.name)} · ${duel.other.length}`
  : duel.incoming?'Invitation reçue':'Invitation envoyée'
 const actions=duel.accepted
  ? '<button value="compare">Comparer les scores</button>'+(shareConfig().auto?'':'<button value="share">Partager à la main</button>')
  : duel.incoming?'<button class="pri" value="accept">Accepter</button>':''
 const remove='<button class="danger" value="remove">'+(duel.accepted?'Terminer la rivalité':duel.incoming?'Refuser':'Annuler')+'</button>'
 return `<article class="rival-card" data-duel="${esc(duel.id)}"><h3>${esc(duel.name)}</h3><p class="mut">${status}</p>
 <div class="row">${actions}${duel.accepted?'':remove}</div>${duel.accepted?`<details><summary>Gérer la rivalité</summary>${remove}</details>`:''}</article>`
}
function home(skipShare=false){
 if(profile.code){profile=safeProfile(profile);if(favoriteMark===null)favoriteMark=JSON.stringify(favoriteRows())}
 let body='<p class="mut">Invitations en attente de configuration Supabase.</p>'
 if(server&&key){
  if(!session)body='<label class="inline-check"><input type="checkbox" id="rememberRivals">Rester connecté sur cet appareil</label><div id="googleLogin"></div><form id="login"><label>E-mail<input type="email" required name="email"></label><label>Mot de passe<input type="password" minlength="8" required name="password"></label><button class="pri">Connexion</button> <button value="signup">Créer mon compte</button> <button type="button" id="resend">Renvoyer le mail de confirmation</button></form>'
  else if(!profile.code)body='<form id="profile"><label>Pseudo<input name="nickname" required maxlength="28"></label><button>Créer mon profil</button></form>'
  else body=`<section class="rival-card" id="raceBattle"></section><div id="duo"></div>
  <div class="row rival-heading"><strong>Mes rivalités</strong><button type="button" id="reload">Actualiser</button></div>
  ${profile.duels.map(duelCard).join('')||'<p class="mut">Invite un ami pour comparer vos shasses.</p>'}
  <section id="comparison"></section>
  <section class="rival-card"><h3>Inviter un ami</h3><div id="inviteLink"></div>
  <details><summary>Utiliser un code ami</summary><p>Ton code · <strong>${esc(profile.code)}</strong></p>
  <form class="row" id="invite"><input name="code" required placeholder="Code de ton ami" aria-label="Code de ton ami"><button>Inviter</button></form></details></section>
  <details class="rival-card"><summary>Mon compte · ${esc(profile.name)}</summary><button id="leave">Déconnexion</button></details>`
  if(session&&!profile.code)body+='<p><button id="leave">Déconnexion</button></p>'
 }
 if(!session||!profile.code)body+='<section id="comparison"></section>'
 body+=`<details class="rival-card"><summary>Importer l’historique Excel</summary><label>Fichier Shasse All Stars<input type="file" id="book" accept=".xlsx"></label><div id="review"></div></details>`
 if(tab!=='rivals'){tab='rivals';return render()}
 $('#rivals').innerHTML='<section hidden id="rivalGuide" class="rival-card" tabindex="-1"><h2>Bienvenue dans Rivalités</h2><p>Compare ton Dex avec celui d’un ami ou lancez une course au shiny.</p><ol><li>Connecte-toi et choisis ton pseudo.</li><li>Envoie un lien d’invitation à ton ami ou saisis son code.</li><li>Après acceptation, choisis les captures à partager. Les détails sont facultatifs.</li><li>Retrouve les espèces en commun dans le Dex comparé ou démarre une Race Battle.</li></ol><p>Pour montrer ta collection sans compte, utilise Vitrine → Profil public.</p></section>'+body+'<button id="rivalHelp" aria-expanded="false" aria-controls="rivalGuide">? Aide</button>'
 $('#rivalHelp').onclick=()=>{
  const guide=$('#rivalGuide')
  guide.hidden=!guide.hidden
  $('#rivalHelp').setAttribute('aria-expanded',String(!guide.hidden))
  if(!guide.hidden){guide.focus();guide.scrollIntoView({block:'start'})}
 }
 if($('#duo'))mountDuo()
 mountRaceBattle()
 if($('#duoRival'))syncLivingRace()
 if(skipShare!==true&&activeShare()){
  const check=needsShareCheck()
  checkedGeneration=authGeneration
  checkedProfile=profile
  checkedConfig=shareConfig()
  if(check)scheduleShare()
 }

 inviteUI()
 if($('#book'))$('#book').onchange=e=>run(async()=>{await readWorkbook(e.target.files[0]);showArchive()})
 if($('#review')&&archive.length&&players.length===2)showArchive()
 const googleBox=$('#googleLogin')
 if(googleBox)googleLogin(googleBox).catch(()=>{
  googleBox.textContent='Connexion Google indisponible. Réessaie ou utilise ton e-mail.'
 })
 if($('#resend'))$('#resend').onclick=()=>run(async()=>{
  const email=$('#login').elements.email
  if(!email.reportValidity())return
  await request('/auth/v1/resend'+redirect,{type:'signup',email:email.value.trim()})
  alert('Demande envoyée. Si ton inscription est en attente, ouvre le dernier mail reçu.')
 })
 if($('#login'))$('#login').onsubmit=e=>{
  e.preventDefault()
  const signup=e.submitter?.value==='signup'
  const credentials=Object.fromEntries(new FormData(e.target))
  run(async()=>{
   const result=await request('/auth/v1/'+(signup?'signup'+redirect:'token?grant_type=password'),credentials)
   if(!result.access_token)return alert('Vérifie ton e-mail, puis connecte-toi.')
   acceptRivalSession(result,$('#rememberRivals')?.checked)
   await refresh()
  })
 }
 for(const id of ['profile','invite']){
  const form=$('#'+id)
  if(form)form.onsubmit=e=>{e.preventDefault();run(()=>refresh(id,form.elements[0].value))}
 }
 if($('#leave'))$('#leave').onclick=()=>{
  if(busy)return
  const token=session
  clearRivalSession();shareNote='';clearTimeout(shareTimer);home()
  if(token)fetch(server+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token}}).catch(()=>{})
 }
 if($('#reload'))$('#reload').onclick=()=>run(()=>refresh())
 document.querySelectorAll('#rivals [data-duel] button').forEach(button=>button.onclick=()=>{
  const id=button.closest('[data-duel]').dataset.duel
  const duel=profile.duels.find(d=>d.id===id)
  if(button.value==='compare'){
   $('#comparison').dataset.active=id
   compare(duel.mine,duel.other,[profile.name,duel.name])
   $('#comparison').scrollIntoView()
   return
  }
  if(button.value==='share')return selectScores(duel)
  if(button.value==='remove'&&duel.accepted&&!confirm('Mettre fin à cette rivalité et retirer les scores partagés ?'))return
  run(()=>refresh(button.value,id))
 })
}
function showArchive(){
 const review=$('#review')
 const unknown=archive.filter(s=>s.player===-1)
 review.innerHTML=unknown.map((s,i)=>'<label>'+esc(s.pokemon)+' · '+esc(s.raw)+'<select data-owner="'+i+'">'+opts([['0',players[0]],['1',players[1]]],'','Joueur à préciser')+'</select></label>').join('')
 function update(){compare(...[0,1].map(i=>archive.filter(s=>s.player===i)),players)}
 review.querySelectorAll('select').forEach(select=>select.onchange=()=>{
  unknown[select.dataset.owner].player=select.value===''?-1:Number(select.value)
  update()
 })
 update()
}
function selectScores(duel){
 const ownerGeneration=authGeneration
 const captures=[...S.catches]
 const rows=localScores()
 if(players.length===2){
  const column=prompt('Inclure tes scores Excel ? Saisis ton pseudo du classeur ou laisse vide pour utiliser uniquement ta collection.')
  if(column===null)return
  if(column.trim()){
   const owner=players.findIndex(p=>cleanName(p)===cleanName(column))
   if(owner<0)return alert('Pseudo absent du classeur.')
   for(const s of archive.filter(s=>s.player===owner&&s.n)){
    if(!rows.some(r=>r.pokemon===s.pokemon&&r.game===s.game&&r.n===s.n))
     rows.push({pokemon:s.pokemon,game:s.game,gen:s.gen||'',n:s.n,approx:s.approx})
   }
  }
 }
 const entries=manualScoreEntries(rows,captures,duel.mine)
 panel('Partager avec '+duel.name,'<div class="share-manual"><p>Choisis les scores que ton rival pourra voir. Pour remplacer un ancien score, décoche-le et coche sa nouvelle version. Pour retirer le partage, décoche tout et enregistre.</p><div class="row"><input type="search" id="scoreSearch" aria-label="Rechercher un score" placeholder="Pokémon, jeu ou méthode"><button id="allScores">Cocher les résultats</button><button id="clearScores">Décocher les résultats</button></div><div id="picks"></div><div class="row rival-share"><span id="scoreCount" role="status"></span><button id="shareBack">Retour</button><button class="pri" id="publish">Enregistrer le partage</button></div></div>')
 $('#picks').insertAdjacentHTML('beforebegin',shareDetailsOption(duel.mine.some(s=>Object.keys(shareableDetails(s)).some(k=>k!=='form')),duel.mine.some(s=>!!s.form))+
  '<label class="row"><input type="checkbox" id="refreshScoreDetails">Actualiser les formes et détails des captures locales déjà partagées</label>')
 let refreshDetails=false
 $('#shareDetails').onchange=$('#shareForms').onchange=()=>{refreshDetails=true}
 $('#picks').innerHTML=entries.map(({score:s,capture,previous,retained})=>{
  const label=[s.pokemon,capture?.form||previous?.form,s.game,s.method,s.date,s.approx?'≈ '+s.n:s.n||'Compteur inconnu',retained?'Déjà partagé · absent de cette liste locale':''].filter(Boolean).map(esc).join(' · ')
  return '<label class="row" style="flex-direction:row"><input type="checkbox" '+(previous?'checked':'')+'>'+label+'</label>'
 }).join('')
 const checks=Array.from($('#picks').querySelectorAll('input'))
 const count=()=>{$('#scoreCount').textContent=checks.filter(c=>c.checked).length+' sélectionné(s)'}
 const search=$('#scoreSearch')
 search.oninput=()=>{
  const query=cleanName(search.value)
  checks.forEach(c=>{c.parentElement.hidden=!cleanName(c.parentElement.textContent).includes(query)})
 }
 $('#picks').onchange=count
 for(const [id,checked] of [['allScores',true],['clearScores',false]]){
  $('#'+id).onclick=()=>{checks.filter(c=>!c.parentElement.hidden).forEach(c=>{c.checked=checked});count()}
 }
 $('#shareBack').onclick=()=>{dlg.close();home()}
 if(!checks.length)$('#picks').textContent='Ajoute une capture à ta collection pour partager un premier score.'
 count()
 $('#publish').onclick=()=>{const details=$('#shareDetails').checked
  const selected=manualScorePayload(entries,checks,details,refreshDetails||$('#refreshScoreDetails').checked,$('#shareForms').checked)
  previewShare([duel],selected,()=>run(async()=>{
  const fresh=await request('/rest/v1/rpc/dex_rivals',{op:'list'});const current=fresh.duels?.find(d=>d.id===duel.id&&d.accepted);if(!current||signature(current.mine)!==signature(duel.mine))throw Error('Le partage a changé. Rouvre les réglages avant de confirmer.')
  const updated=await request('/rest/v1/rpc/dex_rivals',{op:'share',argument:duel.id,scores:selected},true,()=>ownerGeneration===authGeneration)
  verifySharedScores(updated,duel.id,selected)
  profile=safeProfile(updated)
  dlg.close()
  home()
  $('#duo')?.insertAdjacentHTML('afterbegin',`<p class="mut" role="status">${esc(shareReceipt(selected))}</p>`)}))}
}
window.renderRivals=home
const rivalEditing=()=>dlg.open||$('#racePanel')?.open||document.activeElement?.matches('#rivals input,#rivals select')
setInterval(()=>{
 if(!session||tab!=='rivals'||rivalEditing()||busy||sharing||document.hidden)return
 busy=true; (async()=>{
  const updated=safeProfile(await request('/rest/v1/rpc/dex_rivals',{op:'list'}))
  if(tab!=='rivals'||rivalEditing()||JSON.stringify(updated)===JSON.stringify(profile))return
  profile=updated;home()
 })().catch(()=>{}).finally(()=>{busy=false})
},5000)
document.addEventListener('click',e=>{
 if(e.target.closest('[data-rivals]')){
  tab='rivals';render();window.scrollTo(0,0)
  if(session||storedRivalSession())run(restoreRivalSession)
 }
})
if(incoming!==null&&!validLink(incoming))alert('Lien d’invitation invalide.')
const callback=new URLSearchParams(location.hash.slice(1))
if(callback.has('access_token')||callback.has('error_code')){
 history.replaceState(null,'',location.pathname+location.search)
 home()
 const notice=document.createElement('p')
 notice.textContent=callback.has('error_code')
  ? 'Lien invalide ou expiré. Essaie de te connecter ou demande un nouveau mail.'
  : 'Retour de confirmation. Connecte-toi pour accéder à Rivalités.'
 $('#rivals').prepend(notice)
}else if(pending){home();if(storedRivalSession())run(restoreRivalSession)}
})()
