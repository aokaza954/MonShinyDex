(()=>{
const server='https://rkxjovarsezfugsoonkg.supabase.co'
const key='sb_publishable_EyguyxTxEjng1u0T1gAkSQ_0FeSqaC5'
const redirect='?redirect_to='+encodeURIComponent('https://aokaza954.github.io/MonShinyDex/')
let session='',profile={},archive=[],players=[],busy=false
const cleanName=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()
const gameIds={'orargentcristal':1,'pkm lffr':3,'pkm emeraude':2,'pkm pdpl':4,'pkm hgss':5,'pkm nb':6,'pkm n2b2':7,'usul':11}
function parseRows(sheet,rows){
 const game=GAMES[gameIds[cleanName(sheet)]]||sheet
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
 async function xml(path){
  const source=await zip.file(path).async('string')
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
 return S.catches.map(c=>({pokemon:name(c.sp),gen:BY.get(c.sp)[2],game:c.game||'Autre',method:c.method||'',n:num(c.n),date:c.date||''}))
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
  const filters=Array.from(dlg.querySelectorAll('[data-filter]'))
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
 dlg.querySelectorAll('[data-filter]').forEach(f=>f.onchange=draw)
 $('#rSearch').oninput=draw
 draw()
}
async function request(path,data){
 const headers={apikey:key,'Content-Type':'application/json'}
 if(session)headers.Authorization='Bearer '+session
 const response=await fetch(server+path,{method:'POST',headers,body:JSON.stringify(data)})
 const result=await response.json()
 if(response.status===401){session='';profile={};home()}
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
 profile=await request('/rest/v1/rpc/dex_rivals',{op,argument,scores})
 if($('#rivals'))home()
}
const inviteKey='monshinydex.invitation'
const page=new URL(location.href)
const incoming=page.searchParams.get('invite')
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
 history.replaceState(null,'',page.pathname+page.search+page.hash)
}
async function copyInvite(){
 const result=await request('/rest/v1/rpc/dex_rivals',{op:'new_link'})
 const url=new URL('https://aokaza954.github.io/MonShinyDex/')
 url.searchParams.set('invite',result.ticket||profile.code)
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
   if(!container.isConnected||!dlg.open||session)return
   try{
    const result=await request('/auth/v1/token?grant_type=id_token',{
     provider:'google',id_token:credential,nonce
    })
    if(!result.access_token)throw Error('Connexion Google impossible.')
    session=result.access_token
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
function compareDex(duel){
 const view=$('#comparison')
 const owners=[profile.name,duel.name]
 const shared=[duel.mine,duel.other].map(rows=>{
  const byName=new Map()
  for(const score of rows){
   const key=cleanName(score.pokemon)
   if(!byName.has(key))byName.set(key,[])
   byName.get(key).push(score)
  }
  return byName
 })
 const disclosed=SPECIES.filter(([,label])=>shared.some(map=>map.has(cleanName(label)))).length
 view.innerHTML=`<h3>Pokédex côte à côte</h3>
 <div class="row"><input type="search" id="duoSearch" placeholder="Nom ou numéro" aria-label="Rechercher un Pokémon">
 <select id="duoFilter" aria-label="Captures partagées"><option value="shared">Au moins une capture partagée</option><option value="all">Toutes les espèces</option><option value="both">Partagées par les deux</option><option value="one">Partagées par un seul</option></select></div>
 <div id="duoDetail" class="rival-card" hidden></div>
 <div class="duo-grid" id="duoList"></div>`
 const search=$('#duoSearch'),filter=$('#duoFilter'),list=$('#duoList'),detail=$('#duoDetail')
 filter.value=disclosed?'shared':'all'
 function draw(){
  const query=cleanName(search.value).replace(/^#/,'')
  const rows=SPECIES.filter(([id,label])=>{
   const count=shared.filter(map=>map.has(cleanName(label))).length
   const matches=String(id).includes(query)||(!hidden(id,got())&&cleanName(label).includes(query))
   return matches&&(filter.value==='all'||(filter.value==='shared'&&count>0)||(filter.value==='both'&&count===2)||(filter.value==='one'&&count===1))
  })
  list.innerHTML=rows.map(([id,label])=>{
   const display=hidden(id,got())?'#'+id:esc(label)
   return `<button class="duo-tile" data-species="${id}"><strong>${display}</strong>${shared.map((map,i)=>{
    const count=map.get(cleanName(label))?.length||0
    return `<span class="${count?'duo-owned':'mut'}">${esc(owners[i])} · ${count?'✓ '+count:'—'}</span>`
   }).join('')}</button>`
  }).join('')||'<p>Aucun Pokémon pour ces filtres.</p>'
 }
 search.oninput=filter.onchange=draw
 list.onclick=e=>{
  const button=e.target.closest('[data-species]')
  if(!button)return
  const id=Number(button.dataset.species),label=name(id)
  detail.hidden=false
  detail.innerHTML=`<div class="row rival-heading"><h3>${hidden(id,got())?'#'+id:esc(label)}</h3><button id="duoClose">Fermer la fiche</button></div><div class="duo-columns">${shared.map((map,i)=>{
   const rows=map.get(cleanName(label))||[]
   return `<section><h4>${esc(owners[i])}</h4>${rows.length?rows.map(s=>`<p><b>${s.n?esc((s.approx?'≈ ':'')+s.n.toLocaleString('fr-FR')+' rencontres'):'Compteur inconnu'}</b><br>${[s.game,s.method,s.date].filter(Boolean).map(esc).join(' · ')}</p>`).join(''):'<p class="mut">Aucune capture partagée</p>'}</section>`
  }).join('')}</div>`
  $('#duoClose').onclick=()=>{detail.hidden=true;button.focus()}
  $('#duoClose').focus({preventScroll:true})
  detail.scrollIntoView({block:'center'})
 }
 draw()
}
function duelCard(duel){
 const status=duel.accepted
  ? `Toi · ${duel.mine.length} score(s) partagé(s) / ${esc(duel.name)} · ${duel.other.length}`
  : duel.incoming?'Invitation reçue':'Invitation envoyée'
 const actions=duel.accepted
  ? '<button class="pri" value="dex">Comparer les Pokédex</button><button value="compare">Comparer les scores</button><button value="share">Choisir mes scores</button>'
  : duel.incoming?'<button class="pri" value="accept">Accepter</button>':''
 const remove='<button class="danger" value="remove">'+(duel.accepted?'Terminer la rivalité':duel.incoming?'Refuser':'Annuler')+'</button>'
 return `<article class="rival-card" data-duel="${esc(duel.id)}"><h3>${esc(duel.name)}</h3><p class="mut">${status}</p>
 <div class="row">${actions}${duel.accepted?'':remove}</div>${duel.accepted?`<details><summary>Gérer la rivalité</summary>${remove}</details>`:''}</article>`
}
function home(){
 let body='<p class="mut">Invitations en attente de configuration Supabase.</p>'
 if(server&&key){
  if(!session)body='<div id="googleLogin"></div><form id="login"><label>E-mail<input type="email" required name="email"></label><label>Mot de passe<input type="password" minlength="8" required name="password"></label><button class="pri">Connexion</button> <button value="signup">Créer mon compte</button> <button type="button" id="resend">Renvoyer le mail de confirmation</button></form>'
  else if(!profile.code)body='<form id="profile"><label>Pseudo<input name="nickname" required maxlength="28"></label><button>Créer mon profil</button></form>'
  else body=`<div class="row rival-heading"><strong>Mes rivalités</strong><button type="button" id="reload">Actualiser</button></div>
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
 panel('Rivalités','<section id="rivals">'+body+'</section>')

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
   session=result.access_token
   await refresh()
  })
 }
 for(const id of ['profile','invite']){
  const form=$('#'+id)
  if(form)form.onsubmit=e=>{e.preventDefault();run(()=>refresh(id,form.elements[0].value))}
 }
 if($('#leave'))$('#leave').onclick=()=>{if(!busy){session='';profile={};home()}}
 if($('#reload'))$('#reload').onclick=()=>run(()=>refresh())
 dlg.querySelectorAll('[data-duel] button').forEach(button=>button.onclick=()=>{
  const id=button.closest('[data-duel]').dataset.duel
  const duel=profile.duels.find(d=>d.id===id)
  if(button.value==='dex'){
   delete $('#comparison').dataset.active
   compareDex(duel)
   $('#comparison').scrollIntoView()
   return
  }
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
 panel('Partager avec '+duel.name,'<div id="rivals"><p>Choisis les scores que ton rival pourra voir. Pour retirer le partage, décoche tout et enregistre.</p><div class="row"><input type="search" id="scoreSearch" aria-label="Rechercher un score" placeholder="Pokémon, jeu ou méthode"><button id="allScores">Cocher les résultats</button><button id="clearScores">Décocher les résultats</button></div><div id="picks"></div><div class="row rival-share"><span id="scoreCount" role="status"></span><button id="shareBack">Retour</button><button class="pri" id="publish">Enregistrer le partage</button></div></div>')
 const previous=duel.mine.map(s=>JSON.stringify(s,Object.keys(s).sort()))
 $('#picks').innerHTML=rows.map(s=>{
  const index=previous.indexOf(JSON.stringify(s,Object.keys(s).sort()))
  if(index>=0)previous.splice(index,1)
  return '<label class="row" style="flex-direction:row"><input type="checkbox" '+(index>=0?'checked':'')+'>'+[s.pokemon,s.game,s.method,s.date,s.approx?'≈ '+s.n:s.n||'Compteur inconnu'].filter(Boolean).map(esc).join(' · ')+'</label>'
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
 $('#shareBack').onclick=home
 if(!checks.length)$('#picks').textContent='Ajoute une capture à ta collection pour partager un premier score.'
 count()
 $('#publish').onclick=()=>run(()=>refresh('share',duel.id,rows.filter((_,i)=>checks[i].checked)))
}
setInterval(()=>{
 const view=$('#comparison')
 const id=view?.dataset.active
 if(!session||!dlg.open||!id||busy||document.hidden)return
 run(async()=>{
  const updated=await request('/rest/v1/rpc/dex_rivals',{op:'list'})
  if(!view.isConnected||view.dataset.active!==id)return
  const duel=updated.duels?.find(d=>d.id===id&&d.accepted)
  const previous=profile.duels.find(d=>d.id===id)
  profile=updated
  if(!duel)return home()
  if(JSON.stringify(previous)!==JSON.stringify(duel))compare(duel.mine,duel.other,[profile.name,duel.name])
 })
},30000)
document.addEventListener('click',e=>{
 if(e.target.closest('[data-rivals]')){
  home()
  if(session)run(()=>refresh())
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
}else if(pending)home()
})()
