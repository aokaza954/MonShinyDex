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
function annualSource(){
 const year=annualYear(),captures=annualCaptures(year)
 const choices=captures.map(c=>[c.id,c.nick?c.nick+' · '+name(c.sp):name(c.sp)])
 return `<label>Année<select name="year">${opts(annualYears(),year)}</select></label>
 <label>Shiny vedette<select name="yearHero">${opts(choices,visual.yearHero,'Dernière capture datée')}</select></label>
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
 return periodVisualData(image,{period:year,captures:annualCaptures(year),heroId:visual.yearHero,title:'Mon année shiny',winter:false})
}
async function periodVisualData(image,{period,captures,heroId,title,winter}){
 const fields={...visual.fields}
 const hero=captures.find(c=>c.id===heroId)||[...captures].sort((a,b)=>b.date.localeCompare(a.date))[0]
 const data=annualStats(captures)
 const ballUrl=fields.ball&&data.ball&&!data.ball.includes(' / ')?/src="([^"]+)"/.exec(captureBall(data.ball))?.[1]:null
 const [heroImage,shortImage,longImage,ballImage]=await Promise.all([
  image(hero),fields.count?image(data.shortest):null,fields.count?image(data.longest):null,
  ballUrl?loadVisualSprite(ballUrl).catch(()=>null):null
 ])
 return {ready:!!hero,annual:true,period,winter,captures:captures.length,...data,heroImage,shortImage,longImage,ballImage,fields,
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
function drawAnnualVisual(canvas,data,layers){
 canvas.width=1080;canvas.height=1350
 const [back,frame,sprites,ctx]=visualContexts(canvas,2.25,layers)
 const bg=visual.transparent?'#121e2a':visual.background
 if(!visual.transparent){back.fillStyle=bg;back.fillRect(0,0,480,600)}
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
 if(data.winter){
  frame.save()
  frame.strokeStyle=accent
  const flakes=[
   [243,143,10,.1,.48],[274,170,5,.3,.57],[454,128,12,.2,.4],
   [447,238,8,.35,.53],[222,248,6,.1,.47],[425,106,5,.15,.55],[265,264,9,.2,.42]
  ]
  for(const [x,y,size,angle,opacity] of flakes){
   frame.globalAlpha=opacity
   drawSnowflake(frame,x,y,size,angle)
  }
  frame.restore()
 }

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
  ['Jeu',data.fields.game&&data.game,null],['Méthode',data.fields.method&&data.method,null],
  ['Ball',data.fields.ball&&data.ball,data.ballImage]
 ].filter(([,value])=>value)
 const foot=432/Math.max(1,habits.length)
 if(habits.length)line(516)
 habits.forEach(([label,value,image],i)=>{
  const x=24+i*foot
  text(label,x,538,13,700,mut,foot-9)
  show(image,x,545,18)
  text(value,x+(image?23:0),560,14,700,accent,foot-(image?32:9))
 })
 if(visual.author)text(visual.author,456,585,12,650,mut,330,'right')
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
 <label>Shiny vedette<select name="seasonHero">${opts(captures.map(c=>[c.id,c.nick||name(c.sp)]),visual.seasonHero,'Dernière capture datée')}</select></label>`
}
async function seasonalVisualData(image){
 const period=selectedSeasonPeriod(),captures=seasonalCaptures(period)
 return periodVisualData(image,{
  period:seasonPeriodLabel(period,visual.seasonKind),captures,heroId:visual.seasonHero,
  title:visualSeasons[visual.seasonKind].label,winter:visual.seasonKind==='winter'
 })
}
