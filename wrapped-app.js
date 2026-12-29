const WrappedApp=(()=>{
 const {el,button,save,blob}=ChromaWrappedView
 const text=v=>typeof v==='string'?v:''
 const n=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):0
 const palette=()=>{const bg=visual.background||'#101923',ink=visualInk(bg,visual.accent);return {bg,accent:ink.accent,fg:ink.foreground}}
 function localReport(year){
  const rows=S.catches.filter(c=>BY.has(c.sp)).map(c=>({id:c.id,sp:c.sp,label:name(c.sp),gen:BY.get(c.sp)[2],date:annualDate(c),n:n(annualCount(c)),game:text(c.game),method:text(c.method),form:knownForm(c.sp,c.form)?.[0]||displayForms[c.sp]?.[0]?.[0]||'',unknown:!!(displayForms[c.sp]&&c.form&&!knownForm(c.sp,c.form)),sex:c.sex,pin:c.pin,order:c.favOrder,phase:n(c.huntSummary?.encounters),odds:n(c.huntSummary?.odds)}))
  return ChromaWrapped.build({year,rows,name:visual.author||'Mon année',linked:annualPhaseCaptures(),palette:palette()})
 }
 function modal(label){
  const d=el('dialog',null,'wrapped-modal');d.setAttribute('aria-label',label);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d
 }
 function share(data){
  const d=modal('Partager le Wrapped'),checks=[]
  d.append(el('h2','Partager le bilan'),el('p','Le lien est public : toute personne qui le possède peut voir les éléments sélectionnés, même sans compte. C’est une copie figée, impossible à révoquer après diffusion.'),el('p','Identité affichée : '+data.people.join(' & ')),el('p','La couverture est toujours incluse. Sélectionne les autres pages à partager.'))
  for(const s of data.slides.slice(1)){const l=el('label'),c=el('input');c.type='checkbox';c.checked=true;l.append(c,document.createTextNode(' '+s.title));d.append(l);checks.push([s.id,c])}
  let consent=null
  if(data.duo){const l=el('label');consent=el('input');consent.type='checkbox';l.append(consent,document.createTextNode(' Mon rival est d’accord pour rendre ces statistiques et son pseudo publics.'));d.append(l)}
  const out=el('textarea');out.readOnly=true;out.hidden=true;out.rows=3;out.setAttribute('aria-label','Lien public');const status=el('p');status.setAttribute('role','status')
  const generate=button('Créer le lien',()=>{try{if(consent&&!consent.checked)throw Error('Confirme d’abord l’accord du rival.');const chosen=ChromaWrapped.select(data,checks.filter(([,c])=>c.checked).map(([id])=>id));out.value=new URL('./wrapped.html',location.href).href+'#v='+ChromaWrapped.encode(chosen);out.hidden=false;copy.hidden=false;status.textContent='Lien prêt à partager.'}catch(e){status.textContent=e.message}})
  const copy=button('Copier le lien',async()=>{try{await navigator.clipboard.writeText(out.value);status.textContent='Lien copié.'}catch{out.focus();out.select();status.textContent='Copie le lien sélectionné.'}});copy.hidden=true
  d.onchange=()=>{out.hidden=copy.hidden=true;out.value='';status.textContent=''}
  d.append(generate,out,copy,status,button('Fermer',()=>d.close()))
 }
 function viewer(data,{archive=true,shareable=true}={}){
  const d=modal('Wrapped '+data.year)
  ChromaWrappedView.mount(d,data,{onClose:()=>d.close(),onShare:shareable?share:null,onArchive:archive?async(input,status)=>{try{await put({id:uid(),kind:input.duo?'duo':'wrapped',year:input.year,period:input.year,title:input.duo?'Wrapped à deux':'Wrapped individuel',created:Date.now(),data:ChromaWrapped.validate(input)});status.textContent='Bilan archivé sur cet appareil.';refreshArchives()}catch(e){status.textContent=e.message}}:null})
 }
 function choose(years,make,duo=false){
  const d=modal(duo?'Wrapped à deux':'Mon Wrapped'),select=el('select'),status=el('p');status.setAttribute('role','status')
  d.append(el('h2',duo?'Notre année shiny':'Mon année shiny'),el('p',duo?'Bilan des données publiées avec ce rival.':'Bilan interactif à partir de tes captures datées.'))
  for(const year of years){const o=el('option',year);o.value=year;select.append(o)}
  const label=el('label','Année');label.append(select);d.append(label)
  const open=button('Voir le bilan',async()=>{open.disabled=true;status.textContent='Préparation…';try{const data=await make(select.value);if(!d.open)return;d.close();viewer(data)}catch(e){status.textContent=e.message;open.disabled=false}})
  open.disabled=!years.length;if(!years.length)status.textContent='Aucune année disponible.'
  d.append(open,button('Fermer',()=>d.close()),status)
 }
 function entry(host,years=annualYears(),make=localReport,duo=false){
  if(!years.length)return
  const dec=new Date().getMonth()===11,box=el('section',null,'wrapped-entry'),info=el('div');info.append(el('strong',duo?'Wrapped à deux':'Mon Wrapped'))
  if(dec)info.append(el('p','Ton année shiny en quelques slides.','mut'))
  box.append(info,button(dec?'Créer le bilan':'Bilans précédents',()=>choose(years,make,duo)));host.prepend(box)
 }
 function db(){return new Promise((resolve,reject)=>{const req=indexedDB.open('chromalogue-event-archives',1);req.onupgradeneeded=()=>req.result.createObjectStore('events',{keyPath:'id'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Archives locales indisponibles.'));req.onblocked=()=>reject(Error('Ferme les autres onglets pour accéder aux archives.'))})}
 async function transaction(mode,work){const conn=await db();return new Promise((resolve,reject)=>{const tx=conn.transaction('events',mode);let req;try{req=work(tx.objectStore('events'))}catch(e){conn.close();reject(e);return}tx.oncomplete=()=>{conn.close();resolve(req.result)};tx.onabort=tx.onerror=()=>{conn.close();reject(Error('Impossible d’enregistrer l’archive. Vérifie l’espace disponible.'))}})}
 const all=()=>transaction('readonly',s=>s.getAll())
 const put=record=>transaction('readwrite',s=>s.put(record))
 const remove=id=>transaction('readwrite',s=>s.delete(id))
 function dynamic(){
  const cards=[]
  for(const year of annualYears()){cards.push({year,period:year,title:'Wrapped individuel',kind:'wrapped'},{year,period:year,title:'Mon année shiny',kind:'annual'})}
  const months=[...new Set(S.catches.map(c=>annualDate(c).slice(0,7)).filter(Boolean))]
  for(const kind of Object.keys(visualSeasons)){for(const period of new Set(months.map(m=>seasonPeriod(m,kind)).filter(Boolean)))cards.push({year:period.slice(0,4),period,title:visualSeasons[kind].label,kind:'seasonal',season:kind,label:seasonPeriodLabel(period,kind)})}
  return cards
 }
 let filters={year:'',kind:'',more:false,open:true},refreshToken=0
 function refreshArchives(){const host=document.querySelector('#eventArchives');if(host)archives(host)}
 async function archives(host){
  const token=++refreshToken;let records=[],error=''
  try{records=await all()}catch(e){error=e.message}
  if(token!==refreshToken||!host.isConnected)return
  const cards=[...records,...dynamic()].sort((a,b)=>b.period.localeCompare(a.period)||(b.created||0)-(a.created||0))
  const details=el('details');details.open=filters.open;details.ontoggle=()=>{if(details.isConnected)filters.open=details.open}
  details.append(el('summary','Archives événementielles'),el('p','Retrouve tes bilans, mois et saisons. Les cartes dynamiques suivent ta collection ; les copies archivées restent figées sur cet appareil.','mut'))
  if(error)details.append(el('p',error,'mut'))
  const row=el('div',null,'archive-filters')
  function filter(label,choices,key){
   const select=el('select');select.setAttribute('aria-label',label)
   for(const [value,title] of choices){const o=el('option',title);o.value=value;select.append(o)}
   select.value=filters[key];select.onchange=()=>{filters[key]=select.value;filters.more=false;archives(host)};row.append(select)
  }
  filter('Année',[['','Toutes les années'],...[...new Set(cards.map(c=>c.year))].sort().reverse().map(y=>[y,y])],'year')
  filter('Type de période',[['','Toutes les périodes'],['wrapped','Wrapped individuel'],['duo','Wrapped à deux'],['annual','Année'],['month','Mois'],['season','Saisons'],['frozen','Copies archivées']],'kind')
  details.append(row)
  const selected=cards.filter(c=>(!filters.year||c.year===filters.year)&&(!filters.kind||filters.kind===c.kind||filters.kind==='frozen'&&c.created||c.kind==='seasonal'&&(filters.kind==='month'?c.season==='month':filters.kind==='season'&&c.season!=='month')))
  const grid=el('div',null,'archive-grid')
  for(const card of selected.slice(0,filters.more?selected.length:4)){
   const item=el('article',null,'archive-card');item.append(el('small',card.label||card.period),el('b',card.title),el('small',card.created?'Copie archivée':'Dynamique'))
   item.append(button('Ouvrir',()=>{
    if(card.data){viewer(card.data,{archive:false});return}
    if(card.png){const d=modal(card.title),im=el('img');im.alt=card.title;im.style.width='100%';im.src=URL.createObjectURL(card.png);d.addEventListener('close',()=>URL.revokeObjectURL(im.src),{once:true});d.append(el('h2',card.title),im,button('PNG',()=>save(card.png,card.filename)),button('PSD',()=>save(card.psd,card.filename.replace(/\.png$/,'.psd'))),button('Fermer',()=>d.close()));return}
    if(card.kind==='wrapped'){viewer(localReport(card.year));return}
    visual.model=card.kind;if(card.kind==='annual')visual.year=card.year;else{visual.seasonKind=card.season;visual.seasonPeriod=card.period}saveVisualDraft();const r=host.closest('#visualStudio');renderVisual(r);r.querySelector('.visual-source')?.scrollIntoView({block:'start'})
   }))
   if(card.created)item.append(button('Supprimer',async()=>{if(confirm('Supprimer cette copie archivée ?'))try{await remove(card.id);archives(host)}catch(e){alert(e.message)}}))
   grid.append(item)
  }
  details.append(grid)
  if(!selected.length)details.append(el('p','Aucun visuel pour cette période.','mut'))
  if(selected.length>4)details.append(button(filters.more?'Voir moins':'Voir toutes ('+selected.length+')',()=>{filters.more=!filters.more;archives(host)}))
  host.replaceChildren(details)
 }
 async function archiveVisual(canvas,data,filename){
  const annual=visual.model==='annual',season=visual.seasonKind,period=annual?annualYear():selectedSeasonPeriod(),kind=annual?'annual':'seasonal'
  const title=visual.title||(annual?'Mon année shiny':visualSeasons[season].label)
  const copy=el('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0)
  const [png,psd]=await Promise.all([blob(copy),exportVisualPsd(canvas,data)])
  await put({id:uid(),kind,season,period,year:period.slice(0,4),label:annual?period:seasonPeriodLabel(period,season),title,created:Date.now(),png,psd,filename})
  refreshArchives()
 }
 return {entry,choose,viewer,archives,archiveVisual,localReport,palette}
})()
