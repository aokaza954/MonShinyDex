function annualDate(capture){
 const date=capture.date
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return ''
 const stamp=new Date(date+'T00:00:00Z')
 return Number.isFinite(stamp.getTime())&&stamp.toISOString().slice(0,10)===date?date:''
}
function annualYears(now=new Date()){
 const current=String(now.getFullYear()),december=now.getMonth()===11
 const archive=S.catches.map(c=>annualDate(c).slice(0,4)).filter(year=>year&&year<current)
 return [...new Set([...(december?[current]:[]),...archive])].sort((a,b)=>b.localeCompare(a))
}
function annualYear(){
 const years=annualYears()
 return years.includes(visual.year)?visual.year:years[0]||''
}
function annualCaptures(year){
 return S.catches.filter(c=>annualDate(c).startsWith(year+'-'))
}
function favoriteControls(){
 const owned=S.catches.map(c=>[c.id,(c.pin?'★ ':'')+(c.nick?c.nick+' · '+name(c.sp):name(c.sp))]).sort((a,b)=>Number(b[1].startsWith('★'))-Number(a[1].startsWith('★')))
 return `<label>Mon favori (3ᵉ bloc)<select name="favorite">${opts(owned,visual.favorite,'Aucun')}</select></label>
 ${visual.favorite?`<label>Titre du bloc<input name="favoriteTitle" maxlength="30" value="${esc(visual.favoriteTitle)}" placeholder="Mon favori"></label>`:''}`
}
function annualSource(){
 const year=annualYear(),captures=annualCaptures(year)
 const choices=captures.map(c=>[c.id,c.nick?c.nick+' · '+name(c.sp):name(c.sp)])
 return `<label>Année<select name="year">${opts(annualYears(),year)}</select></label>
 <label>Shiny vedette<select name="yearHero">${opts(choices,visual.yearHero,'Dernière capture datée')}</select></label>
 ${favoriteControls()}
 <p class="mut">Le bilan de l’année en cours est disponible en décembre. Les années passées restent accessibles.</p>`
}
function annualDuration(seconds){
 const minutes=Math.floor(num(seconds)/60),h=Math.floor(minutes/60),m=minutes%60
 return h?h+' h'+(m?' '+String(m).padStart(2,'0'):''):m+' min'
}
function annualCount(c){
 return c.huntSummary?num(c.huntSummary.total):num(c.n)
}
function annualPhaseCaptures(){
 const linked=new Set(),legacy=[]
 const summaries=S.catches.filter(c=>c.huntSummary&&Array.isArray(c.huntSummary.phases))
 for(const capture of summaries){
  const summary=capture.huntSummary
  const target=summary.phases.find(p=>p?.result==='Cible capturée')?.sp||capture.sp
  if(!BY.has(target))continue
  for(const phase of summary.phases){
   if(!phase||!['Shiny hors cible capturé','Parasite capturé'].includes(phase.result))continue
   if(phase.captureId)linked.add(phase.captureId)
   else legacy.push({capture,phase,target})
  }
 }
 // Les anciens bilans n’avaient pas de lien direct vers la capture hors cible.
 // On rapproche uniquement les candidats identifiables sans ambiguïté.
 const claims=new Map()
 for(const {capture,phase,target} of legacy){
  if(!annualDate(capture))continue
  const note=`Phase ${phase.number} · shasse de ${name(target)}`
  const candidates=S.catches.filter(c=>!linked.has(c.id)&&!c.huntSummary&&c.sp===phase.sp&&c.n===phase.n&&
   c.game===capture.game&&c.notes===note&&annualDate(c)&&c.date<=capture.date)
  if(candidates.length===1){
   const id=candidates[0].id
   claims.set(id,(claims.get(id)||0)+1)
  }
 }
 for(const [id,count] of claims)if(count===1)linked.add(id)
 return linked
}
function annualStats(captures){
 const linked=annualPhaseCaptures()
 const counted=captures.filter(c=>!linked.has(c.id))
 const ranked=counted.filter(c=>annualCount(c)>0).sort((a,b)=>annualCount(a)-annualCount(b))
 const most=key=>{
  const counts=new Map()
  for(const c of captures){
   const value=typeof c[key]==='string'?c[key].trim():''
   if(value&&value!=='Autre')counts.set(value,(counts.get(value)||0)+1)
  }
  if(!counts.size)return ''
  const max=Math.max(...counts.values())
  return [...counts].filter(([,n])=>n===max).map(([label])=>label).join(' / ')
 }
 return {shortest:ranked[0],longest:ranked.at(-1),species:new Set(captures.map(c=>c.sp)).size,
  total:ranked.reduce((sum,c)=>sum+annualCount(c),0),time:counted.reduce((sum,c)=>sum+num(c.time),0),
  game:most('game'),method:most('method'),ball:most('ball')}
}
async function annualVisualData(image){
 const year=annualYear()
 return periodVisualData(image,{period:year,captures:annualCaptures(year),heroId:visual.yearHero,title:'Mon année shiny',season:''})
}
async function periodVisualData(image,{period,captures,heroId,title,season}){
 const fields={...visual.fields}
 const hero=captures.find(c=>c.id===heroId)||[...captures].sort((a,b)=>b.date.localeCompare(a.date))[0]
 const data=annualStats(captures)
 const ballUrl=fields.ball&&data.ball&&!data.ball.includes(' / ')?/src="([^"]+)"/.exec(captureBall(data.ball))?.[1]:null
 const favorite=S.catches.find(c=>c.id===visual.favorite)||null
 const versions=[{versionKey:'period',label:'Jeu le plus fréquent',sourceGame:data.game}]
 data.game=cardVersion('period',data.game)
 const favoriteGame=favorite&&cardVersion('favorite:'+favorite.id,favorite.game)
 if(favorite)versions.push({versionKey:'favorite:'+favorite.id,label:favorite.nick||name(favorite.sp),sourceGame:favorite.game})
 const favoriteImage=favorite?await Promise.resolve(image(favorite)).catch(()=>null):null
 const [heroImage,shortImage,longImage,ballImage,gameImage]=await Promise.all([
  image(hero),fields.count?image(data.shortest):null,fields.count?image(data.longest):null,
  ballUrl?loadVisualSprite(ballUrl).catch(()=>null):null,
  fields.game?loadGameSigil(data.game):null
 ])
 return {ready:!!hero,annual:true,period,season,versions,favorite:favorite&&{game:favoriteGame,capture:favorite,image:favoriteImage,sigil:fields.game?await loadGameSigil(favoriteGame):null},captures:captures.length,...data,heroImage,shortImage,longImage,ballImage,gameImage,fields,
  title:visual.title||title}
}
function drawSnowflake(ctx,x,y,radius,angle){
 ctx.save()
 ctx.translate(x,y)
 ctx.rotate(angle)
 ctx.lineWidth=Math.max(.65,radius*.085)
 ctx.lineCap='round'
 for(let branch=0;branch<6;branch++){
  ctx.beginPath()
  ctx.moveTo(0,0);ctx.lineTo(0,-radius)
  ctx.moveTo(-radius*.27,-radius*.68);ctx.lineTo(0,-radius*.45);ctx.lineTo(radius*.27,-radius*.68)
  ctx.stroke()
  ctx.rotate(Math.PI/3)
 }
 ctx.restore()
}
function drawBlossom(ctx,x,y,radius,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 for(let petal=0;petal<5;petal++){
  ctx.beginPath();ctx.ellipse(0,-radius*.55,radius*.36,radius*.55,0,0,Math.PI*2);ctx.fill()
  ctx.rotate(Math.PI*2/5)
 }
 ctx.restore()
}
function drawSun(ctx,x,y,radius){
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill()
 ctx.lineWidth=2;ctx.lineCap='round'
 for(let ray=0;ray<10;ray++){
  const angle=ray*Math.PI/5
  ctx.beginPath();ctx.moveTo(x+Math.cos(angle)*(radius+5),y+Math.sin(angle)*(radius+5))
  ctx.lineTo(x+Math.cos(angle)*(radius+11),y+Math.sin(angle)*(radius+11));ctx.stroke()
 }
}
function drawWave(ctx,x,y,width,amplitude){
 ctx.beginPath()
 for(let step=0;step<=width;step+=4){
  const wave=y+Math.sin(step/width*Math.PI*4)*amplitude
  step?ctx.lineTo(x+step,wave):ctx.moveTo(x,wave)
 }
 ctx.stroke()
}
function drawLeaf(ctx,x,y,radius,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.beginPath();ctx.moveTo(0,-radius)
 ctx.quadraticCurveTo(radius*1.2,-radius*.1,0,radius);ctx.quadraticCurveTo(-radius*1.2,-radius*.1,0,-radius);ctx.fill()
 ctx.lineWidth=1;ctx.lineCap='round'
 ctx.beginPath();ctx.moveTo(0,radius*1.35);ctx.lineTo(0,-radius*.7);ctx.stroke()
 ctx.restore()
}
// Décors posés dans la zone libre autour du Pokémon vedette, derrière le contenu.
function drawSeasonDecor(ctx,season,accent){
 if(!season)return
 ctx.save()
 ctx.strokeStyle=accent;ctx.fillStyle=accent
 if(season==='winter'){
  for(const [x,y,size,angle,opacity] of [
   [243,143,10,.1,.48],[274,170,5,.3,.57],[454,128,12,.2,.4],
   [447,238,8,.35,.53],[222,248,6,.1,.47],[425,106,5,.15,.55],[265,264,9,.2,.42]
  ]){ctx.globalAlpha=opacity;drawSnowflake(ctx,x,y,size,angle)}
 }else if(season==='spring'){
  for(const [x,y,size,angle,opacity] of [
   [243,143,10,.1,.4],[276,176,5,.6,.5],[452,126,12,.3,.35],
   [446,240,8,.9,.45],[222,250,6,.2,.42],[424,104,5,.4,.5],[266,266,9,.7,.38]
  ]){ctx.globalAlpha=opacity;drawBlossom(ctx,x,y,size,angle)}
 }else if(season==='summer'){
  ctx.globalAlpha=.5;drawSun(ctx,438,122,14)
  ctx.globalAlpha=.4;ctx.lineWidth=2;ctx.lineCap='round'
  drawWave(ctx,238,262,100,3);ctx.globalAlpha=.28;drawWave(ctx,350,274,106,3)
  ctx.globalAlpha=.45;drawWave(ctx,238,286,90,3)
 }else if(season==='autumn'){
  for(const [x,y,size,angle,opacity] of [
   [244,140,11,.5,.42],[278,176,6,2.3,.5],[454,132,12,-.6,.36],
   [446,244,9,1.4,.46],[224,252,7,3.6,.44],[422,104,6,.9,.52],[266,268,10,-1.7,.38]
  ]){ctx.globalAlpha=opacity;drawLeaf(ctx,x,y,size,angle)}
 }
 ctx.restore()
}
function drawAnnualVisual(canvas,data,layers){
 const shift=data.favorite?120:0,height=600+shift
 canvas.width=1080;canvas.height=height*2.25
 const [back,frame,sprites,ctx]=visualContexts(canvas,2.25,layers)
 const bg=visual.transparent?'#121e2a':visual.background
 if(!visual.transparent){back.fillStyle=bg;back.fillRect(0,0,480,height)}
 const {foreground:fg,accent}=visualInk(bg,visual.accent)
 const mut=fg==='#000000'?'#293e52':'#b7c8db'
 function text(value,x,y,size,weight=500,color=fg,max=430,align='left'){
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`
  ctx.fillText(String(value??''),x,y,max)
 }
 function line(y){
  frame.strokeStyle=accent;frame.globalAlpha=.5;frame.beginPath();frame.moveTo(24,y);frame.lineTo(456,y);frame.stroke();frame.globalAlpha=1
 }
 function show(image,x,y,w){if(image)sprites.drawImage(image,x,y,w,w)}
 text('✦ MonShinyDex',24,36,16,750,accent)
 const year=/^\d{4}$/.test(data.period)
 text(data.period,456,40,year?34:14,800,accent,year?120:240,'right')
 drawSeasonDecor(frame,data.season,accent)

 text(data.title,24,110,34,760,fg,280)
 text(encounterCount(data.captures),24,222,97,800,accent,242)
 text('shiny capturés',28,252,25,650)
 show(data.heroImage,269,113,170)
 line(285)
 const stats=[['Espèces',encounterCount(data.species)]]
 if(data.fields.count&&data.total)stats.push(['Rencontres renseignées',encounterCount(data.total)])
 if(data.fields.time&&data.time)stats.push(['Temps renseigné',annualDuration(data.time)])
 const column=432/stats.length
 stats.forEach(([label,value],i)=>{
  text(value,26+i*column,330,25,770,accent,column-10)
  text(label,26+i*column,353,13,600,mut,column-10)
 })
 line(371)
 if(data.longest&&data.fields.count){
  const records=[['Shasse la plus longue',data.longest,data.longImage]]
  if(data.shortest!==data.longest)records.push(['Moins de rencontres',data.shortest,data.shortImage])
  const width=records.length===1?432:210
  records.forEach(([label,capture,image],i)=>{
   const x=24+i*222
   frame.globalAlpha=.1;frame.fillStyle=accent;frame.fillRect(x,386,width,116);frame.globalAlpha=1
   text(label,x+12,410,14,700,fg,width-22)
   text(encounterCount(annualCount(capture)),x+12,446,26,780,accent,width-76)
   text('rencontres',x+12,464,12,500,mut,width-76)
   text(capture.nick||name(capture.sp),x+12,488,14,700,fg,width-83)
   show(image,x+width-79,419,72)
  })
 }
 const habits=[
  ['Jeu',data.fields.game&&data.game,data.gameImage],['Méthode',data.fields.method&&data.method,null],
  ['Ball',data.fields.ball&&data.ball,data.ballImage]
 ].filter(([,value])=>value)
 const foot=432/Math.max(1,habits.length)
 if(data.favorite){
  const {capture,image}=data.favorite,y=514
  frame.globalAlpha=.1;frame.fillStyle=accent;frame.fillRect(24,y,432,104);frame.globalAlpha=1
  text('★ '+(visual.favoriteTitle||'Mon favori'),38,y+25,14,700,accent,400)
  show(image,34,y+22,80)
  text(capture.nick||name(capture.sp),124,y+54,24,780,fg,data.favorite.sigil?204:320)
  if(data.favorite.sigil)drawGameSigil(sprites,data.favorite.sigil,398,y+16,46)
  text([capture.nick&&name(capture.sp),data.fields.game&&!data.favorite.sigil&&data.favorite.game].filter(Boolean).join(' · '),124,y+73,12,500,mut,320)
  const when=/^\d{4}-\d{2}-\d{2}$/.test(capture.date||'')?capture.date.split('-').reverse().join('/'):capture.date
  text([annualCount(capture)>0&&encounterCount(annualCount(capture))+' rencontres',when].filter(Boolean).join(' · '),124,y+94,13,700,accent,320)
 }
 if(habits.length)line(516+shift)
 habits.forEach(([label,value,image],i)=>{
  const x=24+i*foot
  text(label,x,538+shift,13,700,mut,foot-9)
  if(label==='Jeu'&&image){drawGameSigil(sprites,image,x+(Array.isArray(image)?30:0),542+shift,24);return}
  else show(image,x,545+shift,18)
  text(value,x+(image?23:0),560+shift,14,700,accent,foot-(image?32:9))
 })
 if(visual.author)text(visual.author,456,585+shift,12,650,mut,330,'right')
}
const visualSeasons={
 month:{label:'Mon mois shiny'},
 winter:{label:'Ma shasse de l’hiver',start:12},
 spring:{label:'Ma shasse du printemps',start:3},
 summer:{label:'Ma shasse de l’été',start:6},
 autumn:{label:'Ma shasse de l’automne',start:9}
}
const seasonMonthFormat=new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'})
function seasonPeriod(month,kind){
 const year=Number(month.slice(0,4)),number=Number(month.slice(5,7))
 if(kind==='month')return month
 const start=visualSeasons[kind].start
 const offset=(number-start+12)%12
 if(offset>=3)return ''
 return String(year-(number<start?1:0))+'-'+String(start).padStart(2,'0')
}
function seasonMonths(start,kind){
 const first=new Date(start+'-01T00:00:00Z')
 if(!Number.isFinite(first.getTime()))return []
 return Array.from({length:kind==='month'?1:3},(_,i)=>{
  const month=new Date(first)
  month.setUTCMonth(month.getUTCMonth()+i)
  return month.toISOString().slice(0,7)
 })
}
function seasonPeriodLabel(start,kind){
 const months=seasonMonths(start,kind)
 const format=month=>seasonMonthFormat.format(new Date(month+'-01T00:00:00Z'))
 return months.length>1?format(months[0])+' – '+format(months.at(-1)):months.length?format(months[0]):''
}
function seasonPeriods(){
 const periods=S.catches.map(c=>annualDate(c).slice(0,7)).filter(Boolean)
  .map(month=>seasonPeriod(month,visual.seasonKind)).filter(Boolean)
 return [...new Set(periods)].sort((a,b)=>b.localeCompare(a))
}
function selectedSeasonPeriod(){
 const periods=seasonPeriods()
 return periods.includes(visual.seasonPeriod)?visual.seasonPeriod:periods[0]||''
}
function seasonalCaptures(period){
 const months=new Set(seasonMonths(period,visual.seasonKind))
 return S.catches.filter(c=>months.has(annualDate(c).slice(0,7)))
}
function seasonalSource(){
 const period=selectedSeasonPeriod()
 const options=Object.entries(visualSeasons).map(([id,value])=>[id,value.label])
 const captures=seasonalCaptures(period)
 return `<label>Type de carte<select name="seasonKind">${opts(options,visual.seasonKind)}</select></label>
 <label>Période<select name="seasonPeriod" ${period?'':'disabled'}>${period?opts(seasonPeriods().map(month=>[month,seasonPeriodLabel(month,visual.seasonKind)]),period):'<option>Aucune capture datée</option>'}</select></label>
 <label>Shiny vedette<select name="seasonHero">${opts(captures.map(c=>[c.id,c.nick||name(c.sp)]),visual.seasonHero,'Dernière capture datée')}</select></label>
 ${favoriteControls()}`
}
async function seasonalVisualData(image){
 const period=selectedSeasonPeriod(),captures=seasonalCaptures(period)
 return periodVisualData(image,{
  period:seasonPeriodLabel(period,visual.seasonKind),captures,heroId:visual.seasonHero,
  title:visualSeasons[visual.seasonKind].label,season:visual.seasonKind==='month'?'':visual.seasonKind
 })
}
