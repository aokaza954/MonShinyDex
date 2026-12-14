const huntWindows=new Map()
const encounterCount=n=>statNumber.format(num(n))
function huntCard(h,compact=false){
 const target=hidden(h.sp,got())?'#'+h.sp:name(h.sp)
 const attrs=action=>`data-a="${action}" data-v="${esc(h.id)}"`
 return `<article class="card hunt-widget${active===h.id?' hunt-selected':''}" data-h="${esc(h.id)}">
 <div class="hunt-header"><div class="hunt-target">${hidden(h.sp,got())?'':img(h.sp)}<div><h3>${esc(target)}</h3><span class="mut">${[h.game,h.method,h.place].filter(Boolean).map(esc).join(' · ')}</span></div></div>
 <div class="row"><button ${attrs('editHunt')} aria-label="Paramètres de la shasse" title="Paramètres">⚙</button>${compact?'':`<button ${attrs('popHunt')} aria-label="Ouvrir en fenêtre compacte" title="Fenêtre compacte">↗</button>`}</div></div>
 <div class="hunt-counter"><span class="mut">Phase ${h.phases+1}</span><strong>${encounterCount(h.n)}</strong></div>
 <div class="hunt-actions"><button class="pri hunt-increment" ${attrs('inc')}>+${h.step}</button><button ${attrs('dec')}>−${h.step}</button>
 <button ${attrs('found')}>Capturé !</button><button ${attrs('phase')}>Phase</button></div>
 <dl class="hunt-metrics"><div><dt>Taux de base</dt><dd>1/${h.odds}</dd></div><div><dt>Chance sur la phase</dt><dd>${h.n?luck(h.n,h.odds):'0 %'}</dd></div><div><dt>Cumul</dt><dd>${encounterCount(h.total+h.n)}</dd></div></dl>
 <div class="row hunt-tools"><button ${attrs('timer')}>${h.run?'Pause':'Chrono'}</button><span data-hunt-clock="${esc(h.id)}">${dur(elapsed(h))}</span></div>
 </article>`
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
 if(action==='found')catchForm({id:uid(),sp:h.sp,game:h.game,method:h.method,place:h.place,
  n:h.n,time:elapsed(h),date:new Date().toLocaleDateString('sv'),nature:h.nature,ivs:h.ivs,
  huntSummary:buildHuntSummary(h)},h.id)
}
function buildHuntSummary(h){
 const phases=Array.isArray(h.phaseLog)?h.phaseLog:[]
 return {
  number:h.phases+1,encounters:h.n,total:h.total+h.n,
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
  if(e.ctrlKey||e.metaKey||dlg.open||e.target.closest('button,input,select,textarea'))return
  const current=hunt(h.id)
  if(current&&[' ','+','-'].includes(e.key)){e.preventDefault();bump(current,e.key==='-'?-1:1)}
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
