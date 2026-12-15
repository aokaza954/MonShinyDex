const visualLayerNames=['Fond','Theme et cadre','Sprites Pokemon et Balls','Textes et compteurs']
function visualContexts(canvas,scale,layers){
 return visualLayerNames.map(name=>{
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
const psdText=value=>new TextEncoder().encode(value)
const psd16=value=>Uint8Array.of(value>>>8,value)
const psd32=value=>Uint8Array.of(value>>>24,value>>>16,value>>>8,value)
const psdLength=parts=>parts.reduce((sum,part)=>sum+part.byteLength,0)
function psdPlanes(pixels,width,bounds){
 const {left,top,right,bottom}=bounds
 const area=(right-left)*(bottom-top)
 const channels=Array.from({length:4},()=>new Uint8Array(area))
 let i=0
 for(let y=top;y<bottom;y++){
  for(let x=left;x<right;x++){
   const start=(y*width+x)*4
   for(let channel=0;channel<4;channel++)channels[channel][i]=pixels[start+channel]
   i++
  }
 }
 return channels
}
function psdLayer({name,surface}){
 const {width,height}=surface
 const pixels=surface.getContext('2d').getImageData(0,0,width,height).data
 let left=width,top=height,right=0,bottom=0
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(!pixels[(y*width+x)*4+3])continue
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)
 }
 if(!right||!bottom){left=top=0;right=bottom=1}
 const encodedName=psdText(name)
 const pascal=new Uint8Array(Math.ceil((encodedName.length+1)/4)*4)
 pascal[0]=encodedName.length;pascal.set(encodedName,1)
 const extra=[psd32(0),psd32(0),pascal]
 const channels=psdPlanes(pixels,width,{left,top,right,bottom})
 const ids=[0,1,2,-1]
 const record=[psd32(top),psd32(left),psd32(bottom),psd32(right),psd16(4),
  ...channels.flatMap((data,i)=>[psd16(ids[i]),psd32(data.byteLength+2)]),
  psdText('8BIMnorm'),Uint8Array.of(255,0,0,0),psd32(psdLength(extra)),...extra]
 return {record,data:channels.flatMap(channel=>[psd16(0),channel])}
}
function exportVisualPsd(canvas,data){
 const layers=[]
 const layout=document.createElement('canvas')
 drawVisualCard(layout,data,layers)
 // Photoshop lit les calques du plus bas au plus haut : Fond d’abord.
 const encoded=layers.map(psdLayer)
 const info=[psd16(-encoded.length),...encoded.flatMap(layer=>layer.record),...encoded.flatMap(layer=>layer.data)]
 if(psdLength(info)%2)info.push(Uint8Array.of(0))
 const sections=[psd32(psdLength(info)),...info,psd32(0)]
 const {width,height}=canvas
 const composite=canvas.getContext('2d').getImageData(0,0,width,height).data
 return new Blob([psdText('8BPS'),psd16(1),new Uint8Array(6),psd16(4),psd32(height),psd32(width),
  psd16(8),psd16(3),psd32(0),psd32(0),psd32(psdLength(sections)),...sections,psd16(0),
  ...psdPlanes(composite,width,{left:0,top:0,right:width,bottom:height})],{type:'image/vnd.adobe.photoshop'})
}
