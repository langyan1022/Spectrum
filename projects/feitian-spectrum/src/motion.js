import * as T from 'three'
import fan from '../motion/fan.bin.gz?url'
import turn from '../motion/turn.bin.gz?url'
import flight from '../motion/flight.bin.gz?url'

// 文件中只有轮廓距离、局部速度、明暗和四处位置。每次只向显卡传送相邻的两帧。
async function decode(url){
  const response=await fetch(url)
  if(!response.ok)throw Error('舞蹈数据读取失败')
  const source=response.headers.get('content-encoding')==='gzip'?response.body:
    response.body.pipeThrough(new DecompressionStream('gzip'))
  const data=await new Response(source).arrayBuffer()
  const [count,fps,size,q,channels]=new Float32Array(data,0,5)
  const track=new Float32Array(data,20,12*count)
  const bytes=new Uint8Array(data,20+track.byteLength)
  const area=size*size*channels,stride=area+q*q*3
  if(bytes.length!==stride*count)throw Error('舞蹈帧数据不完整')
  return {count,fps,size,q,channels,track,bytes,area,stride}
}
export const readDances=()=>Promise.all([fan,turn,flight].map(decode))

function map(size,dims){
  const t=new T.DataTexture(null,size,size,dims===2?T.RGFormat:T.RedFormat)
  t.minFilter=t.magFilter=T.LinearFilter
  return t
}
export function sampler(clips){
  const bank=clips.map(({size,channels,q})=>[map(size,channels),map(size,channels),map(q,2),map(q,1)])
  const keys=['silhouette','following','velocity','folds']
  const u={phase:{value:0},dance:{value:0},waist:{value:new T.Vector2()},head:{value:new T.Vector2()}}
  for(const name of keys)u[name]={value:null}
  let last=-1,prev=-1
  function sample(index,frame){
    const clip=clips[index],{bytes,area,stride,q,track}=clip
    frame=Math.min(clip.count-1.001,Math.max(0,frame))
    const n=Math.floor(frame),fraction=frame-n
    const offset=n*stride,at=offset+area
    if(n!==last||index!==prev){
      const array=[bytes.subarray(offset,at),bytes.subarray(offset+stride,at+stride),
        bytes.subarray(at,at+2*q*q),bytes.subarray(at+2*q*q,offset+stride)]
      bank[index].forEach((tex,i)=>{
        tex.image.data=array[i]
        tex.needsUpdate=true
        u[keys[i]].value=tex
      })
      last=n;prev=index
    }
    u.dance.value=index
    u.phase.value=fraction
    function point(j,delay=0){
      const t=Math.max(0,frame-delay*clip.fps)
      const start=Math.floor(t)*12+j*3,f=t%1
      const pos=k=>track[start+k]*(1-f)+track[start+k+12]*f
      return new T.Vector3(pos(0)-.5,.5-pos(1),pos(2))
    }
    const head=point(2),waist=point(3)
    u.head.value.set(head.x,head.y)
    u.waist.value.set(waist.x,waist.y)
    return {point,clip,offset,head,waist,index}
  }
  return {sample,u}
}
