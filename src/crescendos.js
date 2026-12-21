// 每 25 毫秒测一次包络。用强拍前后的能量差，区分单个鼓点与整段乐曲的推进。
export function crescendos(samples,sampleRate,accents){
  const step=Math.round(sampleRate*.025),n=Math.ceil(samples.length/step)
  const amplitude=new Float32Array(n),bass=new Float32Array(n),edge=new Float32Array(n)
  let previous=0,lo=0,body=0
  const cutoff=-Math.expm1(-Math.PI*2*164/sampleRate)
  for(let k=0;k<n;k++){
    let a=0,b=0,c=0
    const end=Math.min(samples.length,step*(k+1))
    for(let i=k*step;i<end;i++){
      const v=samples[i]
      lo+=cutoff*(v-lo);body+=cutoff*(lo-body)
      a+=v*v;b+=body*body;c+=(v-previous)**2
      previous=v
    }
    amplitude[k]=Math.sqrt(a/step)
    bass[k]=Math.sqrt(b/step)
    edge[k]=Math.sqrt(c/step)
  }
  function normalise(band){
    const ref=Math.max(.0001,band.slice().sort()[Math.floor((n-1)*.985)])
    for(let k=0;k<n;k++)band[k]=Math.min(1.35,band[k]/ref)
  }
  normalise(amplitude);normalise(bass);normalise(edge)
  const power=new Float32Array(n),sum=new Float64Array(n+1),hits=new Float32Array(n)
  for(let k=0;k<n;k++){
    power[k]=amplitude[k]*.54+bass[k]*.26+edge[k]*.20
    sum[k+1]=sum[k]+power[k]
  }
  const mean=(a,b)=>(sum[Math.min(n,b)]-sum[Math.max(a,0)])/Math.max(1,Math.min(n,b)-Math.max(a,0))
  const candidates=[]
  for(let k=2;k<n-2;k++){
    const hit=power[k]-.48*power[k-1]-.52*power[k-2]
    const snap=Math.max(0,edge[k]-edge[k-2])
    const peak=Math.max(power[k],power[k+1],power[k+2])
    hits[k]=hit+.13*snap
    if(hits[k]<.033||peak<.23)continue
    const after=mean(k,k+62)
    const contrast=after-mean(k-74,k)
    const jump=mean(k,k+7)-mean(k-16,k)
    const weight=peak*.44+after*.51+contrast*.79+jump*.23+hits[k]*.44
    candidates.push({time:k*step/sampleRate,weight})
  }
  const duration=samples.length/sampleRate
  const gap=Math.min(13,Math.max(2.4,duration*.165))
  const events=[]
  candidates.sort((a,b)=>b.weight-a.weight)
  const lead=Math.min(6,duration*.145)
  const best=candidates.find(p=>p.time>=lead)
  if(!best)return []
  // 除了稀疏的全曲强段，保留各小节附近的强起音，供连续分镜选择切点。
  if(accents){
    const size=Math.max(.28,duration/96),seen=new Set()
    for(const p of candidates){
      const slot=Math.floor(p.time/size)
      if(seen.has(slot)||p.weight<best.weight*.37)continue
      seen.add(slot)
      accents.push({time:p.time,power:Math.min(1,p.weight/best.weight)})
    }
  }
  for(const p of candidates){
    if(p.time<lead||p.weight<best.weight*.62||events.some(e=>Math.abs(e.time-p.time)<gap))continue
    events.push({time:p.time,power:Math.min(1,p.weight/best.weight)})
  }
  events.sort((a,b)=>a.time-b.time)
  let previousPeak=-4
  for(const event of events){
    event.lead=Math.min(10,event.time,Math.max(1.45,event.time-previousPeak-3.2))
    previousPeak=event.time
  }
  return events
}
