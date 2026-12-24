/* Capture and hunt suggestions. Values stay plain text in the existing save format. */
const referenceFold=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/[’‘]/g,"'").replace(/nº/g,'n°').trim()
function referenceGames(game){
 return GAME_LEGACY_MEMBERS.get(game)||[game]
}
function referencePlaces(game,query='',history=[]){
 const games=referenceGames(game),entries=new Map(),aliasByGame=new Map()
 const add=value=>{
  const key=referenceFold(value)
  if(!entries.has(key))entries.set(key,{value,terms:new Set([key])})
  return entries.get(key)
 }
 for(const g of games){
  const aliases=new Map()
  aliasByGame.set(g,aliases)
  for(const name of captureReferenceData.places[g]||[])add(name)
  for(const [alias,name] of Object.entries(captureReferenceData.placeAliases?.[g]||{})){
   const key=referenceFold(alias)
   aliases.set(key,name);add(name).terms.add(key)
  }
 }
 // Personal history stays scoped to the selected game; only suggestions are canonicalized.
 // For an old grouped record, normalize only if every matching alias agrees.
 for(const x of history){
  if(!(games.includes(x.game)||x.game===game)||typeof x.place!=='string'||!x.place.trim())continue
  const key=referenceFold(x.place),maps=aliasByGame.has(x.game)?[aliasByGame.get(x.game)]:[...aliasByGame.values()]
  const matches=new Set(maps.map(m=>m.get(key)||x.place))
  add(matches.size===1?[...matches][0]:x.place).terms.add(key)
 }
 const q=referenceFold(query)
 const rank=entry=>Math.min(...[...entry.terms].map(t=>t===q?0:t.startsWith(q)?1:t.includes(q)?2:3))
 return [...entries.values()].map(entry=>({value:entry.value,rank:rank(entry)})).filter(x=>x.rank<3).sort((a,b)=>
  a.rank-b.rank||a.value.localeCompare(b.value,'fr',{numeric:true,sensitivity:'base'})
 ).map(x=>x.value)
}
function referenceAbilities(sp,form,game,sex){
 const variant=knownForm(sp,form)
 const key=normalizeForm(form)
 // A manual form unknown to the catalogue must not be silently mapped to standard.
 if(key&&!variant&&!['standard','normale','origine','male','femelle','kanto'].includes(key))return []
 let id=variant?.[1]??sp
 if((sex==='F'||key==='femelle')&&/^\d+$/.test(String(femaleSprites[sp]||'')))id=+femaleSprites[sp]
 // Named cosmetic sprite variants share the species' talent data unless PokeAPI has a distinct pokemon id.
 if(typeof id!=='number')id=sp
 const result=new Map()
 const orders={rs:7,e:8,fr:11,lg:11,dp:12,pt:13,hgss:14,bw:15,b2w2:16,xy:17,ao:18,sm:19,uu:20,swsh:24,bdsp:25,sv:29}
 for(const g of referenceGames(game)){
  const [gen,table]=captureReferenceData.games[g]||[]
  if(!table||gen<3)continue
  let values
  if(id===sp)values=captureReferenceData.tables[table]?.[sp]
  else {
   if(captureReferenceData.introOrder[id]>orders[table])continue
   if(table==='bdsp'&&!captureReferenceData.tables[table]?.[sp]?.length)continue
   // Remakes only use their own generation-IV form roster.
   if(table==='bdsp'&&captureReferenceData.introOrder[id]>14)continue
   values=captureReferenceData.history[id]?.[gen-3]
  }
  for(const a of values||[]){
   const n=captureReferenceData.names[Math.abs(a)]
   if(n&&(!result.has(n)||a>0))result.set(n,{name:n,hidden:a<0})
  }
 }
 return [...result.values()]
}
let referenceFieldSerial=0
function referencePlaceField(place,name='place'){
 const id='place-suggestions-'+(++referenceFieldSerial)
 return '<div class="reference-field"><label>Route ou lieu (facultatif)<input name="'+esc(name)+'" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+id+'" placeholder="Route 210, Forêt Vestigion…" value="'+esc(place)+'"></label><div class="reference-options" id="'+id+'" role="listbox" hidden></div></div>'
}
function referenceAbilityField(value,name='ability'){
 return '<div class="reference-field"><label>Talent<select data-ability-picker aria-label="Talent"></select></label><input type="hidden" name="'+esc(name)+'" value="'+esc(value)+'"><label data-ability-custom-label hidden>Autre talent<input data-ability-custom autocomplete="off" placeholder="Nom du talent"></label><small class="mut" data-ability-hint></small></div>'
}
function bindCaptureReference(container,{sp,game,form,sex,placeName='place',abilityName='ability'}={}){
 const root=container.closest('form')||container
 const field=name=>container.querySelector('[name="'+name+'"]')
 const get=(name,fallback)=>field(name)?.value??fallback??''
 const gameValue=()=>get('game',game)
 const place=field(placeName)
 if(place){
  const list=place.closest('.reference-field').querySelector('.reference-options')
  let options=[],active=-1
  function close(){list.hidden=true;place.setAttribute('aria-expanded','false');place.removeAttribute('aria-activedescendant');active=-1}
  function choose(i){if(options[i]!==undefined){place.value=options[i];place.dispatchEvent(new Event('change',{bubbles:true}));close()}}
  function highlight(i){
   if(!options.length)return
   active=(i+options.length)%options.length
   Array.from(list.children).forEach((el,j)=>el.setAttribute('aria-selected',String(j===active)))
   const node=list.children[active];place.setAttribute('aria-activedescendant',node.id);node.scrollIntoView({block:'nearest'})
  }
  function show(){
   options=referencePlaces(gameValue(),place.value,[...S.hunts,...S.catches]).slice(0,40);active=-1
   list.replaceChildren();place.removeAttribute('aria-activedescendant')
   if(!options.length){close();return}
   options.forEach((value,i)=>{
    const node=document.createElement('div')
    node.id=list.id+'-'+i;node.setAttribute('role','option');node.setAttribute('aria-selected','false')
    node.textContent=value
    node.addEventListener('pointerdown',e=>e.preventDefault())
    node.addEventListener('click',()=>choose(i));list.append(node)
   })
   list.hidden=false;place.setAttribute('aria-expanded','true')
  }
  place.addEventListener('input',show)
  place.addEventListener('focus',show)
  place.addEventListener('blur',close)
  place.addEventListener('keydown',e=>{
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    if(list.hidden)show()
    if(!options.length)return
    e.preventDefault();highlight(active===-1?(e.key==='ArrowDown'?0:options.length-1):active+(e.key==='ArrowDown'?1:-1))
   }else if(e.key==='Enter'&&!list.hidden&&active>=0){e.preventDefault();choose(active)}
   else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close()}
  })
  field('game')?.addEventListener('change',close)
 }
 const hidden=field(abilityName)
 if(!hidden)return
 const wrap=hidden.closest('.reference-field'),picker=wrap.querySelector('[data-ability-picker]'),custom=wrap.querySelector('[data-ability-custom]'),label=wrap.querySelector('[data-ability-custom-label]'),hint=wrap.querySelector('[data-ability-hint]')
 const manual='__manual__'
 function update(){
  const value=hidden.value,g=gameValue(),choices=referenceAbilities(sp,get('form',form),g,get('sex',sex))
  picker.replaceChildren(new Option('—', ''))
  for(const a of choices)picker.add(new Option(a.name+(a.hidden?' · Talent caché':''),a.name))
  picker.add(new Option('Autre talent…',manual))
  const unmatched=value&&!choices.some(a=>a.name===value)
  picker.value=unmatched?manual:value
  label.hidden=!unmatched
  custom.value=unmatched?value:''
  hint.textContent=!g?'Choisis un jeu pour voir les talents.':choices.length?'':referenceGames(g).every(x=>!captureReferenceData.games[x]?.[1])?'Aucun talent proposé pour ce jeu.':'Pas de talent vérifié pour cette combinaison.'
 }
 picker.addEventListener('change',()=>{
  if(picker.value===manual){label.hidden=false;custom.value=hidden.value;custom.focus()}
  else{label.hidden=true;hidden.value=picker.value;custom.value=''}
 })
 custom.addEventListener('input',()=>{hidden.value=custom.value})
 for(const name of ['game','form','sex']){
  const input=field(name)
  input?.addEventListener('change',update)
 }
 update()
}
