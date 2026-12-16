const psdText=value=>new TextEncoder().encode(value)
const psd16=value=>Uint8Array.of(value>>>8,value)
const psd32=value=>Uint8Array.of(value>>>24,value>>>16,value>>>8,value)
const psdLength=parts=>parts.reduce((sum,part)=>sum+part.byteLength,0)
// PackBits par ligne, paquets de 128 octets maximum.
function packRow(row,out,pos){
 let start=0
 while(start<row.length){
  let end=start+1
  const limit=Math.min(row.length,start+128)
  while(end<limit&&row[end]===row[start])end++
  if(end-start>=3){
   out[pos++]=257-(end-start)
   out[pos++]=row[start]
  }else{
   while(end<limit){
    if(row[end]===row[end+1]&&row[end]===row[end+2])break
    end++
   }
   out[pos++]=end-start-1
   out.set(row.subarray(start,end),pos)
   pos+=end-start
  }
  start=end
 }
 return pos
}
function encodePlanes(pixels,width,{left,top,right,bottom}){
 const w=right-left,h=bottom-top
 const row=new Uint8Array(w)
 const scratch=new Uint8Array(w+Math.ceil(w/128))
 const lengths=new Uint8Array(4*h*2)
 const bytes=new Uint8Array(4*w*h)
 let offset=0
 for(let c=0;c<4;c++){
  for(let y=top;y<bottom;y++){
   let src=(y*width+left)*4+c
   for(let x=0;x<w;x++,src+=4)row[x]=pixels[src]
   const size=packRow(row,scratch,0)
   if(offset+size+lengths.length>=bytes.length){
    let dst=0
    for(let channel=0;channel<4;channel++){
     for(let line=top;line<bottom;line++){
      let i=(line*width+left)*4+channel
      for(let x=0;x<w;x++,i+=4)bytes[dst++]=pixels[i]
     }
    }
    return [psd16(0),bytes]
   }
   const index=2*(c*h+y-top)
   lengths[index]=size>>>8
   lengths[index+1]=size
   bytes.set(scratch.subarray(0,size),offset)
   offset+=size
  }
 }
 return [psd16(1),lengths,bytes.slice(0,offset)]
}
function psdLayer({name,pixels},width,height){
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
 const [compression,table,packed]=encodePlanes(pixels,width,{left,top,right,bottom})
 const channels=[]
 let offset=0
 for(let i=0;i<4;i++){
  if(!packed){
   const area=(right-left)*(bottom-top)
   channels.push([compression,table.subarray(i*area,(i+1)*area)])
   continue
  }
  const stride=2*(bottom-top)
  const lengths=table.subarray(i*stride,(i+1)*stride)
  const start=offset
  for(let j=0;j<stride;j+=2)offset+=lengths[j]*256+lengths[j+1]
  channels.push([compression,lengths,packed.subarray(start,offset)])
 }
 const ids=[0,1,2,-1]
 const record=[psd32(top),psd32(left),psd32(bottom),psd32(right),psd16(4),
  ...channels.flatMap((data,i)=>[psd16(ids[i]),psd32(psdLength(data))]),
  psdText('8BIMnorm'),Uint8Array.of(255,0,0,0),psd32(psdLength(extra)),...extra]
 return {record,data:channels.flat()}
}
function encodePsd({width,height,composite,layers}){
 const encoded=layers.map(layer=>psdLayer(layer,width,height))
 const info=[psd16(-encoded.length),...encoded.flatMap(layer=>layer.record),...encoded.flatMap(layer=>layer.data)]
 if(psdLength(info)%2)info.push(Uint8Array.of(0))
 const sections=[psd32(psdLength(info)),...info,psd32(0)]
 return new Blob([psdText('8BPS'),psd16(1),new Uint8Array(6),psd16(4),psd32(height),psd32(width),
  psd16(8),psd16(3),psd32(0),psd32(0),psd32(psdLength(sections)),...sections,
  ...encodePlanes(composite,width,{left:0,top:0,right:width,bottom:height})],{type:'image/vnd.adobe.photoshop'})
}

self.onmessage=({data})=>{
 self.postMessage({result:encodePsd(data)})
}
