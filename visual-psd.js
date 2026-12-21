const visualLayerNames=['Fond','Theme et cadre','Sprites Pokemon et Balls','Textes et compteurs']
// Ordre Photoshop : fond, cadres, sprites obtenus, textes, puis silhouettes s'il y en a.
function visualContexts(canvas,scale,layers,withMissing=false){
 const names=withMissing?[...visualLayerNames,'Sprites manquants']:visualLayerNames
 return names.map(name=>{
  const surface=layers?document.createElement('canvas'):canvas
  if(layers){
   surface.width=canvas.width;surface.height=canvas.height
   layers.push({name,surface})
  }
  const ctx=surface.getContext('2d')
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.imageSmoothingEnabled=false
  return ctx
 })
}
async function exportVisualPsd(canvas,data){
 const layers=[]
 drawVisualCard(document.createElement('canvas'),data,layers)
 const {width,height}=canvas
 const read=surface=>surface.getContext('2d').getImageData(0,0,width,height).data
 const composite=read(canvas)
 const buffers=[]
 for(const layer of layers){
  const pixels=read(layer.surface)
  layer.surface.width=0
  buffers.push({name:layer.name,pixels})
 }
 return workerTask('./psd-worker.js',{width,height,composite,layers:buffers},
  [composite.buffer,...buffers.map(layer=>layer.pixels.buffer)])
}
