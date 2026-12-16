/* Visuel : Bingo Card (grille 3×2 à 5×5 construite depuis un Objectif). */
const bingoGames={
 'Rouge / Bleu (CV)':['RB','#d8423a'],'Or / Argent / Cristal':['OAC','#d9a82e'],'Rubis / Saphir / Émeraude':['RSE','#2f9e6a'],
 'Rouge Feu / Vert Feuille':['RFVF','#d8643a'],'Diamant / Perle / Platine':['DPP','#5d8de0'],'HeartGold / SoulSilver':['HGSS','#b8902f'],
 'Noir / Blanc':['NB','#555b66'],'Noir 2 / Blanc 2':['N2B2','#6c7a96'],'X / Y':['XY','#3d7de0'],
 'Rubis Oméga / Saphir Alpha':['ROSA','#c24a5a'],'Soleil / Lune':['SL','#e08a2f'],'Ultra-Soleil / Ultra-Lune':['USUL','#9a5fd0'],
 "Let's Go":['LG','#d9aa2a'],'Épée / Bouclier':['EB','#2fa0d8'],'Diamant Étincelant / Perle Scintillante':['DEPS','#6f7fd8'],
 'Légendes Arceus':['LA','#8a6a3a'],'Écarlate / Violet':['EV','#b04fd8'],'Légendes Z-A':['Z-A','#2f8fb0'],'Pokémon GO':['GO','#3a8fd8']
}
const bingoPatterns=[['sparkles','Étoiles ✦'],['balls','Pokéballs'],['rays','Rayons'],['dots','Points'],['none','Aucun']]
const bingoShadows=[['shadow','Silhouette sombre'],['grey','Grisé'],['hidden','Masqué (?)']]
function bingoGoalChoices(){return S.albums.map((a,i)=>[String(i),a.title])}
function bingoGrid(count){
 const choice=visual.bingoSize
 const compact=choice==='3x2'||(choice==='auto'&&count<=6)
 const size=compact?3:[3,4,5].includes(Number(choice))?Number(choice):count<=9?3:count<=16?4:5
 const rows=compact?2:size
 return {size,rows,height:compact?981:1320}
}
function bingoSource(){
 const goal=S.albums[Number(visual.bingoGoal)],count=goal?.ids.length||0,{size,rows}=bingoGrid(count)
 return `<label>Objectif<select name="bingoGoal">${opts(bingoGoalChoices(),visual.bingoGoal,'Choisir un objectif')}</select></label>
 <label>Grille<select name="bingoSize">${opts([['auto','Automatique'],['3x2','3 × 2 · 6 cases'],['3','3 × 3'],['4','4 × 4'],['5','5 × 5']],visual.bingoSize)}</select></label>
 <label>Fond<select name="bingoPattern">${opts(bingoPatterns,visual.bingoPattern)}</select></label>
 <label>Pokémon non trouvés<select name="bingoShadow">${opts(bingoShadows,visual.bingoShadow)}</select></label>
 ${size===5?`<label class="inline-check"><input name="bingoFree" type="checkbox" ${visual.bingoFree?'checked':''}>Case centrale offerte</label>`:''}
 ${goal?`<p class="mut">Grille ${size} × ${rows} · ${Math.min(count,size*rows)} / ${count} Pokémon de l’objectif${count>size*rows?' (les premiers)':''}.</p>`:'<p class="mut">Crée un objectif dans l’onglet Albums pour remplir la grille.</p>'}`
}
function bingoMix(hex,other,amount){
 const a=visualRgb(hex),b=visualRgb(other)
 return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*amount).toString(16).padStart(2,'0')).join('')
}
async function bingoVisualData(){
 const goal=S.albums[Number(visual.bingoGoal)]
 if(!goal)return {ready:false,message:'Choisis un objectif pour créer ton bingo.'}
 const owned=got(),members=goalMembers(goal,owned)
 const {size,rows,height}=bingoGrid(members.length),free=size===5&&visual.bingoFree&&members.length>0
 const slots=size*rows,needed=slots-(free?1:0),picked=members.slice(0,needed)
 const loaded=await Promise.all(picked.map(async m=>({m,image:m.c||!m.mask?await Promise.resolve(loadVisualSprite(sprite(m.id))).catch(()=>null):null})))
 const cells=[]
 for(let i=0,k=0;i<slots;i++){
  if(free&&i===Math.floor(slots/2)){cells.push({free:true});continue}
  const item=loaded[k++]
  cells.push(item?{id:item.m.id,owned:Boolean(item.m.c),mask:item.m.mask,image:item.image,game:goal.game||item.m.c?.game||''}:{empty:true})
 }
 return {ready:true,bingo:true,size,height,cells,title:visual.title||'Bingo · '+goal.title,goal}
}
function bingoSilhouette(image,mode,light){
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0)
 if(mode==='grey'){
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=frame.data
  for(let i=0;i<pixels.length;i+=4){const grey=(pixels[i]*.3+pixels[i+1]*.59+pixels[i+2]*.11)*.85;pixels[i]=pixels[i+1]=pixels[i+2]=grey}
  ctx.putImageData(frame,0,0)
  return canvas
 }
 ctx.globalCompositeOperation='source-in';ctx.fillStyle=light?'#5b6b7a':'#050b14';ctx.fillRect(0,0,canvas.width,canvas.height)
 return canvas
}
function bingoRing(ctx,x,y,radius,alpha,color){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=3
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.stroke()
 ctx.beginPath();ctx.moveTo(x-radius,y);ctx.lineTo(x-radius*.34,y);ctx.moveTo(x+radius*.34,y);ctx.lineTo(x+radius,y);ctx.stroke()
 ctx.beginPath();ctx.arc(x,y,radius*.22,0,Math.PI*2);ctx.stroke();ctx.restore()
}
function bingoLines(cells,size){
 const full=list=>list.every(([r,c])=>{const cell=cells[r*size+c];return cell.owned||cell.free})
 const range=[...Array(size).keys()],lines=[]
 const rows=Array.from({length:cells.length/size},(_,i)=>i)
 for(const r of rows){
  const row=range.map(c=>[r,c])
  if(full(row))lines.push(row)
 }
 for(const c of range){
  const column=rows.map(r=>[r,c])
  if(full(column))lines.push(column)
 }
 if(rows.length!==size)return lines
 const down=range.map(i=>[i,i]),up=range.map(i=>[i,size-1-i])
 if(full(down))lines.push(down)
 if(full(up))lines.push(up)
 return lines
}
function drawBingoVisual(canvas,data,layers){
 const width=1080,n=data.size,gap=n===3?18:n===4?14:10,top=230,gridSize=1000,cell=(gridSize-gap*(n-1))/n,height=data.height
 canvas.width=width;canvas.height=height
 const [back,frame,sprites,ctx]=visualContexts(canvas,1,layers)
 const bg=visual.transparent?'#121e2a':visual.background
 const {foreground:fg,accent}=visualInk(bg,visual.accent)
 const light=fg==='#000000',mut=light?'#293e52':'#b7c8db',gold=light?'#a8741a':'#ffd27b'
 if(!visual.transparent){
  const gradient=back.createLinearGradient(0,0,0,height)
  gradient.addColorStop(0,bingoMix(bg,visual.accent,.12));gradient.addColorStop(1,bg)
  back.fillStyle=gradient;back.fillRect(0,0,width,height)
  let seed=7
  const random=()=>(seed=(seed*1664525+1013904223)%4294967296)/4294967296
  back.save()
  if(visual.bingoPattern==='sparkles'){
   for(let i=0;i<70;i++){back.globalAlpha=.06+random()*.14;back.fillStyle=i%5?fg:accent;back.font=`${(6+random()*16)*2}px system-ui`;back.fillText('✦',random()*width,random()*height)}
  }else if(visual.bingoPattern==='balls'){
   for(let y=-20;y<height+80;y+=130)for(let x=(Math.round(y/130)%2?-40:25);x<width+80;x+=130)bingoRing(back,x,y,34,.1,accent)
  }else if(visual.bingoPattern==='rays'){
   back.translate(width/2,-80);back.fillStyle=accent;back.globalAlpha=.07
   for(let i=0;i<22;i++){back.rotate(Math.PI/22);if(i%2){back.beginPath();back.moveTo(0,0);back.lineTo(-90,height*1.6);back.lineTo(90,height*1.6);back.fill()}}
  }else if(visual.bingoPattern==='dots'){
   back.fillStyle=accent;back.globalAlpha=.13
   for(let y=22;y<height;y+=44)for(let x=22;x<width;x+=44){back.beginPath();back.arc(x,y,3,0,Math.PI*2);back.fill()}
  }
  back.restore()
 }
 const text=(value,x,y,size,weight,color,align='left',max=900)=>{
  ctx.textAlign=align;ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`;ctx.fillText(String(value??''),x,y,max)
 }
 const found=data.cells.filter(c=>c.owned).length,total=data.cells.filter(c=>!c.free&&!c.empty).length
 const lines=visual.fields.lines?bingoLines(data.cells,n):[],winning=new Set(lines.flat().map(([r,c])=>r*n+c))
 text('✦ MonShinyDex',48,70,28,750,accent)
 text(new Date().getFullYear(),width-48,70,28,800,accent,'right')
 text(data.title,width/2,150,84,820,fg,'center',960)
 text(`${found} / ${total} trouvés`+(lines.length?` · ${lines.length} ligne${lines.length>1?'s':''} BINGO`:''),width/2,200,30,700,lines.length?gold:mut,'center')
 data.cells.forEach((item,i)=>{
  const x=40+(i%n)*(cell+gap),y=top+Math.floor(i/n)*(cell+gap)
  frame.save()
  frame.beginPath();frame.roundRect(x,y,cell,cell,cell*.1)
  frame.fillStyle=item.owned||item.free?accent:fg;frame.globalAlpha=item.owned||item.free?.16:.06;frame.fill()
  frame.globalAlpha=winning.has(i)?1:item.owned?.7:.28;frame.lineWidth=item.owned?3:2;frame.strokeStyle=winning.has(i)?gold:accent
  if(winning.has(i)){frame.shadowColor=gold;frame.shadowBlur=18}
  frame.stroke();frame.restore()
  if(item.free){
   text('✦',x+cell/2,y+cell*.62,cell*.5,800,accent,'center')
   text('MonShinyDex',x+cell/2,y+cell*.88,cell*.11,700,mut,'center',cell-16)
   return
  }
  if(item.empty)return
  bingoRing(frame,x+cell/2,y+cell*.47,cell*.36,item.owned?.45:.2,accent)
  const size=cell*.74,sx=x+(cell-size)/2,sy=y+cell*.47-size/2
  if(item.owned&&item.image)sprites.drawImage(item.image,sx,sy,size,size)
  else if(item.image&&visual.bingoShadow!=='hidden'&&!item.mask){
   sprites.save();sprites.globalAlpha=visual.bingoShadow==='grey'?.55:.8
   sprites.drawImage(bingoSilhouette(item.image,visual.bingoShadow,light),sx,sy,size,size);sprites.restore()
  }else text('?',x+cell/2,y+cell*.47+cell*.12,cell*.34,800,mut,'center')
  const game=visual.fields.game&&bingoGames[item.game]
  if(game){
   const font=Math.max(15,cell*.085)
   ctx.font=`800 ${font}px system-ui, sans-serif`
   const w=ctx.measureText(game[0]).width+font*1.1,h=font*1.7,bx=x+cell-w-cell*.05,by=y+cell-h-cell*.05
   frame.save();frame.globalAlpha=item.owned?1:.55;frame.fillStyle=game[1];frame.beginPath();frame.roundRect(bx,by,w,h,h/2);frame.fill();frame.restore()
   ctx.save();ctx.globalAlpha=item.owned?1:.7;text(game[0],bx+w/2,by+h*.7,font,800,'#ffffff','center');ctx.restore()
  }
  if(item.owned)text('★',x+cell*.07,y+cell*.17,cell*.12,800,gold)
 })
 text(visual.author||'Mon bingo shiny',width/2,height-34,24,600,mut,'center')
}
