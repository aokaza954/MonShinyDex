const huntWindows=new Map()
const encounterCount=n=>statNumber.format(num(n))
function huntCard(h,compact=false,focus=false){
 const target=hidden(h.sp,got())?'#'+h.sp:name(h.sp)
 const attrs=action=>`data-a="${action}" data-v="${esc(h.id)}"`
 return `<article class="card hunt-widget${active===h.id?' hunt-selected':''}" data-h="${esc(h.id)}">
 <div class="hunt-header"><div class="hunt-target">${hidden(h.sp,got())?'':img(h.sp)}<div><h3>${esc(target)}</h3>${h.raceId?`<small class="mut">${h.raceClosed?'Race Battle terminée':'Race Battle'}</small><br>`:''}<span class="mut">${[h.game,h.method,h.place].filter(Boolean).map(esc).join(' · ')}</span></div></div>
 <div class="row"><button ${attrs('editHunt')} aria-label="Paramètres de la shasse" title="Paramètres">⚙</button>${compact?'':`<button class="hunt-mobile-entry" ${attrs('mobileHunt')}>Mode Shasse</button><button ${attrs('popHunt')} aria-label="Ouvrir en fenêtre compacte" title="Fenêtre compacte">↗</button>`}</div></div>
 <div class="hunt-counter"><span class="mut">Phase ${h.phases+1}</span><strong>${encounterCount(h.n)}</strong></div>
 <div class="hunt-actions"><button class="pri hunt-increment" ${attrs('inc')}>+${h.step}</button><button ${attrs('dec')}>−${h.step}</button>
 ${focus?`<button class="hunt-undo" ${attrs('undoHunt')} ${canUndoClick(h)?'':'disabled'}>Annuler le dernier clic</button>`:''}
 <button ${attrs('found')}>Capturé !</button><button ${attrs('phase')}>Phase</button></div>
 <dl class="hunt-metrics"><div><dt>Taux de base</dt><dd>1/${h.odds}</dd></div><div><dt>Chance sur la phase</dt><dd data-chance>${h.n?luck(h.n,h.odds):'0 %'}</dd></div><div><dt>Cumul</dt><dd data-total>${encounterCount(h.total+h.n)}</dd></div></dl>
 <div class="row hunt-tools">${compact?"":`<button data-a="artHunt" data-art-hunt="${esc(h.id)}">Visuel</button>`}<button ${attrs('timer')}>${h.run?'Pause':'Chrono'}</button><span data-hunt-clock="${esc(h.id)}">${dur(elapsed(h))}</span></div>
 </article>`
}
function refreshCounter(h){
 function update(doc){
  const card=doc.querySelector(`[data-h="${CSS.escape(h.id)}"]`)
  if(!card)return
  card.querySelector('.hunt-counter strong').textContent=encounterCount(h.n)
  card.querySelector('[data-chance]').textContent=h.n?luck(h.n,h.odds):'0 %'
  card.querySelector('[data-total]').textContent=encounterCount(h.total+h.n)
  const undo=card.querySelector('.hunt-undo')
  if(undo)undo.disabled=!canUndoClick(h)
 }
 for(const card of document.querySelectorAll('.hunt-widget')){
  card.classList.toggle('hunt-selected',card.dataset.h===active)
 }
 update(document)
 const popup=huntWindows.get(h.id)
 try{
  if(popup&&!popup.closed)update(popup.document)
  else huntWindows.delete(h.id)
 }catch{huntWindows.delete(h.id)}
}
function runHuntAction(action,h){
 if(!h)return
 if(action==='inc'||action==='dec'){bump(h,action==='inc'?1:-1);return}
 if(action==='timer'){
  if(h.run){h.time=elapsed(h);h.run=0}else h.run=Date.now()
  active=h.id;save();render();return
 }
 if(action==='popHunt'){openHuntWindow(h);return}
 if(action==='editHunt'){huntForm(h.sp,h);return}
 if(action==='phase'){phase(h);return}
 if(action==='found')catchForm({id:uid(),sp:h.sp,form:h.form,game:h.game,method:h.method,place:h.place,
  n:h.n,time:elapsed(h),date:new Date().toLocaleDateString('sv'),nature:h.nature,ivs:h.ivs,
  huntSummary:buildHuntSummary(h)},h.id)
}
function buildHuntSummary(h){
 const phases=Array.isArray(h.phaseLog)?h.phaseLog:[]
 return {
  number:h.phases+1,encounters:h.n,total:h.total+h.n,odds:h.odds,
  previousCount:Math.max(0,h.phases-phases.length),
  previousTotal:Math.max(0,h.total-phases.reduce((sum,p)=>sum+num(p.n),0)),
  phases:[...phases,{number:h.phases+1,sp:h.sp,n:h.n,result:'Cible capturée'}]
 }
}
function huntSummaryDetails(summary,expanded=false){
 if(!summary||!Array.isArray(summary.phases))return ''
 return `<details class="hunt-summary" ${expanded?'open':''}><summary>Récapitulatif de shasse · ${encounterCount(summary.total)} rencontres</summary>
 ${summary.previousCount?`<p>${encounterCount(summary.previousCount)} ancienne(s) phase(s) · ${encounterCount(summary.previousTotal)} rencontres (détail indisponible)</p>`:''}
 <ol>${summary.phases.filter(p=>p&&typeof p==='object').map(p=>`<li>Phase ${encounterCount(p.number)} · ${p.sp&&BY.has(p.sp)?esc(hidden(p.sp,got())?'#'+p.sp:name(p.sp))+' · ':''}${esc(p.result)} · ${encounterCount(p.n)} rencontres</li>`).join('')}</ol></details>`
}
function openHuntWindow(h){
 const existing=huntWindows.get(h.id)
 if(existing&&!existing.closed){existing.focus();return}
 const popup=window.open('','monshinydex-counter-'+h.id,'popup,width=430,height=540')
 if(!popup)return alert('Autorise les fenêtres contextuelles pour détacher le compteur.')
 const doc=popup.document
 doc.title='Compteur · MonShinyDex'
 doc.documentElement.lang='fr'
 const meta=doc.createElement('meta')
 meta.name='viewport';meta.content='width=device-width,initial-scale=1'
 doc.head.replaceChildren(meta,...[...document.querySelectorAll('head style,head link[rel=stylesheet]')].map(node=>doc.importNode(node,true)))
 for(const link of doc.querySelectorAll('link'))link.href=new URL(link.getAttribute('href'),location.href).href
 doc.body.className='hunt-popup'
 doc.body.onclick=e=>{
  const button=e.target.closest('button[data-a]')
  if(!button)return
  if(dlg.open){window.focus();return}
  const action=button.dataset.a
  if(['editHunt','phase','found'].includes(action))window.focus()
  runHuntAction(action,hunt(h.id))
 }
 doc.onkeydown=e=>{
  if(dlg.open)return
  const current=hunt(h.id)
  const direction=huntKeyDirection(e,current)
  if(direction){e.preventDefault();bump(current,direction)}
 }
 huntWindows.set(h.id,popup)
 syncHuntWindows()
}
function syncHuntWindows(){
 for(const [id,popup] of huntWindows){
  if(popup.closed){huntWindows.delete(id);continue}
  try{
   const current=hunt(id)
   const doc=popup.document
   const focused=doc.activeElement?.dataset.a
   doc.body.innerHTML=current?huntCard(current,true)+'<p class="mut compact-hint">Paramètres, phase et capture s’ouvrent dans MonShinyDex.</p>':'<p>Cette shasse est terminée ou a été retirée.</p>'
   if(focused)doc.querySelector(`[data-a="${focused}"]`)?.focus({preventScroll:true})
  }catch{huntWindows.delete(id)}
 }
}
function tickHuntClocks(){
 for(const h of S.hunts){
  if(!h.run)continue
  const selector=`[data-hunt-clock="${CSS.escape(h.id)}"]`
  const time=dur(elapsed(h))
  const clock=document.querySelector(selector)
  if(clock)clock.textContent=time
  const popup=huntWindows.get(h.id)
  try{
   const compact=popup&&!popup.closed&&popup.document.querySelector(selector)
   if(compact)compact.textContent=time
  }catch{huntWindows.delete(h.id)}
 }
}

window.addEventListener('pagehide',()=>{
 for(const popup of huntWindows.values())if(!popup.closed)popup.close()
 huntWindows.clear()
})

function huntKeyLabel(key){
 return key===' '?'Espace':({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'}[key]||key)
}
function huntKey(event){
 return event.key.length===1?event.key.toLocaleLowerCase('fr'):event.key
}
function huntKeyDirection(event,h){
 if(!h||event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return 0
 if(event.target.closest?.('input,select,textarea,[contenteditable="true"]'))return 0
 const key=huntKey(event)
 if((key===' '||key==='Enter')&&event.target.closest?.('button,summary,a'))return 0
 if(h.keys?.inc?key===h.keys.inc:key===' '||key==='+')return 1
 return (h.keys?.dec?key===h.keys.dec:key==='-')?-1:0
}
function bindHuntKeys(form,keys){
 const selected={...keys}
 let listening=''
 const status=form.querySelector('#keyStatus')
 const buttons=form.querySelectorAll('[data-bind]')
 function draw(){
  for(const button of buttons){
   const action=button.dataset.bind
   const fallback=action==='inc'?'Espace ou +':'−'
   button.textContent=(action==='inc'?'Ajouter · ':'Retirer · ')+(listening===action?'Appuie sur une touche':huntKeyLabel(selected[action])||fallback)
   button.setAttribute('aria-pressed',String(listening===action))
  }
 }
 for(const button of buttons)button.onclick=()=>{
  listening=listening===button.dataset.bind?'':button.dataset.bind
  status.textContent=''
  draw()
 }
 form.querySelector('#resetHuntKeys').onclick=()=>{
  delete selected.inc;delete selected.dec;listening='';status.textContent='Touches par défaut rétablies.';draw()
 }
 form.addEventListener('focusout',e=>{
  if(listening&&e.target.dataset.bind===listening){listening='';draw()}
 })
 form.addEventListener('keydown',e=>{
  if(!listening||e.key==='Tab')return
  e.preventDefault()
  const key=huntKey(e)
  if(key==='Escape'){listening='';draw();return}
  if(e.ctrlKey||e.altKey||e.metaKey||!(/^[^\s]$/u.test(key)||key===' '||/^(Arrow(Up|Down|Left|Right)|F([1-9]|1[0-2])|Home|End|PageUp|PageDown|Insert|Delete|Backspace|Enter)$/.test(key))){
   status.textContent='Cette touche ne peut pas être utilisée seule comme raccourci.'
   return
  }
  const other=listening==='inc'?'dec':'inc'
  const otherKeys=selected[other]?[selected[other]]:other==='inc'?[' ','+']:['-']
  if(otherKeys.includes(key)){status.textContent='Cette touche est déjà utilisée pour l’autre action.';return}
  selected[listening]=key
  listening='';status.textContent='Touche choisie.';draw()
 })
 draw()
 return selected
}

let huntJournalOpen=false
function renderHuntJournal(){
 const results=['Cible capturée','Shiny hors cible capturé','Parasite capturé','Shiny raté','Parasite raté']
 const rows=S.journal.filter(entry=>results.includes(entry.result)).slice(0,5)
 // Les anciens récapitulatifs n'ont pas d'horodatage par phase.
 const earlier=[...S.hunts.map(h=>({game:h.game,phases:h.phaseLog})),
  ...S.catches.map(c=>({game:c.game,phases:c.huntSummary?.phases}))]
 if(rows.length<5){
  const legacy=earlier.flatMap(item=>Array.isArray(item.phases)?item.phases.filter(entry=>
   entry&&!entry.journaled&&entry.result!=='Cible capturée'&&results.includes(entry.result)
  ).map(entry=>({...entry,game:item.game})).reverse():[])
  rows.push(...legacy.slice(0,5-rows.length))
 }
 const owned=got()
 return `<details class="hunt-journal" ${huntJournalOpen?'open':''}><summary>Journal</summary>
 <div class="hunt-journal-list">${rows.map(entry=>{
  const missed=entry.result.endsWith('raté')
  const known=BY.has(entry.sp)&&!hidden(entry.sp,owned)
  const label=known?name(entry.sp):'?'
  const capture=entry.captureId?S.catches.find(c=>c.id===entry.captureId):null
  const nickname=known?(capture?capture.nick:entry.nick)||label:label
  return `<div class="hunt-journal-row" aria-label="${missed?'Shiny raté':'Shiny capturé'}">${known?img(entry.sp,capture?.sp===entry.sp?capture.form:'',capture?.sex):'<span class="hunt-journal-placeholder">?</span>'}
   <div>${missed?'':`<strong>${esc(nickname)}</strong><small>${esc(entry.game)}</small>`}
   <span>${encounterCount(entry.n)} rencontres</span></div></div>`
 }).join('')||'<p class="mut">Aucune phase enregistrée.</p>'}</div></details>`
}
