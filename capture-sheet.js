/* Sprites des Balls : DewiLet/Sprites, version épinglée. */
const ballSpriteRoot='https://raw.githubusercontent.com/DewiLet/Sprites/c469eccc5fb2a9e918240ba5cac74872161b4e8f/Ball/'
const ballSprites={
 'poke ball':'Poke Ball','super ball':'Super Ball','hyper ball':'Hyper Ball','master ball':'Master Ball',
 'safari ball':'Safari Ball','luxe ball':'Luxe Ball','honor ball':'Honor Ball','chrono ball':'Chrono Ball',
 'sombre ball':'Sombre Ball','rapide ball':'Rapide Ball','filet ball':'Filet Ball','scuba ball':'Scuba Ball',
 'soin ball':'Soin Ball','bis ball':'Bis_Ball','faiblo ball':'Faiblo Ball',
 'appat ball':'Appat Ball','compet ball':'Compet Ball','copain ball':'Copain Ball','love ball':'Love Ball',
 'lune ball':'Lune Ball','masse ball':'Masse Ball','memoire ball':'Memoire Ball','niveau ball':'Niveau Ball',
 'parc ball':'Parc Ball','reve ball':'Reve Ball','speed ball':'Speed Ball','ultra ball':'Ultra Ball'
}
function captureBall(value){
 const key=String(value??'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 if(!Object.hasOwn(ballSprites,key))return ''
 const url=ballSpriteRoot+encodeURIComponent(ballSprites[key]+'.png')
 return `<img class="capture-ball" src="${url}" alt="" loading="lazy">`
}
function capturePairs(rows){
 return rows.length?`<dl class="capture-pairs">${rows.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`:''
}
function captureBars(values,labels,limit,title){
 const known=labels.flatMap((label,i)=>{
  const value=values?.[i]
  return Number.isInteger(value)&&value>=0&&value<=limit?[[label,value]]:[]
 })
 if(!known.length)return ''
 const sum=known.reduce((total,[,value])=>total+value,0)
 const score=limit===31?(known.length===labels.length?`Total · ${sum} / 186`:`Somme connue · ${sum} (${known.length} / 6 stats)`):''
 return `<section class="capture-stat-block"><h4>${title}</h4>${score?`<p class="mut">${score}</p>`:''}
 ${known.map(([label,value])=>`<div class="capture-stat${value===limit?' capture-perfect':''}"><span>${esc(label)}</span><strong>${value} / ${limit}</strong><progress value="${value}" max="${limit}" aria-label="${esc(label)}"></progress></div>`).join('')}</section>`
}
function captureCard(c,index,canEvolve,{readOnly=false,unknownForm=false}={}){
 const title=c.nick||name(c.sp)
 const imported=String(c.notes||'').trim()==='Importé depuis une sauvegarde'
 const source=c.huntSummary?`Shasse · Phase ${num(c.huntSummary.number)}`:imported||c.sig?'Import sauvegarde':''
 const date=/^\d{4}-\d{2}-\d{2}$/.test(c.date||'')?c.date.split('-').reverse().join('/'):c.date
 const overview=capturePairs([
  ['Jeu',c.game],['Poké Ball',c.ball],['Méthode',c.method],['Date',date],['Rencontres',c.n>0?(c.approx?'≈ ':'')+encounterCount(c.n):'']
 ].filter(([,value])=>value))
 const rows=[
  ['Espèce',c.nick?name(c.sp):''],['Forme',unknownForm?'Non précisée':c.form],['Sexe',c.sex==='M'?'Mâle':c.sex==='F'?'Femelle':c.sex],
  ['Nature',c.nature],['Talent',c.ability],['Partie',c.party],['Lieu',c.place],
  ['Durée',c.time>0?dur(c.time):''],['PID',capturePID(c)]
 ].filter(([,value])=>value)
 const stats=captureBars(c.ivs,ivStats,31,'IV')+captureBars(c.dvs,['PV','Attaque','Défense','Vitesse','Spécial'],15,'DV')
 const notes=c.notes&&!imported?`<p class="capture-notes">${esc(c.notes)}</p>`:''
 const details=capturePairs(rows)+stats+decorationBadges(c)+notes
 return `<article class="capture-sheet">
 <div class="capture-title"><h3>${esc(title)} <small>· Exemplaire ${index+1}</small></h3>${source?`<span class="capture-source">${source}</span>`:''}</div>
 <div class="capture-overview"><div class="capture-portrait">${unknownForm?'<span class="ph" role="img" aria-label="Forme non précisée">◇</span>':img(c.sp,c.form,c.sex)}${captureBall(c.ball)}</div>${overview}</div>
 ${details?`<details class="capture-details"><summary>Détails de la capture</summary><div>${details}</div></details>`:''}
 ${huntSummaryDetails(c.huntSummary)}
 ${readOnly?'':`<div class="row capture-actions">${huntRecapButton(c)}${visualButton('capture',c.id)}<button data-a="edit" data-v="${esc(c.id)}">Modifier</button>
 ${canEvolve?`<button data-a="evolve" data-v="${esc(c.id)}">Faire évoluer</button>`:''}
 <button class="danger" data-a="delc" data-v="${esc(c.id)}">Supprimer</button></div>`}</article>`
}
