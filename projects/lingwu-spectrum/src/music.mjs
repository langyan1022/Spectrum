// 以单声道采样分析整曲。每 32 毫秒观察一次谐波、低鼓及高频起音。
export const sampleRate=12000
const size=1024,hop=384,step=hop/sampleRate
const limit=x=>Math.max(0,Math.min(1,x))
const quantile=(list,q)=>list.slice().sort((a,b)=>a-b)[Math.floor((list.length-1)*q)]
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const normal=a=>{
  const norm=Math.sqrt(dot(a,a))||1
  for(let i=0;i<a.length;i++)a[i]/=norm
  return a
}

function spectrum(){
  const re=new Float32Array(size),im=new Float32Array(size)
  const reverse=new Uint16Array(size),window=new Float32Array(size)
  const cos=new Float32Array(size/2),sin=new Float32Array(size/2)
  for(let i=0;i<size;i++){
    reverse[i]=(reverse[i>>1]>>1)|((i&1)*(size/2))
    window[i]=.5-.5*Math.cos(2*Math.PI*i/size)
    if(i<size/2){
      cos[i]=Math.cos(2*Math.PI*i/size)
      sin[i]=-Math.sin(2*Math.PI*i/size)
    }
  }
  return (samples,start,magnitude)=>{
    im.fill(0)
    for(let i=0;i<size;i++)re[reverse[i]]=(samples[start+i]||0)*window[i]
    for(let len=2;len<=size;len*=2){
      const half=len/2,stride=size/len
      for(let i=0;i<size;i+=len){
        for(let j=i,k=0;j<i+half;j++,k+=stride){
          const r=j+half
          const x=cos[k]*re[r]-sin[k]*im[r],y=cos[k]*im[r]+sin[k]*re[r]
          re[r]=re[j]-x;im[r]=im[j]-y
          re[j]+=x;im[j]+=y
        }
      }
    }
    for(let i=1;i<size/2;i++)magnitude[i]=Math.sqrt(re[i]*re[i]+im[i]*im[i])
  }
}

function listen(samples){
  const analyze=spectrum(),bins=size/2
  const mag=new Float32Array(bins),past=new Float32Array(bins)
  const frames=Math.max(1,Math.ceil(samples.length/hop))
  const flux=new Float32Array(frames),low=new Float32Array(frames)
  const power=new Float32Array(frames),color=new Float32Array(frames)
  const harmony=new Float32Array(12*frames)
  const pitch=Float32Array.from({length:bins},(_,i)=>69+12*Math.log2(Math.max(1,i)*sampleRate/(size*440)))
  for(let n=0;n<frames;n++){
    analyze(samples,n*hop,mag)
    let level=0,gain=0,top=0,bottom=0,onset=0,drum=0
    for(let k=3;k<bins-1;k++){
      const v=mag[k],change=Math.max(0,v-past[k])
      past[k]=v
      gain+=v
      level+=v*v
      if(k<16){bottom+=v;drum+=change}
      if(k>120)top+=v
      if(k>=16)onset+=change
      if(k>=11&&k<154&&v>mag[k-1]&&v>=mag[k+1]){
        const note=pitch[k],whole=Math.floor(note),f=note-whole
        harmony[n*12+whole%12]+=v*(1-f)
        harmony[n*12+(whole+1)%12]+=v*f
      }
    }
    power[n]=Math.sqrt(level)
    color[n]=top/(gain+.00001)
    flux[n]=onset/(gain+.003)
    low[n]=drum/(bottom+.005)
  }
  const reference=Math.max(.01,quantile(power,.9)),hit=new Float32Array(frames)
  for(let i=1;i<frames;i++){
    const weight=limit(power[i]/reference*4)
    hit[i]=(.64*flux[i]+.36*low[i])*weight
    low[i]*=weight
    power[i]/=reference
  }
  return {frames,hit,low,power,color,harmony}
}

function tempo(hit,a,b){
  let best=0,bpm=0
  const onset=i=>Math.max(0,hit[i]-.145)
  for(let lag=10;lag<=33;lag++){
    let xy=0,xx=0,yy=0
    for(let i=a+lag;i<b;i++){
      const x=onset(i),y=.2*onset(i-lag+1)+.6*onset(i-lag)+.2*onset(Math.max(a,i-lag-1))
      xy+=x*y;xx+=x*x;yy+=y*y
    }
    const confidence=xy/(Math.sqrt(xx*yy)+.01)
    if(confidence>best){best=confidence;bpm=60/(step*lag)}
  }
  return {bpm,pulse:best}
}

function section(data,start,end){
  const {frames,hit,low,power,color,harmony}=data
  const a=Math.max(0,Math.floor(start/step)),b=Math.min(frames,Math.ceil(end/step))
  const length=Math.max(1,b-a),chroma=new Float32Array(12)
  let loud=0,bright=0,attacks=0,bass=0,motion=0,active=0,prev=null,intervals=0,last=-4
  let chord=new Float32Array(12)
  for(let i=a;i<b;i++){
    loud+=Math.min(1.4,power[i])
    bright+=color[i]
    if(power[i]>.035)active++
    if(i>last+3&&hit[i]>.235&&hit[i]>=hit[i-1]&&hit[i]>hit[i+1]){
      attacks++
      last=i
    }
    bass+=Math.max(0,low[i]-.215)
    for(let k=0;k<12;k++){
      const c=harmony[i*12+k]
      chroma[k]+=c
      chord[k]+=c
    }
    if((i-a)%8===7){
      normal(chord)
      if(prev&&dot(chord,chord)>.01&&dot(prev,prev)>.01){
        motion+=1-dot(prev,chord)
        intervals++
      }
      prev=chord
      chord=new Float32Array(12)
    }
  }
  return {level:loud/length,bright:bright/length,rate:attacks/(step*length),bass:bass/length,
    change:motion/Math.max(1,intervals),active:active/length,chroma:normal(chroma),...tempo(hit,a,b)}
}

export function describe(samples){
  const duration=samples.length/sampleRate
  const data=listen(samples),parts=[]
  for(let t=.5;t<duration+.5;t++)parts.push(section(data,t-3.6,t+3.6))
  return {duration,parts,hit:data.hit,power:data.power}
}

// 既比较同一首歌内各乐句的强弱，也保留整首歌的速度感。
function passages(parts){
  const scaled=(key,floor)=>{
    const column=parts.map(p=>p[key])
    const mid=quantile(column,.5),width=Math.max(floor,quantile(column,.88)-quantile(column,.12))
    return p=>limit(.5+(p[key]-mid)/width)
  }
  const impact=scaled('bass',.041),pace=scaled('rate',1.7),timbre=scaled('bright',.135)
  const contour=scaled('change',.08),volume=scaled('level',.28),beat=scaled('pulse',.23)
  const motion=p=>.29*limit((p.rate-.9)/3.9)+.27*limit((p.bass-.015)/.08)
      +.21*limit((p.pulse-.42)/.44)+.15*limit((p.change-.04)/.15)+.08*limit((p.bright-.08)/.32)
  const momentum=quantile(parts.map(motion),.60)
  return parts.map(p=>{
    const drum=.29*impact(p)+.24*pace(p)+.24*beat(p)+.23*volume(p)
    const agile=.54*contour(p)+.28*timbre(p)+.18*pace(p)
    const drive=.46*motion(p)+.54*drum
    const energy=Math.min(p.active*1.35,drive)
    const force=limit((momentum-.21)*2.25)
    const light=limit((p.bright-.12)/.20)
    const bounce=light*limit((p.rate-1.4)/1.2)*(1-force)
    const solo=.30+.59*agile+.145*(1-Math.abs(energy-.5)*2)+.245*light+.075*force+.33*bounce-.45*(1-p.active)
    const group=.015+energy*1.17+.085*beat(p)+.08*limit((p.bpm-90)/45)+.23*force
    const quiet=.79-.23*energy+.37*(1-drum)+.20*(1-force)
    return [solo,group,quiet]
  })
}

function cuts({hit,parts,power,duration}){
  const at=[{time:0,strength:0}]
  for(let s=1;s<duration-.49;s++){
    const before=parts[Math.max(0,s-4)],after=parts[Math.min(parts.length-1,s+3)]
    const shift=1-limit(dot(before.chroma,after.chroma))
    const contrast=Math.abs(after.level-before.level)+2*Math.abs(after.bright-before.bright)
      +.12*Math.abs(after.rate-before.rate)+2.7*Math.abs(after.bass-before.bass)
    let strongest=-1,time=s
    for(let i=Math.ceil((s-.5)/step);i<(s+.5)/step&&i<hit.length;i++){
      const rank=hit[i]+.3*Math.max(0,power[i]-power[Math.max(0,i-4)])-.027*Math.abs(s-i*step)
      if(rank>strongest){strongest=rank;time=i*step}
    }
    at.push({time,strength:limit(.56*shift+.48*contrast+.18*strongest)})
  }
  at.push({time:duration,strength:0})
  return at
}

// 记录交接两侧的两个重音。鼓声稀疏时保留乐句的呼吸，避免把细碎高频当成连续快拍。
function accents({parts,hit,power},at,side){
  const local=parts[Math.max(0,Math.min(parts.length-1,Math.floor(at+side*1.2)))]
  const beat=local.pulse>.31&&local.bpm>0?60/local.bpm:.63
  const span=Math.max(.54,Math.min(.81,beat<.47?beat*2:beat))
  return [1,2].map(n=>{
    const target=at+side*span*n
    const width=span*.31
    let time=target,score=.12
    for(let i=Math.max(1,Math.ceil((target-width)/step));i<hit.length&&i*step<target+width;i++){
      const rise=Math.max(0,power[i]-power[i-1])
      const strength=hit[i]+rise*.26-.18*Math.abs(i*step-target)/width
      if(strength>score){time=i*step;score=strength}
    }
    return Math.abs(time-at)
  })
}

// 追踪实际起音，限制每拍最多修正 14%，给连贯的步法留下惯性。
function beatGrid({parts,hit},segment){
  const beats=[segment.start]
  const natural=[.59,.51,.69][segment.id]
  let period=natural
  while(beats.at(-1)<segment.end||beats.length<2){
    const t=beats.at(-1)
    const p=parts[Math.min(parts.length-1,Math.floor(t))]
    let measured=p.bpm?60/p.bpm:natural
    if(measured<natural*.69)measured*=2
    if(measured>natural*1.45)measured*=.5
    const target=natural+(measured-natural)*limit((p.pulse-.16)*2.6)
    period+=.23*(target-period)
    const next=t+period,window=.14*period
    let at=next,strongest=.13
    for(let i=Math.ceil((next-window)/step);i<hit.length&&i*step<next+window;i++){
      const strength=hit[i]-.21*Math.abs(i*step-next)/window
      if(strength>strongest){at=i*step;strongest=strength}
    }
    beats.push(at)
  }
  return beats
}

export function arrange(input){
  const {duration,parts}=input
  const marks=cuts(input),fit=passages(parts)
  const sums=[0,1,2].map(k=>{
    const total=[0]
    for(const score of fit)total.push(total.at(-1)+score[k])
    return total
  })
  // 短舞从起势走到收势，扇舞可连续跨越多段。以交界的和声变化和鼓点选择切换位置。
  const dp=marks.map(()=>[null,null,null])
  const stepCost=1.35
  for(let end=1;end<marks.length;end++){
    for(let start=end-1;start>=0;start--){
      const length=marks[end].time-marks[start].time
      const only=!start&&end===marks.length-1
      if(length<13.3&&!only)continue
      if(length>61)break
      for(let id=0;id<3;id++){
        const long=id===2
        if(!long&&length>17.35)continue
        const score=sums[id][end]-sums[id][start]
        const stretch=long||length<13.3?0:.32*(length-15.08)**2
        const body=score-stretch
        function offer(value,prev){
          if(!dp[end][id]||dp[end][id].value<value)dp[end][id]={id,value,start,end,prev}
        }
        if(start===0){offer(body,null);continue}
        for(const previous of dp[start]){
          if(!previous)continue
          const same=previous.id===id
          let price=same?(long?0:5.9):stepCost-1.20*marks[start].strength
          if(!long){
            if(previous.id!==2)price+=1.1
            for(let past=previous;past;past=past.prev){
              const elapsed=marks[start].time-marks[past.end].time
              if(elapsed>=62)break
              if(past.id===id){price+=5.7*(1-elapsed/62);break}
            }
          }
          offer(previous.value+body-price,previous)
        }
      }
    }
  }
  const plan=[]
  let best=dp.at(-1).filter(Boolean).sort((a,b)=>b.value-a.value)[0]
  while(best){
    const {id,start,end}=best
    if(id===2&&plan[0]?.id===2)plan[0].start=marks[start].time
    else plan.unshift({id,start:marks[start].time,end:marks[end].time})
    best=best.prev
  }
  let first=0
  for(const [i,segment] of plan.entries()){
    segment.first=first
    const beats=segment.beats=beatGrid(input,segment)
    first+=beats.length-1-(beats.at(-1)-segment.end)/(beats.at(-1)-beats.at(-2))
    if(i>0)segment.entry=accents(input,segment.start,1)
    if(i<plan.length-1)segment.exit=accents(input,segment.end,-1)
  }
  return plan
}

export function score(samples){
  return arrange(describe(samples))
}
