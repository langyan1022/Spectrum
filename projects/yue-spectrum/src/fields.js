import * as T from 'three'
import Decoder from './expand.js?worker&inline'
import sleeve from '../motion/sleeve.bin.gz?url'
import skirt from '../motion/skirt.bin.gz?url'
import cross from '../motion/cross.bin.gz?url'
import bounce from '../motion/bounce.bin.gz?url'
import fan from '../motion/fan.bin.gz?url'
import spin from '../motion/spin.bin.gz?url'
import leap from '../motion/leap.bin.gz?url'
import kemusan from '../motion/kemusan.bin.gz?url'
import street from '../motion/street.bin.gz?url'
import studio from '../motion/studio.bin.gz?url'

// 压缩文件依次保存轮廓、光流与衣褶深度、六组舞台坐标。
function parse(data){
  const [count,fps,n,q,marks]=new Float32Array(data,0,5)
  const area=n*n,stride=area+q*q*4
  if(marks!==6||data.byteLength!==20+count*(stride+marks*12))throw Error('舞姿数据长度有误')
  const track=new Float32Array(data,20+stride*count)
  return {count,fps,n,q,area,stride,track,bytes:new Uint8Array(data,20,stride*count)}
}
// 两种曲速的开场常驻，后续舞段只保留当前和下一段。
export async function readDances(opener){
  const urls=[sleeve,skirt,cross,bounce,fan,spin,leap,kemusan,street,studio]
  const clips=new Map(),pending=new Map()
  const worker=new Decoder()
  worker.onmessage=({data:{id,buffer,message}})=>{
    const job=pending.get(id)
    pending.delete(id)
    if(message)job.reject(Error(message))
    else job.resolve(buffer)
  }
  worker.onerror=event=>{
    for(const job of pending.values())job.reject(Error(event.message))
    pending.clear()
  }
  let active=0,next=opener
  function keep(i){return i===0||i===opener||i===active||i===next}
  function preload(i){
    if(clips.has(i)||pending.has(i))return pending.get(i)?.task
    const job={}
    job.task=new Promise((resolve,reject)=>{
      job.resolve=resolve
      job.reject=reject
      worker.postMessage({id:i,url:urls[i]})
    }).then(data=>{
      if(keep(i))clips.set(i,parse(data))
    })
    pending.set(i,job)
    return job.task
  }
  await Promise.all([preload(0),preload(opener)])
  function prepare(cue){
    if(active===cue.clip&&next===cue.next)return
    active=cue.clip;next=cue.next
    for(const key of clips.keys())if(!keep(key))clips.delete(key)
    preload(next)
  }
  return {clips,prepare,ready:id=>clips.has(id)}
}

function map(size,format){
  const m=new T.DataTexture(null,size,size,format)
  m.minFilter=m.magFilter=T.LinearFilter
  return m
}

export function sampler({clips}){
  const {n,q}=clips.get(0)
  const first=map(n,T.RedFormat),second=map(n,T.RedFormat),motion=map(q,T.RGBAFormat)
  const u={first:{value:first},second:{value:second},motionMap:{value:motion},alpha:{value:0},
    waist:{value:new T.Vector2()},crop:{value:new T.Vector2()},origin:{value:0},size:{value:n}}
  let before,last=-1
  function sample(id,frame){
    const clip=clips.get(id),{count,track,bytes,area,stride}=clip
    const t=Math.min(count-1.001,Math.max(0,frame)),k=Math.floor(t),f=t-k
    if(last!==k||before!==id){
      const pos=k*stride
      first.image.data=bytes.subarray(pos,pos+area)
      second.image.data=bytes.subarray(pos+stride,pos+stride+area)
      motion.image.data=bytes.subarray(pos+area,pos+stride)
      first.needsUpdate=second.needsUpdate=motion.needsUpdate=true
      last=k;before=id
    }
    u.alpha.value=f
    const read=i=>{
      const value=track[k*18+i]*(1-f)+track[k*18+18+i]*f
      return i===15 ? .158*Math.tanh(value/.158) : value
    }
    u.waist.value.set(read(9),read(10))
    u.crop.value.set(read(16),read(17))
    u.origin.value=read(15)
    return read
  }
  return {u,sample}
}
