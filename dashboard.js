// Les dates de capture sont des dates civiles. UTC évite les décalages de jour.
function drawDashboard(root){
 const days=new Map(),games=new Map(),years=new Set([new Date().getFullYear()])
 let undated=0
 for(const c of S.catches){
  const game=c.game||'Jeu non renseigné'
  games.set(game,(games.get(game)||0)+1)
  const d=c.date
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d){undated++;continue}
  days.set(d,(days.get(d)||0)+1);years.add(+d.slice(0,4))
 }
 const hunts=[...S.hunts.map(h=>[h.sp,h.n,h.odds,'En cours']),...S.catches.filter(c=>c.huntSummary).map(c=>[c.sp,c.huntSummary.encounters,c.huntSummary.odds,'Terminée'])]
  .filter(([,n,o])=>Number.isSafeInteger(n)&&n>=0&&Number.isSafeInteger(o)&&o>0)
 const sorted=[...years].sort((a,b)=>b-a)
 root.innerHTML=`<section class="rival-card"><div class="row"><h3>Rythme des captures</h3><select aria-label="Année" id="chartYear">${sorted.map(y=>'<option>'+y+'</option>').join('')}</select></div><div id="activity"></div></section>
 <div class="chartPair"><section class="rival-card"><h3>Par jeu · toutes les captures</h3><div id="gamePie"></div></section>
 <section class="rival-card"><h3>Chance cumulée par phase</h3><select aria-label="Shasse" id="chartHunt"></select><div id="chancePlot"></div></section></div>`
 const year=$('#chartYear')
 year.value=String(sorted.find(y=>[...days.keys()].some(k=>k.startsWith(y+'-')))||sorted[0])
 year.onchange=()=>{
  const y=+year.value,months=Array(12).fill(0),start=Date.UTC(y,0,1)
  let stream='',best=0,streak=0,activeDays=0,total=0
  for(let t=start;t<Date.UTC(y+1,0,1);t+=86400000){
   const date=new Date(t),key=date.toISOString().slice(0,10),n=days.get(key)||0
   months[date.getUTCMonth()]+=n;total+=n
   if(n)activeDays++
   streak=n?streak+1:0;best=Math.max(best,streak)
   const tip=key.split('-').reverse().join('/')+' · '+n+' shiny'
   stream+=`<i data-level="${Math.min(n,4)}" title="${tip}" ${n?'tabindex="0" role="img" aria-label="'+tip+'"':''}></i>`
  }
  const max=Math.max(...months,1)
  $('#activity').innerHTML=`<p><b>${total}</b> shiny · ${activeDays} jours de capture · Meilleure série de l’année : ${best} j</p>
  <div class="monthPlot">${months.map((n,i)=>`<div><b>${n||''}</b><i style="height:${100*n/max}px"></i><small>${'Jan Fév Mar Avr Mai Juin Juil Aoû Sep Oct Nov Déc'.split(' ')[i]}</small></div>`).join('')}</div>
  <div class="dayScroll"><div class="dayPlot">${'<span></span>'.repeat((new Date(start).getUTCDay()+6)%7)+stream}</div></div>
  <small class="mut" id="dayInfo">Lundi à dimanche ↓ · 1 à 4+ captures, du plus clair au plus intense</small>
  ${undated?'<p class="mut">'+undated+' sans date valide, hors calendrier.</p>':''}`
  const info=e=>{if(e.target.title)$('#dayInfo').textContent=e.target.title}
  $('.dayPlot').onpointerover=info;$('.dayPlot').onfocusin=info
 }
 year.onchange()
 const groups=[...games].sort((a,b)=>b[1]-a[1])
 let offset=0
 const stops=[],legend=[]
 groups.forEach(([g,n],i)=>{
  const color='hsl('+(178+i*137.5)%360+' 69% 59%)',pct=n/S.catches.length*100
  stops.push(color+' '+offset+'% '+(offset+pct)+'%');offset+=pct
  legend.push(`<div><i style="background:${color}"></i>${esc(g)} <b>${n} · ${statNumber.format(pct)} %</b></div>`)
 })
 $('#gamePie').innerHTML=groups.length?`<div class="ringPlot" style="background:conic-gradient(${stops.join(',')})"><b>${S.catches.length}</b></div><div class="gameLegend">${legend.join('')}</div>`:'Ajoute une capture pour voir sa répartition.'
 const select=$('#chartHunt'),owned=got()
 if(!hunts.length)hunts.push([null,4096,4096,'Exemple théorique'])
 hunts.forEach(([sp,n,o,state],i)=>select.add(new Option(state+' · '+(sp?(hidden(sp,owned)?'#'+sp:name(sp))+' · ':'')+n+' rencontres · 1/'+o,i)))
 select.onchange=()=>{
  const [,n,o]=hunts[+select.value],end=Math.max(o,n,1)
  const x=v=>34+290*v/end,y=v=>136-118*(v===0?0:-Math.expm1(v*Math.log1p(-1/o)))
  const pts=Array.from({length:101},(_,i)=>Math.round(end*i/100)).concat(n).sort((a,b)=>a-b).map(v=>x(v)+','+y(v)).join(' ')
  $('#chancePlot').innerHTML=`<svg viewBox="0 0 340 164" role="img" aria-label="Chance cumulée ${luck(n,o)} à ${n} rencontres" fill="currentColor" font-size="10">
  ${[0,50,100].map(v=>`<text x="0" y="${139-v*1.18}">${v}%</text><path d="M34 ${136-v*1.18}h290" stroke="var(--line)"/>`).join('')}
  <polyline points="${pts}" fill="none" stroke="var(--cyan)" stroke-width="3"/><circle cx="${x(n)}" cy="${y(n)}" r="5" fill="var(--gold)"/><text x="34" y="156">0</text><text x="324" y="156" text-anchor="end">${end} rencontres</text></svg>
  <b>${luck(n,o)} à ${n} rencontres</b><p class="mut">Chance d’avoir vu au moins un shiny sur cette phase. Le prochain essai reste à 1/${o}.</p>`
 }
 select.onchange()
}

const sitePalettes={...visualThemes,amoled:{label:'AMOLED',background:'#000000',accent:'#60ffe1'}}
function setSiteTheme(id){
 const root=document.documentElement
 const theme=sitePalettes[id]||sitePalettes.default,light=Boolean(theme.light)
 root.dataset.appearance=id
 const colors={bg:theme.background,card:light?'#ffffff':id==='amoled'?'#080808':'color-mix(in srgb,var(--bg),white 6%)',
  txt:light?'#122e32':'#f5f8ff',mut:light?'#435b62':'#c4cbd7',cyan:theme.accent,gold:light?'#835200':'#ffd27b',
  red:light?'#a02034':'#ff9191',line:'color-mix(in srgb,var(--bg),var(--txt) 22%)',ink:light?'white':'#08191e',...theme.site}
 for(const [key,value] of Object.entries(colors))root.style.setProperty('--'+key,value)
 root.style.colorScheme=light?'light':'dark'
 document.querySelector('meta[name=theme-color]').content=theme.background
}
try{const id=localStorage.getItem(KEY+'.appearance');if(Object.hasOwn(sitePalettes,id))setSiteTheme(id)}catch{}
function showPalette(){
 panel('Thème de l’application','<p>Sur cet appareil · Les couleurs des visuels restent indépendantes.</p><div class="palette">'+Object.entries(sitePalettes).map(([id,t])=>
  `<button data-palette="${id}" style="background:${t.background};color:${t.accent}">${t.label}</button>`).join('')+'</div><p id="themeStatusApp" role="status"></p>')
 function mark(id){dlg.querySelectorAll('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===id)))}
 mark(document.documentElement.dataset.appearance||'default')
 dlg.querySelector('.palette').onclick=e=>{
  const id=e.target.dataset.palette
  if(!id)return
  setSiteTheme(id);mark(id)
  try{localStorage.setItem(KEY+'.appearance',id);$('#themeStatusApp').textContent='Thème enregistré · '+sitePalettes[id].label}
  catch{$('#themeStatusApp').textContent='Thème temporaire, stockage indisponible.'}
 }
}
function presetPicker(page){
 const list=Object.entries(goalModels).filter(([,ids])=>ids.length)
 const exists=ids=>S.albums.some(a=>!a.game&&a.mode!=='living'&&goalTargets(a).every(t=>!t.form)&&a.ids.length===ids.length&&ids.every(id=>a.ids.includes(id)))
 page.querySelector('.goals').insertAdjacentHTML('beforebegin',`<details class="rival-card" id="presets"><summary>Explorer les objectifs prêts à ajouter</summary><p>Un clic ajoute uniquement le modèle choisi à tes objectifs.</p>
 ${['Starters','Légendaires','Évoli','Générations'].map((group,i)=>'<h3>'+group+'</h3><div class="row">'+list.map(([title,ids],j)=>{
 const type=title.startsWith('Starters')?0:title.includes('Évoli')?2:title.startsWith('Génération')?3:1
 return type!==i?'':`<button data-preset="${j}" ${exists(ids)?'disabled':''}>${exists(ids)?'✓':'＋'} ${esc(title)} · ${ids.length}</button>`
 }).join('')+'</div>').join('')}</details>`)
 $('#presets').onclick=e=>{
  const entry=list[e.target.dataset.preset]
  if(!Array.isArray(entry)||exists(entry[1])||broken||staleDex)return
  S.albums.push({title:entry[0],ids:[...entry[1]],team:false,game:''})
  save();render();$('#presets').open=true
 }
}
function publicProfile(){
 if(!S.catches.length)return panel('Profil public','Ajoute une capture avant de partager ta collection.')
 panel('Profil public · Lecture seule',`<p>Ce lien public inclut toutes tes espèces et leurs quantités, même celles exclues de Rivalités. Toute personne ayant le lien peut le transmettre. Aucune note, date ou information de dresseur n’est incluse.</p>
 <p>Le lien contient une copie fixe, non révocable. Génère un nouveau lien après tes prochaines captures.</p>
 <label>Pseudo facultatif<input id="publicNick" maxlength="24"></label>
 <label>Lien à partager<textarea readonly id="publicUrl" rows="3"></textarea></label>
 <div class="row"><button class="pri" id="copyPublic">Copier le lien</button><a id="openPublic" rel="noopener noreferrer" target="_blank">Voir le profil ↗</a></div><p role="status" id="copyStatus"></p>`)
 const counts=new Map()
 for(const c of S.catches)counts.set(c.sp,(counts.get(c.sp)||0)+1)
 // Entiers de longueur variable et regroupement des cases vides, sans identifiant de capture ni donnée privée.
 const bytes=[]
 function encode(value){
  while(value>=128){bytes.push(128+value%128);value=Math.floor(value/128)}
  bytes.push(value)
 }
 let emptyRun=0
 for(const [id] of SPECIES){
  if(!counts.has(id)){emptyRun++;continue}
  if(emptyRun){encode(0);encode(emptyRun);emptyRun=0}
  encode(counts.get(id))
 }
 if(emptyRun){encode(0);encode(emptyRun)}
 const code=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const update=()=>{
  const url=new URL('profil.html',location.href)
  url.hash=new URLSearchParams({v:code,p:$('#publicNick').value.trim()})
  $('#openPublic').href=$('#publicUrl').value=url.href
  $('#copyStatus').textContent=''
 }
 $('#publicNick').oninput=update;update()
 $('#copyPublic').onclick=async()=>{
  const field=$('#publicUrl'),status=$('#copyStatus')
  try{await navigator.clipboard.writeText(field.value);status.textContent='Lien copié'}
  catch{field.select();status.textContent='Copie le lien sélectionné.'}
 }
}
document.addEventListener('click',e=>{
 if(e.target.closest('#themePicker'))showPalette()
 if(e.target.closest('#publicProfile'))publicProfile()
})

// Les cartes sont générées localement. Seul le PNG choisi quitte le navigateur.
function shareArtwork(kind,data){
 const [title,theme]=({hunt:['Compteur de shasse','night'],duel:['Face à face','ocean'],team:['Équipe favorite','gold']})[kind]
 if(kind==='team'&&!data.length)return panel(title,'Choisis ton équipe dans la Vitrine pour créer cette planche.')
 panel(title,`<div class="row"><label>Palette <select id="artTheme">${opts(Object.entries(visualThemes).map(([id,t])=>[id,t.label]),theme)}</select></label>
 <button class="pri" id="artSave" disabled>Exporter en PNG</button></div><canvas id="artCanvas" width="1080" height="1080" style="display:block;width:min(100%,480px);margin:16px auto"></canvas><p class="mut" id="artInfo" role="status">Préparation du visuel…</p>`)
 const canvas=$('#artCanvas'),ctx=canvas.getContext('2d'),select=$('#artTheme'),btn=$('#artSave'),info=$('#artInfo')
 const list=kind==='team'?data:kind==='hunt'?[data]:[],owned=got()
 const masked=c=>hidden(c.sp,owned)
 const images=list.map(c=>masked(c)?null:loadVisualSprite(sprite(formSprite(c.sp,c.form,c.sex))).catch(()=>null))
 Promise.all([Promise.all(images),loadGameSigil(data.game)]).then(([sprites,sigil])=>{
  if(!canvas.isConnected)return
  function draw(){
   const t=visualThemes[select.value],{foreground:fg,accent}=visualInk(t.background,t.accent)
   const text=(s,x,y,px,color=fg,max=950)=>{
    ctx.font='bold '+px+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(s,x,y,max)
   }
   function block(x,y,w,h,color,alpha){
    ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(32,h/2,w/2));ctx.fill();ctx.restore()
   }
   function icon(i,x,y,size){
    ctx.imageSmoothingEnabled=false
    if(sprites[i])ctx.drawImage(sprites[i],x-size/2,y-size/2,size,size)
    else text('?',x,y+25,86,accent)
   }
   ctx.fillStyle=t.background;ctx.fillRect(0,0,1080,1080)
   text('✦  MonShinyDex',540,76,32,accent)
   text(title,540,168,64)
   if(kind==='hunt'){
    const h=data
    icon(0,540,324,310)
    text(masked(h)?'#'+h.sp:name(h.sp),540,510,60)
    if(sigil)drawGameSigil(ctx,sigil,866,222,144)
    text([!sigil&&h.game,h.method].filter(Boolean).join(' · '),540,568,32,accent)
    block(56,618,968,286,accent,.09)
    text(encounterCount(h.n),540,785,144,accent,880)
    text('rencontres  ·  phase '+(h.phases+1),540,857,38)
    text(luck(h.n,h.odds)+' sur cette phase  ·  1/'+h.odds,540,995,36)
   }else if(kind==='team'){
    for(let i=0;i<6;i++){
     const x=208+332*(i%3),y=404+378*Math.floor(i/3)
     block(x-150,y-164,300,340,accent,.09)
     if(!list[i]){text('✦',x,y+20,50,accent);continue}
     icon(i,x,y-35,260)
     text(name(list[i].sp),x,y+128,32,fg,266)
    }
    text(list.length+' / 6 favoris',540,1030,28,accent)
   }else{
    const {mine,theirs,both,total,left,right,scope}=data
    text(scope+' · espèces distinctes',540,258,34,accent)
    ;[[left,mine],[right,theirs]].forEach(([label,n],i)=>{
     const x=288+i*504
     block(x-226,330,452,395,accent,.1)
     text(label,x,426,44,fg,404);text(n,x,595,128,accent,400)
     text((n-both)+' exclusives',x,674,32)
     block(x-190,760,380,14,fg,.16)
     if(n)block(x-190,760,380*n/total,14,accent,1)
    })
    text(both+' en commun',540,920,66)
    text('Sur '+total+' espèces · Dex comparés',540,1000,30,accent)
   }
  }
  select.onchange=draw;draw();btn.disabled=false
  info.textContent=sprites.some((s,i)=>!s&&!masked(list[i]))?'Certaines images sont indisponibles.':kind==='duel'?'La carte inclut les deux pseudos et les totaux du Dex comparé.':'Image carrée · 1080 × 1080'
  btn.onclick=()=>canvas.toBlob(blob=>{if(blob)download(blob,'MonShinyDex-'+kind+'.png')})
 })
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-art-hunt]')
 if(button){
  const h=hunt(button.dataset.artHunt)
  if(h)shareArtwork('hunt',{...h})
 }
 if(e.target.closest('#artTeam'))openVisual('favorites')
})
