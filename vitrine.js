/* Vitrine : équipe favorite, cartes épurées et fiche de capture. */
const teamSize=6
let vitFiltersOpen=false

// Les favoris gardent leur ordre, même quand une capture est modifiée.
function favorites(){
 const list=S.catches.filter(c=>c.pin).sort((a,b)=>(a.favOrder??1e9)-(b.favOrder??1e9))
 list.forEach((c,i)=>c.favOrder=i+1)
 return list
}
function toggleFavorite(c){
 const list=favorites()
 if(c.pin){c.pin=false;delete c.favOrder}
 else if(list.length>=teamSize)return alert(`Ton équipe est complète (${teamSize} / ${teamSize}). Retire d’abord un favori.`)
 else{c.pin=true;c.favOrder=list.length+1}
 save()
 return true
}
function moveFavorite(id,step){
 const list=favorites(),from=list.findIndex(c=>c.id===id),to=from+step
 if(from<0||to<0||to>=Math.min(teamSize,list.length))return
 const order=list[from].favOrder
 list[from].favOrder=list[to].favOrder
 list[to].favOrder=order
 save()
}
const vitTitle=c=>`${esc(c.nick||name(c.sp))}${c.sex==='F'?' ♀':c.sex==='M'?' ♂':''}`
const vitCount=c=>c.n>0?(c.approx?'≈ ':'')+encounterCount(c.n)+' renc.':''

function teamBlock(){
 const list=favorites(),team=list.slice(0,teamSize),extra=list.length-team.length
 const slots=Array.from({length:teamSize},(_,i)=>{
  const c=team[i]
  if(!c)return '<li class="team-slot empty"><button data-vit="pick"><span aria-hidden="true">+</span>Ajouter un favori</button></li>'
  const label=esc(c.nick||name(c.sp))
  return `<li class="team-slot" data-fav="${esc(c.id)}">
  <button class="team-open" data-vit="open" data-id="${esc(c.id)}"><span class="pedestal">${img(c.sp,c.form,c.sex)}${captureBall(c.ball)}</span><strong>${vitTitle(c)}</strong><small>${[c.game&&esc(c.game),vitCount(c)].filter(Boolean).join(' · ')}</small></button>
  <div class="team-tools"><button data-vit="left" data-id="${esc(c.id)}" aria-label="Avancer ${label}" ${i?'':'disabled'}>‹</button><button class="starred" data-vit="star" data-id="${esc(c.id)}" aria-label="Retirer ${label} des favoris">★</button><button data-vit="right" data-id="${esc(c.id)}" aria-label="Reculer ${label}" ${i<team.length-1?'':'disabled'}>›</button></div></li>`
 }).join('')
 return `<section class="fav-team" aria-labelledby="favTitle">
 <div class="fav-head"><h3 id="favTitle">★ Mon équipe favorite <span>${team.length} / ${teamSize}</span></h3><button id="artTeam">Créer une planche</button><button data-vit="pick">Choisir mon équipe</button></div>
 ${extra>0?`<p class="mut">${extra} autre${extra>1?'s':''} capture${extra>1?'s':''} avec une étoile : choisis les ${teamSize} qui forment ton équipe.</p>`:''}
 <ol>${slots}</ol></section>`
}
function vitCard(c){
 const label=esc(c.nick||name(c.sp)),count=vitCount(c)
 return `<article class="vit-card${c.pin?' is-fav':''}" data-capture="${esc(c.id)}">
 <button class="vit-open" data-vit="open" data-id="${esc(c.id)}">${captureBall(c.ball)}${img(c.sp,c.form,c.sex)}<strong>${vitTitle(c)}</strong><span class="mut">${c.nick?esc(name(c.sp)):'&nbsp;'}</span><span class="chips">${c.game?`<i>${esc(c.game)}</i>`:''}${count?`<i>${count}</i>`:''}</span></button>
 <button class="vit-star${c.pin?' starred':''}" data-vit="star" data-id="${esc(c.id)}" aria-pressed="${Boolean(c.pin)}" aria-label="Favori : ${label}">${c.pin?'★':'☆'}</button></article>`
}
function vitFiltered(){
 const norm=t=>String(t??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,''),q=norm(F.q.trim())
 return S.catches.filter(c=>(!party||c.party===party)&&gameInScope(c.game,F.game)&&matchesGen(BY.get(c.sp)[2])&&(!q||norm(c.nick).includes(q)||norm(name(c.sp)).includes(q)))
  .sort((a,b)=>F.sort=='num'?a.sp-b.sp:F.sort=='enc'?b.n-a.n:String(b.date||'').localeCompare(String(a.date||'')))
}
function vitList(){
 const list=visible=vitFiltered()
 $('#vitResults').textContent=list.length+' capture'+(list.length>1?'s':'')
 paged($('#vitGrid'),list,vitCard,[F.q,party,F.game,F.gen,F.sort].join('|'),`<p class="mut">${S.catches.length?'Aucune capture ne correspond.':'Aucune capture ici. Clique un Pokémon dans le Pokédex pour en ajouter une.'}</p>`)
}
function renderVitrine(m,warn){
 const active=[party,F.game,F.gen.length].filter(Boolean).length
 m.innerHTML=warn+teamBlock()+`<div class="row vit-bar"><input type="search" id="vitSearch" aria-label="Rechercher un surnom ou un Pokémon" placeholder="Rechercher un surnom ou un Pokémon" value="${esc(F.q)}">
 <button id="vitFilterToggle" aria-expanded="${vitFiltersOpen}" aria-controls="vitFilters">Filtres${active?` (${active})`:''} ${vitFiltersOpen?'▴':'▾'}</button>
 <select data-f="sort" aria-label="Trier">${opts([['date','Date (récentes)'],['num','Numéro'],['enc','Rencontres']],F.sort)}</select>
 <button id="publicProfile">Profil public</button><button class="pri" data-tool="poster">Créer mon image</button></div>
 <div class="row vit-filters" id="vitFilters" ${vitFiltersOpen?'':'hidden'}><select id="party" aria-label="Partie">${opts(parties(),party,'Toutes les parties')}</select><select data-f="game" aria-label="Jeu">${gameOptions(F.game,'Tous les jeux',S.catches.map(c=>c.game))}</select>${generationFilter()}</div>
 <div id="vitResults" class="mut" role="status"></div><div id="vitGrid" class="vit-grid"></div>`
 $('#vitFilterToggle').onclick=()=>{vitFiltersOpen=!vitFiltersOpen;render();$('#vitFilterToggle').focus({preventScroll:true})}
 $('#vitSearch').oninput=e=>{F.q=e.target.value;vitList()}
 vitList()
}
function openCapture(id){
 const c=S.catches.find(x=>x.id===id)
 if(!c)return dlg.close()
 const index=S.catches.filter(x=>x.sp===c.sp).indexOf(c)
 panel(c.nick||name(c.sp),`<p class="mut capture-meta">#${String(c.sp).padStart(3,'0')} · ${esc(name(c.sp))}</p>${captureCard(c,index,evolutionChoices(c.sp).length>0)}`)
 dlg.open||dlg.showModal()
}
function pickTeam(){
 let chosen=favorites().slice(0,teamSize).map(c=>c.id)
 const before=chosen.slice()
 panel('Choisir mon équipe',`<div class="row"><input type="search" id="pickSearch" aria-label="Rechercher" placeholder="Surnom ou Pokémon"><button class="pri" id="pickSave">Enregistrer</button></div><p id="pickCount" class="mut" role="status"></p><div class="grid" id="pickGrid"></div>`)
 const norm=t=>String(t??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
 function draw(){
  const q=norm($('#pickSearch').value.trim())
  // Favoris en tête à l’ouverture, pour les retrouver sans chercher.
  const rows=S.catches.filter(c=>!q||norm(c.nick).includes(q)||norm(name(c.sp)).includes(q)).sort((a,b)=>Number(before.includes(b.id))-Number(before.includes(a.id))||Number(Boolean(b.pin))-Number(Boolean(a.pin)))
  $('#pickCount').textContent=`${chosen.length} / ${teamSize} choisis`
  $('#pickGrid').innerHTML=rows.length?rows.map(c=>`<button class="tile ${chosen.includes(c.id)?'on':''}" data-pick="${esc(c.id)}" aria-pressed="${chosen.includes(c.id)}">${img(c.sp,c.form,c.sex)}${esc(c.nick||name(c.sp))}<small>${esc(c.game)}</small></button>`).join(''):'<p class="mut">Aucune capture.</p>'
 }
 $('#pickSearch').oninput=draw
 $('#pickGrid').onclick=e=>{
  const button=e.target.closest('[data-pick]')
  if(!button)return
  const id=button.dataset.pick
  if(chosen.includes(id))chosen=chosen.filter(x=>x!==id)
  else if(chosen.length<teamSize)chosen.push(id)
  else return $('#pickCount').textContent=`Équipe complète : retire d’abord un favori.`
  draw()
  $(`#pickGrid [data-pick="${CSS.escape(id)}"]`)?.focus({preventScroll:true})
 }
 $('#pickSave').onclick=()=>{
  for(const c of S.catches){
   const slot=chosen.indexOf(c.id)
   if(slot>=0){c.pin=true;c.favOrder=slot+1}
   else if(before.includes(c.id)){c.pin=false;delete c.favOrder}
   else if(c.pin)c.favOrder=(c.favOrder??0)+teamSize
  }
  save();dlg.close();render()
 }
 draw()
 dlg.open||dlg.showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-vit]')
 if(!b)return
 const {vit,id}=b.dataset
 if(vit==='open')return openCapture(id)
 if(vit==='pick')return pickTeam()
 const c=S.catches.find(x=>x.id===id)
 if(!c)return
 // Garde le focus au même endroit après le nouvel affichage.
 const zone=b.closest('.fav-team')?'.fav-team':'#vitGrid'
 if(vit==='star'){if(!toggleFavorite(c))return}
 else moveFavorite(id,vit==='left'?-1:1)
 render()
 const next=$(`${zone} [data-vit="${vit}"][data-id="${CSS.escape(id)}"]`)
 next&&!next.disabled?next.focus({preventScroll:true}):$(`${zone} [data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true})
})
