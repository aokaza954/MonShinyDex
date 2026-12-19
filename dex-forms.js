// Source : PokéAPI, pokemon_types.csv et type_names.csv (fr), révision b5b860c21d16c158c53cf5a26bc576fac17ea1e9.
// Uniquement les formes répertoriées dont les types diffèrent de l’espèce.
const dexFormTypes={"10091":["Ténèbres","Normal"],"10092":["Ténèbres","Normal"],"10100":["Électrik","Psy"],"10101":["Glace","Acier"],"10102":["Glace","Acier"],"10103":["Glace"],"10104":["Glace","Fée"],"10105":["Sol","Acier"],"10106":["Sol","Acier"],"10107":["Ténèbres"],"10161":["Acier"],"10108":["Ténèbres"],"10229":["Feu","Roche"],"10230":["Feu","Roche"],"10109":["Roche","Électrik"],"10110":["Roche","Électrik"],"10111":["Roche","Électrik"],"10162":["Psy"],"10163":["Psy","Fée"],"10164":["Psy"],"10165":["Poison","Psy"],"10166":["Combat"],"10112":["Poison","Ténèbres"],"10113":["Poison","Ténèbres"],"10231":["Électrik","Plante"],"10232":["Électrik","Plante"],"10114":["Plante","Dragon"],"10115":["Feu","Spectre"],"10167":["Poison","Fée"],"10168":["Glace","Psy"],"10250":["Combat"],"10251":["Combat","Feu"],"10252":["Combat","Eau"],"10169":["Psy","Vol"],"10170":["Combat","Vol"],"10171":["Ténèbres","Vol"],"10233":["Feu","Spectre"],"10253":["Poison","Sol"],"10172":["Poison","Psy"],"10234":["Ténèbres","Poison"],"10235":["Combat","Poison"],"10173":["Spectre"],"10174":["Ténèbres","Normal"],"10175":["Ténèbres","Normal"],"10004":["Insecte","Sol"],"10005":["Insecte","Acier"],"10008":["Électrik","Feu"],"10009":["Électrik","Eau"],"10010":["Électrik","Glace"],"10011":["Électrik","Vol"],"10012":["Électrik","Plante"],"10006":["Plante","Vol"],"10236":["Eau","Ténèbres"],"10237":["Plante","Combat"],"10176":["Glace"],"10177":["Glace"],"10179":["Sol","Spectre"],"10238":["Normal","Spectre"],"10239":["Normal","Spectre"],"10180":["Sol","Acier"],"10240":["Psy","Vol"],"10241":["Acier","Dragon"],"10242":["Acier","Dragon"],"10243":["Glace","Roche"],"10086":["Psy","Ténèbres"],"10244":["Plante","Combat"],"10123":["Électrik","Vol"],"10124":["Psy","Vol"],"10125":["Spectre","Vol"],"10155":["Psy","Acier"],"10156":["Psy","Spectre"],"10191":["Combat","Eau"],"10193":["Psy","Glace"],"10194":["Psy","Spectre"],"10273":["Plante","Eau"],"10274":["Plante","Feu"],"10275":["Plante","Roche"]}

// Préférence propre à cet appareil, jamais incluse dans S ni dans le snapshot Drive.
const dexFormViewKey='monshinydex.view.forms.v1'
let dexSplit=false, dexRegion='', currentFormRows=[], visibleFormRows=[]
try{dexSplit=localStorage.getItem(dexFormViewKey)==='split'}catch{}
function setDexSplit(split){
 dexSplit=split; dexRegion=''
 try{localStorage.setItem(dexFormViewKey,split?'split':'grouped')}catch{}
 render()
 document.querySelector('#dexFormView')?.focus()
}
const dexRegionNames=['Alola','Galar','Hisui','Paldea']
const dexOrigins=['','Kanto','Johto','Hoenn','Sinnoh','Unys','Kalos','Alola','Galar','Paldea']
function formArea(label){
 return dexRegionNames.includes(label)?label:label.startsWith('Forme de Paldea (')?'Paldea':''
}
function formTypesFor(sp,label,asset,types){
 // Arceus et Silvalli ont des formes typées dont le sprite partage le numéro d’espèce.
 if(sp===493) return [label]
 if(sp===773) return [label.replace(/^Type : /,'')]
 return dexFormTypes[asset]||types
}
function collectDexForms(species,catches,includeHistory){
 const bySpecies=new Map(),history=new Map()
 for(const c of catches){
  if(!bySpecies.has(c.sp))bySpecies.set(c.sp,[])
  bySpecies.get(c.sp).push(c)
  if(includeHistory)for(const id of new Set(c.pastSpecies||[]))if(id!==c.sp){
   if(!history.has(id))history.set(id,[])
   history.get(id).push(c)
  }
 }
 const all=[]
 for(const [sp,nm,gen,types] of species){
  const variants=displayForms[sp],entries=variants||[['',sp]]
  const regionalBase=entries.some(([label])=>formArea(label))
  const rows=new Map(),unknown=new Map()
  for(const [i,[form,asset]] of entries.entries()){
   const standardRegion=i===0&&regionalBase
   const title=standardRegion?dexOrigins[gen]:form
   const category=standardRegion||!variants?'base':formArea(form)||'other'
   const r={sp,nm,gen,form,title,category,types:formTypesFor(sp,form,asset,types),captures:[],past:[],catalog:true}
   rows.set(form,r);all.push(r)
  }
  function unlisted(raw){
   if(!unknown.has(raw)){
    const r={sp,nm,gen,form:raw,title:raw||'Forme non renseignée',category:'unknown',types:[],captures:[],past:[],catalog:false}
    unknown.set(raw,r);all.push(r)
   }
   return unknown.get(raw)
  }
  const base=rows.values().next().value
  for(const c of bySpecies.get(sp)||[]){
   const raw=String(c.form||'').trim(),key=normalizeForm(raw),known=knownForm(sp,raw)
   // Le suivi régional historique classe la forme vide sous Origine. Pour les
   // autres familles (Zarbi, motifs…), ne pas transformer une inconnue en forme A.
   const defaultForm=(!raw&&(!variants||regionalBase))||
    (regionalBase&&[normalizeForm(base.title),'standard','normale','origine'].includes(key))||
    (!variants&&['standard','normale'].includes(key))
   const row=known?rows.get(known[0]):defaultForm?base:unlisted(raw)
   row.captures.push(c)
   if(!row.sample||c.pin&&!row.sample.pin)row.sample=c
  }
  const past=history.get(sp)
  if(past?.length){
   // pastSpecies ne contient aucun identifiant de forme : aucune forme
   // régionale ou alternative ne doit être attribuée sur ce seul indice.
   for(const c of past){
    const snapshot=(Array.isArray(c.pastForms)?c.pastForms:[]).find(x=>x?.sp===sp)
    const known=knownForm(sp,snapshot?.form)
    const row=known?rows.get(known[0]):variants?unlisted(''):base
    row.past.push(c)
   }
  }
 }
 return all
}
const ownsForm=row=>Boolean(row.captures.length||row.past.length)
function formGrid(){
 const q=normalizeDexSearch(F.q.trim())
 visibleFormRows=currentFormRows.filter(r=>{
  const have=ownsForm(r),mask=S.spoil&&!have
  return (!F.st||(F.st==='got')===have)&&(!dexRegion||!mask&&r.category===dexRegion)&&
   (!F.type||!mask&&r.types.includes(F.type))&&(!q||String(r.sp)===q||!mask&&normalizeDexSearch(r.nm+' '+r.title).includes(q))
 })
 const extras=visibleFormRows.filter(r=>!r.catalog).length
 const n=visibleFormRows.length-extras
 $('#results').textContent=n+' forme'+(n>1?'s':'')+(extras?' · '+extras+' hors catalogue ou à préciser':'')
 paged($('#grid'),visibleFormRows,(r,i)=>{
  const have=ownsForm(r),mask=S.spoil&&!have,count=r.captures.length
  const portrait=mask||!r.catalog?'<span class="ph">'+(mask?'?':'◇')+'</span>':img(r.sp,r.form,r.sample?.sex)
  const badge=count?`<b class="spark" aria-label="${count} exemplaire${count>1?'s':''}">×${count}</b>`:r.past.length?'<b class="spark" aria-label="Déjà obtenu">✦</b>':''
  // La clé de ligne est indépendante du lot actuellement rendu par paged().
  return `<button class="tile ${have?'got':'miss'}" data-a="openForm" data-v="${r.sp}" data-row="${r.key}">${portrait}<small>#${String(r.sp).padStart(4,'0')}</small><strong>${mask?'???':esc(r.nm)}</strong>${!mask&&r.title?`<span class="dex-form-label">${esc(r.title)}</span>`:''}<span class="types">${mask?'':r.types.map(t=>`<i data-type="${esc(t)}">${esc(t)}</i>`).join('')}</span>${badge}</button>`
 },['forms',F.q,F.gen,F.type,F.st,dexRegion].join('|'),'<p class="mut">Rien à afficher.</p>')
}
function normalizeDexSearch(value){return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')}
