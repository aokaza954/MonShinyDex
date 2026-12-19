/* Each participant owns one local hunt per room. Supabase serializes updates and the finish. */
// N'envoyer que les champs du protocole, y compris pour les fins restaurées.
function raceState(p){
 const integer=v=>Number.isSafeInteger(v)&&v>=0?v:0
 return {version:integer(p.version),phase:integer(p.phase),previous:integer(p.previous),
  count:integer(p.count),seconds:integer(p.seconds),running:p.running===true,
  history:(Array.isArray(p.history)?p.history:[]).slice(-20).map(row=>({
   number:integer(row?.number),n:integer(row?.n),result:row?.result==='Shiny raté'?'Shiny raté':'Shiny hors cible capturé'
  }))}
}
function racePayload(h){
 return {
  version:h.raceVersion||0,phase:h.phases,previous:h.total,count:h.n,seconds:elapsed(h),running:!!h.run,
  history:(Array.isArray(h.phaseLog)?h.phaseLog:[]).slice(-20).map(p=>({number:p.number,n:p.n,result:p.result}))
 }
}
function raceFinish(h,record){
 if(h.racePaused)record.racePaused=true
 if(h.raceId)record.raceFinish={room:h.raceId,account:h.raceAccount,payload:racePayload(h)}
}

function initRaceBattle({request,getSession,getProfile}){
 const raceRpc=(operation,argument='',payload={})=>request('/rest/v1/rpc/dex_race',{operation,argument,payload:['finish','sync'].includes(operation)?raceState(payload):payload})
 let activeRace=null,raceAccount='',raceRooms=[],raceBusy=false,raceTimer,raceError='',raceLast=0,raceNotice=''
 const ownMember=room=>room.members.find(member=>member.mine)
 const raceHunt=id=>S.hunts.find(h=>h.raceId===id&&h.raceAccount===getProfile().code)
 function raceStamp(h){
  return JSON.stringify([h.n,h.phases,h.total,h.time,h.run,h.phaseLog])
 }
 function applyRaceState(h,member){
  const state=member.state
  const details=new Map((h.phaseLog||[]).map(p=>[p.number,p]))
  h.phaseLog=state.history.map(p=>{
   const local=details.get(p.number)
   return local&&local.n===p.n&&local.result===p.result?local:{...p,sp:null,journaled:true}
  })
  Object.assign(h,{n:state.count,phases:state.phase,total:state.previous,time:raceSeconds(member),run:state.running?Date.now():0,raceVersion:member.version})
  h.raceStamp=raceStamp(h)
 }
 function attachRace(room,game){
  if(room.finished||!game)return
  let h=raceHunt(room.id)
  if(!h){
   h={id:uid(),sp:room.species,game,method:room.method||'Rencontres',odds:room.odds||4096,phaseLog:[],
     step:1,place:'',n:0,total:0,phases:0,time:0,run:0,raceId:room.id,raceAccount:getProfile().code,
     raceMethod:room.method,raceOdds:room.odds}
   applyRaceState(h,ownMember(room))
   S.hunts.push(h)
  }
  save()
 }
 function raceSeconds(member,finished=false){
  const state=member.state
  const delta=Math.floor((Date.now()-Date.parse(member.updated))/1000)
  return state.seconds+(state.running&&!finished?Math.max(0,Math.min(15,delta||0)):0)
 }
 function scheduleRace(){
  clearTimeout(raceTimer)
  if(getSession()&&getProfile().code)raceTimer=setTimeout(()=>raceTick(true),300)
 }
 async function withRace(task){
  if(raceBusy||!getSession()||!getProfile().code)return
  raceBusy=true
  const account=getProfile().code
  try{
   await task(account)
   if(getProfile().code===account){raceError='';raceLast=Date.now()}
  }catch(error){
   if(getProfile().code===account)raceError=/attente de configuration/.test(error.message)?'Race Battle attend l’installation de sa base Supabase.':error.message
  }finally{
   raceBusy=false
   if(getProfile().code===account)drawRace()
  }
 }
 async function discoverRace(account){
  const rooms=await raceRpc('list')
  if(getProfile().code!==account)return
  raceRooms=Array.isArray(rooms)?rooms:[]
  const preferred=(()=>{try{return localStorage.getItem('monshinydex.race.active.'+account)}catch{return null}})()
  const candidate=raceRooms.find(r=>!r.finished&&r.id===preferred)||raceRooms.find(r=>!r.finished)
  if(!activeRace&&candidate){
   const room=await raceRpc('read',candidate.id)
   if(getProfile().code!==account)return
   activeRace=room
   if(ownMember(room)?.game&&!raceHunt(room.id))attachRace(room,ownMember(room).game)
  }
 }
 function rememberRace(room){
  try{localStorage.setItem('monshinydex.race.active.'+getProfile().code,room.id)}catch{}
 }
 async function raceTick(sendOnly=false){
  if(!getSession()||!getProfile().code||broken||staleDex)return
  const pending=S.journal.filter(j=>!j.racePaused&&j.raceFinish?.account===getProfile().code)
  const linked=S.hunts.filter(h=>!h.racePaused&&h.raceAccount===getProfile().code&&h.raceId&&!h.raceClosed)
  if(sendOnly&&!pending.length&&!linked.some(h=>raceStamp(h)!==h.raceStamp))return
  await withRace(async account=>{
   if(!sendOnly&&tab==='rivals'&&!activeRace)await discoverRace(account)
   for(const entry of pending){
    const finish=entry.raceFinish
    if(getProfile().code!==account)return
    const room=await raceRpc('finish',finish.room,{...finish.payload,running:false})
    if(getProfile().code!==account)return
    if(room.finished){
     delete entry.raceFinish
     save()
    }else if(!room.accepted){
     entry.racePaused=true
     save()
     throw Error('Fin non synchronisée : le compteur serveur a changé. Vérifie la course avant de reprendre.')
    }
    if(activeRace?.id===room.id)activeRace=room
   }
   for(const h of linked){
    if(getProfile().code!==account)return
    const stamp=raceStamp(h)
    const dirty=stamp!==h.raceStamp
    const heartbeat=h.run&&Date.now()-(h.raceSent||0)>10000
    const write=dirty||heartbeat
    if(!write&&sendOnly)continue
    const room=await raceRpc(write?'sync':'read',h.raceId,write?racePayload(h):{})
    if(getProfile().code!==account)return
    const member=ownMember(room)
    let changed=false
    if(room.finished){h.raceClosed=true;changed=true}
    else if(room.accepted){
     h.raceVersion=member.version;h.raceStamp=stamp;h.raceSent=Date.now();changed=true
     // A capture may have been recorded while the request was in flight.
     const queued=S.journal.find(j=>j.raceFinish?.room===h.raceId&&j.raceFinish.account===account)
     if(queued)queued.raceFinish.payload.version=member.version
    }else if(member.version!==h.raceVersion){
     applyRaceState(h,member);changed=true
     if(dirty)raceNotice='Compteur local en conflit : dernière version serveur restaurée.'
    }
    if(changed){
     save()
     if(tab==='hunt'&&!dlg.open&&(room.finished||!room.accepted))render()
    }
    if(activeRace?.id===room.id)activeRace=room
   }
   if(!sendOnly&&activeRace&&!activeRace.finished&&!linked.some(h=>h.raceId===activeRace.id)){
    const room=await raceRpc('read',activeRace.id)
    if(getProfile().code===account)activeRace=room
   }
  })
 }
 setInterval(()=>{
  if(getSession()&&(tab==='rivals'||activeRace||S.hunts.some(h=>h.raceId)||S.journal.some(j=>j.raceFinish)))raceTick()
 },3000)
 window.addEventListener('online',()=>raceTick())

 function drawRace(){
  const box=$('#raceBattle')
  if(!box||!getProfile().code||raceAccount!==getProfile().code)return
  $('#raceStatus').textContent=(raceError?'Connexion / synchronisation : '+raceError+' · ':'')+(raceNotice?raceNotice+' · ':'')+(raceLast?'Dernière mise à jour : '+new Date(raceLast).toLocaleTimeString('fr-FR'):'Recherche des courses…')
  const picker=$('#racePicker')
  const options=opts(raceRooms.map(r=>[r.id,(hidden(r.species,got())?'#'+r.species:name(r.species))+(r.finished||r.id===activeRace?.id&&activeRace.finished?' · terminée':'')]),activeRace?.id,'Choisir une course')
  if(picker.raceOptions!==options){picker.innerHTML=options;picker.raceOptions=options}
  const content=$('#raceContent')
  const room=activeRace
  if(!room){content.innerHTML='<p class="mut">Aucune course en cours.</p>';if($('#raceCompactSummary'))$('#raceCompactSummary').textContent='';if($('#livingRaceExpand'))$('#livingRaceExpand').textContent='Afficher les courses';return}
  const winner=room.members.find(x=>x.winner)
  const linked=raceHunt(room.id)
  const members=room.members.map(member=>member.mine&&linked&&!room.finished
   ?{...member,state:racePayload(linked),updated:new Date().toISOString()}:member)
  const total=member=>member.state.previous+member.state.count
  const leader=Math.max(0,...members.map(total))
  const masked=hidden(room.species,got())
  if($('#raceCompactSummary'))$('#raceCompactSummary').textContent=(room.finished?'Course terminée':'Course en cours')+' · '+(masked?'#'+room.species:name(room.species))+' · '+members.map(m=>m.name+' : '+encounterCount(total(m))).join(' / ')+(raceError?' · Hors synchronisation':'')+(raceLast?' · '+new Date(raceLast).toLocaleTimeString('fr-FR'):'')
  if($('#livingRaceExpand'))$('#livingRaceExpand').textContent=room.finished?'Voir la course':'Reprendre la course'
  const html=`<div class="row race-heading"><h4>${room.finished?'Course terminée':'Course en cours'} · ${masked?'#'+room.species:esc(name(room.species))}</h4>
  ${room.method?esc(room.method):''} ${room.odds?' · 1/'+room.odds:''}</div>
  <details data-race-history><summary>Inviter à cette course</summary><label>Code d’invitation<input readonly value="${esc(room.code)}" aria-label="Code de la Race Battle"></label><button id="raceCopy">Copier le code</button></details>
  <div class="row">${linked&&!room.finished?'<button class="pri" id="raceHunt">Ouvrir mon compteur</button>':''}</div>
  ${!room.finished&&(!linked||!ownMember(room)?.game)?`<form id="raceResume"><p class="mut">Reprendre cette course, sans code.</p>${sel('Ton jeu','game',GAMES,ownMember(room)?.game||linked?.game||'','Choisir')}<button class="pri">Reprendre mon compteur</button></form>`:''}
  <p class="mut">${room.finished?(winner?'Victoire · '+esc(winner.name):'Course terminée'):'Course en cours · '+room.members.length+' participant(s)'}</p>
  <div class="race-grid">${members.map(member=>`<article class="rival-card">
  <h4>${esc(member.name)}${member.mine?' · Toi':''}</h4><p class="mut">${esc(member.game||(member.mine&&linked?.game)||'Jeu non renseigné')}</p>
  ${member.winner?'<strong class="race-lead">🏆 Victoire</strong>':(!room.finished&&room.members.length>1&&leader>0?(total(member)===leader?'<strong class="race-lead">En tête au compteur</strong>':`<span class="mut">−${encounterCount(leader-total(member))} rencontres</span>`):'')}
  <dl class="race-numbers"><div><dt>Phase ${member.state.phase+1}</dt><dd>${encounterCount(member.state.count)}</dd></div>
  <div><dt>Cumul</dt><dd>${encounterCount(total(member))}</dd></div><div><dt>Temps</dt><dd>${dur(raceSeconds(member,room.finished))}</dd></div></dl>
  <p class="mut">${member.state.phase} phase(s) clôturée(s) · ${room.finished?'Terminé':member.state.running&&Date.now()-Date.parse(member.updated)<15000?'Chrono en cours':'En pause'}</p>
  ${member.state.history.length?`<details data-race-history><summary>Dernières phases</summary><ul>${member.state.history.map(p=>`<li>Phase ${p.number} · ${esc(p.result)} · ${encounterCount(p.n)} rencontres</li>`).join('')}</ul></details>`:''}
  </article>`).join('')}</div>
  ${linked&&!room.finished?`<div class="row race-controls"><button class="pri" data-race-action="inc">+${linked.step}</button>
  <button data-race-action="dec">−${linked.step}</button><button data-race-action="timer">${linked.run?'Pause':'Chrono'}</button>
  <button data-race-action="phase">Phase</button><button data-race-action="found">Capturé !</button></div>`:''}`
  if(content.raceHtml===html)return
  const focused=content.contains(document.activeElement)?document.activeElement?.dataset.raceAction:''
  const expanded=[...content.querySelectorAll('[data-race-history]')].map(e=>e.open)
  content.innerHTML=html;content.raceHtml=html
  content.querySelectorAll('[data-race-history]').forEach((e,i)=>e.open=!!expanded[i])
  content.querySelectorAll('[data-race-action]').forEach(button=>button.onclick=()=>{
   const action=button.dataset.raceAction
   if(!dlg.open)runHuntAction(action,linked)
   $('#raceContent')?.querySelector(`[data-race-action="${action}"]`)?.focus({preventScroll:true})
  })
  if(focused)content.querySelector(`[data-race-action="${focused}"]`)?.focus({preventScroll:true})
  $('#raceCopy').onclick=async()=>{
   try{await navigator.clipboard.writeText(room.code);$('#raceStatus').textContent='Code copié.'}
   catch{prompt('Copie le code de la course.',room.code)}
  }
  if($('#raceResume')){
   const form=$('#raceResume');form.elements.game.required=true;if(linked){form.elements.game.value=linked.game;form.elements.game.disabled=true}
   form.onsubmit=e=>{e.preventDefault();const game=form.elements.game.value
    withRace(async account=>{
     const fresh=await raceRpc('game',room.id,{game})
     if(getProfile().code!==account)return
     activeRace=fresh;attachRace(fresh,ownMember(fresh)?.game||game);rememberRace(fresh)
    })
   }
  }
  if($('#raceHunt'))$('#raceHunt').onclick=()=>{
   active=linked.id;tab='hunt';render()
   document.querySelector(`[data-h="${CSS.escape(linked.id)}"]`)?.scrollIntoView({block:'center'})
  }
 }
 function mountRaceBattle(){
  const box=$('#raceBattle')
  if(!box)return
  if(raceAccount!==getProfile().code){
   raceAccount=getProfile().code;activeRace=null;raceRooms=[];raceError='';raceLast=0;raceNotice=''
  }
  box.innerHTML=`<h3>Race Battle</h3><div id="raceCompactSummary" class="mut"></div><p id="raceStatus" class="mut" role="status"></p><div id="raceContent"></div><details id="racePanel"><summary>Mes courses · Créer / rejoindre</summary>
  <label>Mes courses<select id="racePicker"><option>Choisir une course</option></select></label>
  <div class="race-grid race-setup">
  <form id="raceCreate" class="rival-card"><h4>Créer une course</h4>
  ${sel('Cible','species',SPECIES.map(([id,label])=>[id,hidden(id,got())?'#'+id:label]),'','Choisir')}
  ${sel('Ton jeu','game',GAMES,'','Choisir')}
  ${sel('Méthode commune (facultatif)','method',METHODS,'','Toutes les méthodes')}
  <label>Taux commun (1 sur, facultatif)<input name="odds" type="number" min="1" max="1000000000"></label>
  <button class="pri">Créer</button></form>
  <form id="raceJoin" class="rival-card"><h4>Rejoindre une course</h4>
  <label>Code reçu<input name="code" required pattern="[0-9a-fA-F]{32}" maxlength="32" autocomplete="off"></label>
  ${sel('Ton jeu','game',GAMES,'','Choisir')}<button class="pri">Rejoindre</button></form></div>
  </details>`
  const paused=[...S.hunts.filter(h=>h.racePaused&&h.raceAccount===raceAccount),
   ...S.journal.filter(j=>j.racePaused&&j.raceFinish?.account===raceAccount)]
  if(paused.length){
   box.insertAdjacentHTML('afterbegin','<button id="resumeRaces">Reprendre la synchronisation des courses restaurées ('+paused.length+')</button>')
   $('#resumeRaces').onclick=()=>{
    if(!confirm('Transmettre les compteurs et les phases de ces courses à tes adversaires ?'))return
    for(const entry of paused)delete entry.racePaused
    save()
    if(!broken&&!staleDex)mountRaceBattle()
   }
  }
  const panel=$('#racePanel')
  panel.open=false
  panel.ontoggle=()=>{
   if(panel.open)withRace(discoverRace)
  }
  $('#racePicker').onchange=e=>{
   const id=e.target.value
   if(!id)return
   withRace(async account=>{const room=await raceRpc('read',id);if(getProfile().code===account){activeRace=room;rememberRace(room);if(ownMember(room)?.game&&!raceHunt(room.id))attachRace(room,ownMember(room).game)}})
  }
  for(const [id,operation] of [['raceCreate','create'],['raceJoin','join']]){
   const form=$('#'+id)
   if(operation==='create')form.elements.species.required=true
   form.elements.game.required=true
   form.onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(form))
    withRace(async account=>{
     const room=await raceRpc(operation,data.code||'',{species:Number(data.species)||null,method:data.method||'',odds:Number(data.odds)||null,game:data.game||''})
     if(getProfile().code!==account)return
     activeRace=room
     rememberRace(room);attachRace(room,ownMember(room)?.game||data.game)
     raceRooms=await raceRpc('list');if(panel.isConnected)panel.open=false
    })
   }
  }
  drawRace()
  if(!activeRace)withRace(discoverRace)
 }
 return {mountRaceBattle,scheduleRace}
}
