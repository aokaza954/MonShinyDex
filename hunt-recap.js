function huntRecapData(capture){
 const summary=capture.huntSummary
 const phases=Array.isArray(summary?.phases)?summary.phases:[]
 const owned=got()
 const rows=phases.filter(phase=>phase&&typeof phase==='object').map(phase=>{
  const label=BY.has(phase.sp)&&!hidden(phase.sp,owned)?name(phase.sp):''
  const finish=phase.result==='Cible capturée'
  const result=finish?'Cible capturée':phase.result==='Shiny raté'?'Shiny raté':'Shiny hors cible capturé'
  return {label:'Phase '+encounterCount(phase.number),detail:[label,result].filter(Boolean).join(' · '),count:encounterCount(phase.n),finish}
 })
 if(summary.previousCount)rows.unshift({
  label:'Phases précédentes',detail:encounterCount(summary.previousCount)+' phase(s) sans détail',count:encounterCount(summary.previousTotal)
 })
 return {
  title:capture.nick||name(capture.sp),context:[capture.nick?name(capture.sp):'',capture.game,capture.method].filter(Boolean).join(' · '),
  count:encounterCount(summary.total),time:dur(capture.time),phase:encounterCount(summary.number),rows
 }
}
function huntRecapButton(capture){
 return capture.huntSummary?`<button data-a="huntRecap" data-v="${esc(capture.id)}">Voir le bilan</button>`:''
}
function openHuntRecap(capture){
 if(!capture?.huntSummary)return
 const data=huntRecapData(capture)
 panel('Bilan de shasse',`<section class="recap">
 <div class="recap-target">${img(capture.sp,capture.form,capture.sex)}<div><h3>${esc(data.title)}</h3><p class="mut">${esc(data.context)}</p></div></div>
 <dl class="race-numbers recap-metrics"><div><dt>Rencontres au total</dt><dd>${data.count}</dd></div><div><dt>Temps de shasse</dt><dd>${data.time}</dd></div><div><dt>Phase de capture</dt><dd>${data.phase}</dd></div></dl>
 <ol class="recap-phases">${data.rows.map(row=>`<li class="${row.finish?'recap-finish':''}"><div><strong>${esc(row.label)}</strong><small>${esc(row.detail)}</small></div><span>${row.count} rencontres</span></li>`).join('')}</ol>
 <div class="row"><button id="exportHuntRecap" class="pri">Exporter en PNG</button>${visualButton('recap',capture.id)}<button data-a="open" data-v="${capture.sp}">Voir la fiche du shiny</button></div>
 </section>`)
 dlg.scrollTop=0
 const button=$('#exportHuntRecap')
 button.onclick=async()=>{
  button.disabled=true
  try{await exportHuntRecap(capture,data)}
  catch{alert('Impossible de créer l’image du bilan.')}
  finally{button.disabled=false}
 }
}
async function exportHuntRecap(capture,data){
 const spriteImage=new Image()
 spriteImage.crossOrigin='anonymous'
 spriteImage.src=sprite(formSprite(capture.sp,capture.form,capture.sex))
 try{await spriteImage.decode()}catch{}
 const sigil=await loadGameSigil(capture.game)
 const rowsPerImage=30
 const pages=Math.max(1,Math.ceil(data.rows.length/rowsPerImage))
 for(let i=0;i<pages;i++){
  const rows=data.rows.slice(i*rowsPerImage,(i+1)*rowsPerImage)
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=300+rows.length*76
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#121c28';ctx.fillRect(0,0,canvas.width,canvas.height)
  function write(txt,x,y,size,color='#edf5fc',weight=500,width=880){
   ctx.font=`${weight} ${size}px system-ui, sans-serif`;ctx.fillStyle=color;ctx.fillText(String(txt),x,y,width)
  }
  write('MonShinyDex · Bilan de shasse',172,59,24,'#65ead9',700,sigil?560:740)
  write(data.title,172,111,40,'#edf5fc',700,sigil?560:740)
  if(sigil)drawGameSigil(ctx,sigil,834,50,80)
  write(sigil?[capture.nick?name(capture.sp):'',capture.method].filter(Boolean).join(' · '):data.context,172,145,21,'#b7c8db',500,sigil?560:740)
  if(spriteImage.naturalWidth){
   ctx.imageSmoothingEnabled=false;ctx.drawImage(spriteImage,38,38,110,110)
  }
  ctx.fillStyle='#1c2c3b';ctx.fillRect(36,176,888,83)
  for(const [x,label,value] of [[56,'Rencontres au total',data.count],[352,'Temps de shasse',data.time],[648,'Phase de capture',data.phase]]){
   write(label,x,207,18,'#b7c8db',500,260)
   write(value,x,239,24,'#edf5fc',700,255)
  }
  rows.forEach((row,index)=>{
   const y=275+index*76
   ctx.fillStyle=row.finish?'#22434a':'#192838';ctx.fillRect(36,y,888,64)
   write(row.label,52,y+25,20,row.finish?'#65ead9':'#edf5fc',700,570)
   write(row.detail,52,y+50,17,'#b7c8db',500,570)
   write(row.count+' rencontres',654,y+37,19,'#edf5fc',650,250)
  })
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('PNG indisponible')
  download(blob,'MonShinyDex-Bilan-'+capture.sp+(pages>1?'-'+(i+1):'')+'.png')
 }
}
