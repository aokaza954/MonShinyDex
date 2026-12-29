/* Chromalogue Wrapped v1: aggregate-only, bounded, portable snapshots. */
const ChromaWrapped=(()=>{
 const version=1,fmt=new Intl.NumberFormat('fr-FR'),months=['Jan','Fév','Mars','Avr','Mai','Juin','Juil','Août','Sept','Oct','Nov','Déc']
 const clean=(v,max=100)=>typeof v==='string'?v.trim().slice(0,max):''
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:0
 const yearOf=d=>{if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d))return '';const t=new Date(d+'T00:00:00Z');return Number.isFinite(+t)&&t.toISOString().slice(0,10)===d?d.slice(0,4):''}
 const years=(rows,now=new Date())=>[...new Set(rows.map(r=>yearOf(r.date)).filter(y=>y&&(+y<now.getFullYear()||+y===now.getFullYear()&&now.getMonth()===11)))].sort().reverse()
 const rank=(rows,key)=>{const m=new Map();for(const r of rows){const k=key(r);if(k)m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'fr'))}
 const bar=(label,value)=>({label:String(label),value:count(value)})
 const species=r=>({sp:r.sp,label:clean(r.label,60),form:clean(r.form,100),sex:clean(r.sex,1),unknown:r.unknown===true})
 const pick=r=>r?species(r):null
 function summarize(rows,year,{linked=new Set(),individual=false}={}){
  const dated=rows.filter(r=>yearOf(r.date)===year),known=dated.filter(r=>!linked.has(r.id)&&count(r.n)>0)
  const sorted=[...known].sort((a,b)=>a.n-b.n),unique=new Set(dated.map(r=>r.sp))
  const odds=individual?dated.flatMap(r=>{
   const n=count(r.phase),o=count(r.odds)
   if(!n||!o)return []
   return [{r,p:o===1?1:-Math.expm1(n*Math.log1p(-1/o))}]
  }).sort((a,b)=>a.p-b.p):[]
  const m=Array(12).fill(0);for(const r of dated)m[Number(r.date.slice(5,7))-1]++
  return {dated,unique,undated:rows.filter(r=>!yearOf(r.date)).length,total:dated.length,known:known.length,
   encounters:known.reduce((sum,r)=>Math.min(Number.MAX_SAFE_INTEGER,sum+r.n),0),short:sorted[0],long:sorted.at(-1),months:m,
   games:rank(dated,r=>r.game&&r.game!=='Autre'?r.game:''),gens:rank(dated,r=>r.gen?'G'+r.gen:''),methods:rank(dated,r=>r.method),
   lucky:odds[0],oddsCount:odds.length,favorites:dated.filter(r=>r.pin).sort((a,b)=>(a.order??999)-(b.order??999)).slice(0,6).map(species)}
 }
 const slide=(id,title,big='',note='',bars=[],sprites=[])=>({id,title,big:String(big),note,bars,sprites:sprites.filter(Boolean)})
 const f=n=>fmt.format(n)
 const top=(group)=>group.slice(0,5).map(([label,n])=>bar(label,n))
 const record=(id,title,r,scope)=>slide(id,title,r?f(r.n):'—',r?r.label+' · '+scope:'Aucun compteur renseigné.',[],r?[pick(r)]:[])
 const summary=(name,stats,opts={})=>{
  const scope=opts.duo?'rencontres publiées':'rencontres comptabilisées'
  return [
   slide('captures','Tes captures',f(stats.total),f(stats.unique.size)+' espèces distinctes.'),
   slide('encounters','Les rencontres',stats.known?f(stats.encounters):'—',stats.known+' compteur(s) renseigné(s) · '+(opts.duo?'totaux des fiches partagées, pas de cumul de phases garanti.':'cumul des shasses clôturées, sans compter deux fois les phases liées.')),
   slide('months','Au fil des mois','', 'Captures datées par mois.',months.map((label,i)=>bar(label,stats.months[i]))),
   slide('games','Tes jeux les plus prolifiques',stats.games[0]?.[0]||'—','Captures par jeu renseigné.',top(stats.games)),
   slide('generations','Tes générations favorites',stats.gens[0]?.[0]||'—','Captures par génération.',top(stats.gens)),
   record('short','La shasse la plus rapide',stats.short,scope),
   record('long','La shasse la plus longue',stats.long,scope),
   slide('methods','Ta méthode favorite',stats.methods[0]?.[0]||'—','Captures par méthode renseignée.',top(stats.methods)),
   slide('chance','Un moment de chance',stats.lucky?new Intl.NumberFormat('fr-FR',{style:'percent',maximumFractionDigits:2}).format(stats.lucky.p):'—',stats.lucky?stats.lucky.r.label+' · probabilité théorique d’au moins un shiny sur la phase finale au taux saisi ('+stats.oddsCount+' phase(s) évaluée(s)).':'Aucun taux et compteur de phase vérifiables.',[],stats.lucky?[pick(stats.lucky.r)]:[]),
   slide('favorites','Tes favoris de l’année',stats.favorites.length?stats.favorites.length+' / 6':'—','Favoris actuels capturés cette année.',[],stats.favorites),
   slide('profile','Ton profil de shasseur',stats.gens.length>1?'Explorateur':stats.gens.length?'Spécialiste':'À découvrir',stats.gens.length?stats.gens.length+' génération(s) représentée(s) dans tes captures datées.':'Pas encore de données datées.')
  ]
 }
 function build({year,rows,other=null,name='Mon année',rival='Mon rival',linked=new Set(),palette}){
  const a=summarize(rows,year,{linked,individual:!other}),duo=other!==null,b=duo?summarize(other,year):null
  const heading=duo?'Notre année shiny':'Mon année shiny'
  const cover=slide('cover',heading,year,duo?'Bilan des publications datées, pas des collections privées.':'Bilan des captures datées de cette année.')
  let slides
  if(!duo)slides=summary(name,a)
  else{
   const union=new Set([...a.unique,...b.unique]),common=[...a.unique].filter(x=>b.unique.has(x))
   const commonRows=common.slice(0,6).map(id=>{const rows=[...a.dated,...b.dated].filter(r=>r.sp===id),first=pick(rows[0]);return {...first,unknown:rows.some(r=>r.unknown||r.form!==first.form||r.sex!==first.sex)}})
   const sides=(label,x,y,note)=>slide(label,label,'',note,[bar(name,x),bar(rival,y)])
   const topBoth=(id,title,groups,note)=>slide(id,title,'',note,groups.flatMap(([n,v])=>v.slice(0,2).map(([l,c])=>bar(n+' · '+l,c))))
   slides=[
    {...sides('Captures',a.total,b.total,'Captures partagées et datées.'),id:'captures'},
    {...sides('Rencontres',a.encounters,b.encounters,'Somme des compteurs publiés : '+a.known+' / '+b.known+' renseignés. Pas de cumul de phases garanti.'),id:'encounters'},
    slide('months','Au fil des mois','','Captures partagées cumulées par mois.',months.map((l,i)=>bar(l,a.months[i]+b.months[i]))),
    topBoth('games','Vos jeux phares',[[name,a.games],[rival,b.games]],'Top des captures déclarées par jeu.'),
    topBoth('generations','Vos générations',[[name,a.gens],[rival,b.gens]],'Top des captures par génération.'),
    slide('short','Les shasses les plus rapides','',[a.short?name+' · '+a.short.label+' · '+f(a.short.n):name+' · non renseigné',b.short?rival+' · '+b.short.label+' · '+f(b.short.n):rival+' · non renseigné'].join(' / '),[],[pick(a.short),pick(b.short)]),
    slide('long','Les shasses les plus longues','',[a.long?name+' · '+a.long.label+' · '+f(a.long.n):name+' · non renseigné',b.long?rival+' · '+b.long.label+' · '+f(b.long.n):rival+' · non renseigné'].join(' / '),[],[pick(a.long),pick(b.long)]),
    topBoth('methods','Vos méthodes',[[name,a.methods],[rival,b.methods]],'Méthodes publiées.'),
    slide('common','Vos espèces en commun',f(common.length),'Espèces dont les deux comptes ont partagé au moins une capture datée cette année (formes regroupées).',[],commonRows),
    slide('union','Votre Living Dex annuel',f(union.size),'Espèces distinctes partagées pour cette année. Ce n’est ni le Living Dex complet ni un gain annuel garanti.',[bar(name+' seul',a.unique.size-common.length),bar(rival+' seul',b.unique.size-common.length),bar('En commun',common.length)]),
    slide('profile','Votre duo',union.size?'Deux collections, un Dex':'À découvrir',union.size?'Une aventure commune, à partir de vos publications datées.':'Aucune publication datée.')
   ]
  }
  
  return validate({v:version,year,duo,people:duo?[name,rival]:[name],palette,slides:[cover,...slides]})
 }
 const ids=new Set(['cover','captures','encounters','months','games','generations','short','long','methods','chance','favorites','profile','common','union'])
 const defaultPalette={bg:'#101923',accent:'#65dfce',fg:'#ffffff'}
 const hex=(v,fallback)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:fallback
 function validate(d){
  if(!d||d.v!==version||typeof d.year!=='string'||!/^\d{4}$/.test(d.year)||+d.year<1900||+d.year>2200||typeof d.duo!=='boolean'||!Array.isArray(d.people)||d.people.length!==(d.duo?2:1)||!Array.isArray(d.slides)||d.slides.length<1||d.slides.length>13)throw Error('Bilan invalide.')
  const seen=new Set(),p=d.palette||{}
  const slides=d.slides.map(s=>{
   if(!s||!ids.has(s.id)||seen.has(s.id)||!Array.isArray(s.bars)||s.bars.length>12||!Array.isArray(s.sprites)||s.sprites.length>6)throw Error('Slide invalide.')
   seen.add(s.id)
   const bars=s.bars.map(b=>{if(!b||!Number.isSafeInteger(b.value)||b.value<0)throw Error('Compteur invalide.');return {label:clean(b.label,100),value:b.value}})
   const sprites=s.sprites.map(r=>{if(!r||!Number.isInteger(r.sp)||r.sp<1||r.sp>1025)throw Error('Espèce invalide.');return species(r)})
   return {id:s.id,title:clean(s.title,100),big:clean(s.big,100),note:clean(s.note,350),bars,sprites}
  })
  if(slides[0].id!=='cover')throw Error('Bilan invalide.')
  return {v:version,year:d.year,duo:d.duo,people:d.people.map(n=>clean(n,40)||'Shasseur'),palette:{bg:hex(p.bg,defaultPalette.bg),accent:hex(p.accent,defaultPalette.accent),fg:hex(p.fg,defaultPalette.fg)},slides}
 }
 // No unselected slide or raw capture is serialized into the URL.
 function select(d,selected){return validate({...d,slides:d.slides.filter(s=>s.id==='cover'||selected.includes(s.id))})}
 function finalSlide(d){
  const chosen=d.slides.filter(s=>['captures','encounters','common','union','long','games'].includes(s.id))
  const lines=chosen.flatMap(s=>s.big&&s.big!=='—'?[{label:s.title,value:s.big}]:s.bars.slice(0,2).map(b=>({label:s.title+' · '+b.label,value:f(b.value)}))).slice(0,6)
  return {id:'final',title:'Voilà le bilan !',big:d.year,note:d.people.join(' & '),bars:[],sprites:[],lines}
 }
 function encode(d){
  const text=JSON.stringify(validate(d)),bytes=new TextEncoder().encode(text)
  const value=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
  if(value.length>16000)throw Error('Le bilan est trop long. Désélectionne quelques slides.')
  return value
 }
 function decode(value){
  if(typeof value!=='string'||! /^[A-Za-z0-9_-]{1,16000}$/.test(value))throw Error('Lien de bilan invalide.')
  return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))))
 }
 return {yearOf,years,summarize,build,validate,select,finalSlide,encode,decode,fmt}
})()
if(typeof module!=='undefined')module.exports=ChromaWrapped
