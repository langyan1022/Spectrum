import Worker from './worker.js?worker&inline'
import {sampleRate} from './music.mjs'
import {passageAt} from './passage.js'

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

export const keys=['fox','trio','fan']
export const colors=['#ff997d','#7debe4','#d0a0ff']

export function choreography(plan){
  const duration=plan.at(-1).end
  function locate(t){
    const number=Math.max(0,plan.findLastIndex(p=>p.start<=t))
    const part=plan[number],length=part.end-part.start
    const elapsed=Math.max(0,Math.min(t-part.start,length))
    const transition=passageAt(elapsed,length,part.entry,part.exit)
    // 用相邻鼓点的时间直接求拍位，拖动进度条后也能立刻复现同一姿态。
    const {beats,first}=part
    const i=Math.max(0,Math.min(beats.length-2,beats.findLastIndex(v=>v<=t)))
    // 在鼓点上保持精确的拍号，拍点两侧共享速度，避免腕尖和脚尖瞬间调速。
    const span=beats[i+1]-beats[i],u=(t-beats[i])/span
    const before=i?beats[i]-beats[i-1]:span
    const after=i+2<beats.length?beats[i+2]-beats[i+1]:span
    const beat=first+i+u+u*(1-u)*((1-u)*(span-before)/(span+before)+u*(after-span)/(after+span))
    return {part,number,beat,transition}
  }
  return {plan,duration,locate}
}
