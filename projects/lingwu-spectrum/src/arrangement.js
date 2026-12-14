import Worker from './worker.js?worker&inline'
import {sampleRate} from './music.mjs'

// 分析一次得到全曲的分段。音频是主时钟，快进或回放时直接定位对应的舞姿。
export function analyzeSong(file){
  let worker,cancelled=false,rejectJob
  const result=(async()=>{
    const buffer=await file.arrayBuffer()
    if(cancelled)return
    const offline=new OfflineAudioContext(1,1,sampleRate)
    const decoded=await offline.decodeAudioData(buffer)
    if(cancelled)return
    const samples=decoded.getChannelData(0).slice()
    worker=new Worker()
    try{
      return await new Promise((resolve,reject)=>{
        rejectJob=reject
        worker.onmessage=e=>resolve(e.data)
        worker.onerror=e=>reject(Error(e.message))
        worker.postMessage(samples,[samples.buffer])
      })
    }finally{
      worker.terminate()
      rejectJob=null
    }
  })()
  return {result,cancel(){
    cancelled=true
    rejectJob?.(new DOMException('分析已取消','AbortError'))
  }}
}

const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export function choreography(plan,clips){
  const fan=clips[2],duration=plan.at(-1).end
  const fanLength=fan.performance/fan.fps
  const travel=plan.reduce((s,p)=>s+(p.id===2?p.end-p.start:0),0)
  let cycles=0,previous=0
  function locate(t,jump=false){
    if(!jump&&t<duration*.15&&previous>duration*.85)cycles++
    previous=t
    const number=Math.max(0,plan.findLastIndex(p=>p.start<=t))
    const part=plan[number],clip=clips[part.id],length=part.end-part.start
    const elapsed=clamp(t-part.start,0,length)
    const rate=part.id===2||length<13.3?1:clip.count/clip.fps/length
    const cursor=part.id===2?(cycles*travel+part.offset+elapsed)%fanLength:
      Math.min((clip.count-1)/clip.fps,elapsed*rate)
    const wrap=part.id===2&&cycles*travel+part.offset+elapsed>.52
      ?1-Math.min(cursor,fanLength-cursor)/.52:0
    const transition=Math.max(part.start>0?1-elapsed/.52:0,part.end<duration?1-(part.end-t)/.52:0,wrap)
    return {part,number,rate,cursor,transition:clamp(transition,0,1)}
  }
  return {plan,duration,locate}
}
