const backupInterval=7*24*60*60*1000
const backupDates={last:0,later:0}
try{
 for(const key of Object.keys(backupDates))backupDates[key]=Number(localStorage.getItem(KEY+'.backup.'+key))||0
}catch{}
function setBackupDate(key){
 backupDates[key]=Date.now()
 try{localStorage.setItem(KEY+'.backup.'+key,String(backupDates[key]))}catch{}
 updateBackupReminder()
}
function updateBackupReminder(){
 const reminder=$('#backupReminder')
 if(!reminder)return
 const hasData=S.catches.length||S.hunts.length||S.albums.length||S.journal.length
 const due=Date.now()-Math.max(backupDates.last,backupDates.later)>=backupInterval
 reminder.hidden=!(hasData&&due&&!broken)
}
function exportDex(){
 if(broken)return alert('Les données locales sont illisibles. Utilise une sauvegarde précédente.')
 download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),
  'monshinydex-'+new Date().toLocaleDateString('sv')+'.json')
 setBackupDate('last')
}
document.addEventListener('visibilitychange',updateBackupReminder)
setInterval(updateBackupReminder,60000)

function statGroups(captures,value){
 const counts=new Map()
 for(const capture of captures){
  const key=value(capture)
  if(key)counts.set(key,(counts.get(key)||0)+1)
 }
 return [...counts]
}
const statNumber=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1})
function statBars(title,rows){
 const max=Math.max(1,...rows.map(([,n])=>n))
 return `<section class="rival-card stat-bars"><h3>${title}</h3>${rows.length?rows.map(([label,n])=>
  `<div><span>${esc(label)}</span><strong>${statNumber.format(n)}</strong><progress value="${n}" max="${max}" aria-label="${esc(label)}"></progress></div>`).join(''):'<p class="mut">Aucune donnée renseignée.</p>'}</section>`
}
function incompleteFamilies(){
 const owned=got(),families=new Map()
 for(const [id] of SPECIES){
  let root=id
  while(evolutionParents[root])root=evolutionParents[root]
  if(!families.has(root))families.set(root,[])
  families.get(root).push(id)
 }
 return [...families].filter(([,members])=>members.some(id=>owned.has(id))&&members.some(id=>!owned.has(id)))
}
function renderCollectionStats(){
 const captures=S.catches,owned=got()
 const completed=S.journal.filter(j=>j.result==='Cible capturée')
 const totals=completed.flatMap(j=>Number.isSafeInteger(j.total)&&j.total>0?[j.total]:[])
 const average=totals.length?statNumber.format(totals.reduce((a,b)=>a+b,0)/totals.length):'—'
 const generation=statGroups(captures,c=>BY.get(c.sp)[2]).sort(([a],[b])=>a-b).map(([g,n])=>['Génération '+g,n])
 const top=key=>statGroups(captures,c=>c[key]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')).slice(0,5)
 const encounters=captures.reduce((sum,c)=>sum+c.n,0)
 const hours=captures.reduce((sum,c)=>sum+c.time,0)
 const counted=captures.filter(c=>c.n>0).sort((a,b)=>a.n-b.n)
 const extreme=c=>c?esc(c.nick||label(c.sp))+' · '+statNumber.format(c.n):'—'
 const ranking=key=>statGroups(captures,c=>c[key]).sort((a,b)=>b[1]-a[1])
 const families=incompleteFamilies()
 const label=id=>hidden(id,owned)?'#'+id:name(id)
 return `<div class="stat-grid">
  <section class="rival-card"><h3>Collection</h3><p><strong>${captures.length}</strong> shiny · <strong>${owned.size}</strong> espèces possédées</p></section>
  <section class="rival-card"><h3>Shasses terminées</h3><p><strong>${average}</strong> rencontres en moyenne</p><p class="mut">${totals.length} avec un total connu sur ${completed.length} clôturées</p></section>
  ${statBars('Captures par génération',generation)}
  ${statBars('Natures les plus fréquentes',top('nature'))}
  ${statBars('Balls les plus utilisées',top('ball'))}
 </div>
 <section class="rival-card stat-families"><h3>Lignées incomplètes · Living Dex</h3>
 ${families.length?families.map(([root,members])=>`<div class="entry"><strong>${esc(label(root))} · ${members.filter(id=>owned.has(id)).length} / ${members.length}</strong>
 <div class="row">${members.filter(id=>!owned.has(id)).map(id=>`<button data-a="open" data-v="${id}">${esc(label(id))}</button>`).join('')}</div></div>`).join(''):'<p class="mut">Aucune lignée entamée à compléter.</p>'}</section>
 <details class="rival-card stat-families"><summary>Autres statistiques de capture</summary><p>${statNumber.format(encounters)} rencontres cumulées · ${dur(hours)}</p>
 <p>Moyenne par capture avec compteur : ${counted.length?statNumber.format(encounters/counted.length):'—'}</p>
 <p>Plus rapide : ${extreme(counted[0])} · Plus longue : ${extreme(counted.at(-1))}</p>
 <div class="stat-grid">${statBars('Captures par jeu',ranking('game'))}${statBars('Captures par méthode',ranking('method'))}</div></details>`
}
