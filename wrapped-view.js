/* Shared viewer: no account, storage or network calls other than sprite images. */
const ChromaWrappedView=(()=>{
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.onclick=fn;return b}
 const spriteUrl=r=>r.unknown||(displayForms[r.sp]&&!knownForm(r.sp,r.form))?'':'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/'+formSprite(r.sp,r.form,r.sex)+'.png'
 function save(blob,file){const a=el('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
 const image=r=>new Promise(resolve=>{const url=spriteUrl(r);if(!url)return resolve(null);const im=new Image();im.crossOrigin='anonymous';const timer=setTimeout(()=>resolve(null),5000);im.onload=()=>{clearTimeout(timer);resolve(im)};im.onerror=()=>{clearTimeout(timer);resolve(null)};im.src=url})
 const blob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG indisponible.')),'image/png'))
 async function artwork(d,s,psd=false){
  const w=1080,h=1350,make=()=>Object.assign(el('canvas'),{width:w,height:h})
  const surfaces=Array.from({length:4},make),[bg,shape,pics,txt]=surfaces.map(c=>c.getContext('2d'))
  bg.fillStyle=d.palette.bg;bg.fillRect(0,0,w,h)
  const glow=bg.createRadialGradient(960,80,0,960,80,950);glow.addColorStop(0,d.palette.accent+'44');glow.addColorStop(1,d.palette.bg+'00');bg.fillStyle=glow;bg.fillRect(0,0,w,h)
  shape.strokeStyle=d.palette.accent;shape.lineWidth=3;shape.strokeRect(34,34,w-68,h-68)
  const write=(t,x,y,size,color=d.palette.fg,weight=700,max=900)=>{txt.fillStyle=color;txt.font=weight+' '+size+'px system-ui';txt.fillText(t,x,y,max)}
  const wrap=(t,x,y,size,max=900)=>{txt.font='500 '+size+'px system-ui';let line='';for(const word of t.split(/\s+/)){const next=line?line+' '+word:word;if(txt.measureText(next).width>max&&line){write(line,x,y,size,d.palette.fg,500,max);y+=size*1.35;line=word}else line=next}if(line)write(line,x,y,size,d.palette.fg,500,max);return y+size*1.35}
  write('✦ Chromalogue',70,100,30,d.palette.accent);write(d.year,900,100,30,d.palette.accent,700,110)
  write(s.title,70,215,68);if(s.big)write(s.big,70,350,112,d.palette.accent)
  let y=wrap(s.note,70,s.big?435:310,32)+40
  const mx=Math.max(1,...s.bars.map(b=>b.value))
  for(const b of s.bars){write(b.label,70,y,28,d.palette.fg,600,700);txt.textAlign='right';write(ChromaWrapped.fmt.format(b.value),1000,y,28);txt.textAlign='left';shape.fillStyle=d.palette.accent+'25';shape.fillRect(70,y+10,930,14);shape.fillStyle=d.palette.accent;shape.fillRect(70,y+10,930*b.value/mx,14);y+=s.bars.length>8?57:80}
  if(s.sprites.length){const images=await Promise.all(s.sprites.map(image));const cols=Math.min(3,s.sprites.length),cw=930/cols;for(let i=0;i<images.length;i++){const x=70+(i%cols)*cw,yy=y+Math.floor(i/cols)*210,im=images[i];if(im){pics.imageSmoothingEnabled=false;const scale=Math.min(155/im.width,155/im.height);pics.drawImage(im,x+(cw-im.width*scale)/2,yy,im.width*scale,im.height*scale)}else write('◇',x+cw/2-18,yy+100,70,d.palette.accent);txt.textAlign='center';write(s.sprites[i].label,x+cw/2,yy+185,27,d.palette.fg,600,cw-12);txt.textAlign='left'}}
  for(const line of s.lines||[]){write(line.label,70,y,28,d.palette.fg,500,700);txt.textAlign='right';write(line.value,1000,y,34,d.palette.accent,700,270);txt.textAlign='left';y+=100}
  write(d.people.join(' & '),70,1270,30,d.palette.accent,600)
  const canvas=make(),ctx=canvas.getContext('2d');surfaces.forEach(c=>ctx.drawImage(c,0,0))
  if(!psd)return blob(canvas)
  const read=c=>c.getContext('2d').getImageData(0,0,w,h).data
  const composite=read(canvas),layers=surfaces.map((c,i)=>({name:['Fond','Cadres et progression','Sprites obtenus','Textes et compteurs'][i],pixels:read(c)}))
  return new Promise((resolve,reject)=>{const worker=new Worker('./psd-worker.js');const timer=setTimeout(()=>{worker.terminate();reject(Error('Export PSD expiré.'))},30000);worker.onmessage=e=>{clearTimeout(timer);worker.terminate();resolve(e.data.result)};worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(Error('Export PSD impossible.'))};worker.postMessage({width:w,height:h,composite,layers},[composite.buffer,...layers.map(l=>l.pixels.buffer)])})
 }
 function mount(root,input,options={}){
  const d=ChromaWrapped.validate(input),slides=[...d.slides,ChromaWrapped.finalSlide(d)];let i=0
  root.replaceChildren();root.classList.add('wrapped-view');for(const [key,val] of Object.entries(d.palette))root.style.setProperty('--wrap-'+key,val)
  const top=el('div',null,'wrapped-top'),brand=el('strong','✦ Chromalogue · '+d.year);top.append(brand);if(options.onClose)top.append(button('Fermer',options.onClose))
  const progress=el('div',null,'wrapped-progress'),stage=el('article',null,'wrapped-stage'),nav=el('div',null,'wrapped-nav'),status=el('p',null,'wrapped-status');status.setAttribute('role','status')
  const prev=button('← Précédent',()=>go(-1)),next=button('Suivant →',()=>go(1)),counter=el('span');nav.append(prev,counter,next)
  const actions=el('div',null,'wrapped-actions')
  const png=button('PNG',()=>exportOne(false)),psd=button('PSD du récapitulatif',()=>exportOne(true));actions.append(png,psd)
  if(options.onShare)actions.append(button('Partager le bilan',()=>options.onShare(d)))
  if(options.onArchive)actions.append(button('Archiver le bilan',()=>options.onArchive(d,status)))
  root.append(top,progress,stage,nav,actions,status)
  function go(delta){i=Math.max(0,Math.min(slides.length-1,i+delta));draw()}
  function draw(){
   const s=slides[i];stage.replaceChildren();progress.replaceChildren()
   slides.forEach((v,j)=>{const p=button('',()=>{i=j;draw()});p.setAttribute('aria-label',v.title);p.setAttribute('aria-current',j===i?'step':'false');p.classList.toggle('filled',j<=i);progress.append(p)})
   stage.append(el('div',d.people.join(' & '),'wrapped-person'),el('h2',s.title));if(s.big)stage.append(el('div',s.big,'wrapped-big'));stage.append(el('p',s.note,'wrapped-note'))
   if(s.bars.length){const bars=el('div',null,'wrapped-bars'),max=Math.max(1,...s.bars.map(b=>b.value));for(const b of s.bars){const row=el('div',null,'wrapped-bar'),labels=el('div');labels.append(el('span',b.label),el('b',ChromaWrapped.fmt.format(b.value)));const track=el('div',null,'wrapped-track'),fill=el('i');fill.style.width=100*b.value/max+'%';track.append(fill);row.append(labels,track);bars.append(row)}stage.append(bars)}
   if(s.sprites.length){const grid=el('div',null,'wrapped-sprites');for(const r of s.sprites){const item=el('div'),url=spriteUrl(r);if(url){const im=el('img');im.alt=r.label;im.referrerPolicy='no-referrer';im.src=url;im.onerror=()=>im.replaceWith(el('span','◇','wrapped-placeholder'));item.append(im)}else item.append(el('span','◇','wrapped-placeholder'));item.append(el('span',r.label));grid.append(item)}stage.append(grid)}
   if(s.lines?.length){const list=el('div',null,'wrapped-results');for(const l of s.lines){const row=el('div');row.append(el('span',l.label),el('b',l.value));list.append(row)}stage.append(list)}
   prev.disabled=i===0;next.disabled=i===slides.length-1;counter.textContent=(i+1)+' / '+slides.length
  }
  async function exportOne(isPsd){const selected=isPsd?slides.at(-1):slides[i];png.disabled=psd.disabled=true;status.textContent='Préparation du fichier…';try{save(await artwork(d,selected,isPsd),'Chromalogue-Wrapped-'+d.year+'-'+selected.id+(isPsd?'.psd':'.png'));status.textContent='Export prêt.'}catch(e){status.textContent=e.message}finally{png.disabled=psd.disabled=false}}
  root.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}}
  let x=0,y=0;stage.ontouchstart=e=>{x=e.changedTouches[0].clientX;y=e.changedTouches[0].clientY};stage.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))go(dx<0?1:-1)}
  draw()
 }
 const publicRoot=document.querySelector('#publicWrapped')
 if(publicRoot){try{mount(publicRoot,ChromaWrapped.decode(location.hash.slice(3)))}catch{publicRoot.textContent='Ce lien de bilan est invalide ou incomplet.'}}
 return {mount,save,artwork,el,button,blob}
})()
