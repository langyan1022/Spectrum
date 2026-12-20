// 每个舞位依次记录头、双肩中点、胯、两腕、双足、负重和落脚次数。
// 舞衣和外形是分层的闭合曲线。每个节点有平面位置和沿布料运动的切向速度。
const stride=16
const {max,min,floor,abs,tanh}=Math
const clamp=x=>max(0,min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
export function readMotion(buffer){
  const meta=new DataView(buffer)
  if(meta.getUint32(0)!==0x4c575331)throw Error('舞姿格式错误')
  const count=meta.getUint32(4,true),fps=meta.getUint16(8,true),lanes=meta.getUint16(10,true)
  const offsets=new Uint32Array(buffer,12,count+1)
  const track=new Int16Array(buffer,12+offsets.byteLength,count*stride*lanes)
  const start=track.byteOffset+track.byteLength
  if(!fps||count<2||![1,3].includes(lanes)||start+offsets[count]!==buffer.byteLength)throw Error('舞姿数据不完整')
  function curves(i){
    const at=start+offsets[i]
    const n=meta.getUint16(at,true),size=meta.getUint16(at+2,true)*2
    const loops=new Uint16Array(buffer,at+4,n)
    const points=new Int16Array(buffer,at+4+n*2,size)
    const speed=new Int8Array(buffer,points.byteOffset+points.byteLength,size)
    return {loops,points,speed}
  }
  // 任意位置都可以独立求出舞姿。接触地面的瞬间不插值落脚次数。
  function sample(frame,lane,out=new Float32Array(stride)){
    const f=max(0,min(count-1,frame)),i=floor(f),t=f-i
    const step=stride*lanes,base=(i*lanes+lane)*stride
    const a=i?base-step:base,b=base,c=i+1<count?base+step:base,d=i+2<count?base+step*2:c
    for(let k=0;k<stride-1;k++){
      const x=track[b+k],y=track[c+k]
      const m=(y-track[a+k])*.5,n=(track[d+k]-x)*.5
      out[k]=.5*(x+t*(m+t*((3-2*t)*(y-x)+(t-2)*m+(t-1)*n)))
    }
    out[14]=min(1,max(-1,out[14]/1000))
    out[15]=track[base+15]*.5
    return out
  }
  return {count,fps,lanes,length:(count-1)/fps,curves,sample}
}

// 把同一脚下的承重依次传给胯、肋、肩。各处从音乐时间回看，暂停、拖动或掉帧不会积累相位差。
export function bodyAt(clip,frame){
  const group=clip.lanes===3
  const bodies=Array.from({length:clip.lanes},(_,lane)=>{
    const at=seconds=>clip.sample(frame-seconds*clip.fps,lane)
    const p=at(0),before=at(.115),past=at(.235),future=at(-.065)
    const drive=pose=>tanh(1.16*pose[14]+(pose[4]-pose[2])*.013)
    const weight=.32*drive(future)+.49*drive(p)+.19*drive(before)
    // 大跨步接转身时削去横移的速度尖峰。匀速行进时，前后两侧的位移正好抵消。
    const sweep=(before[4]-p[4])*.185+(future[4]-p[4])*.185*(.115/.065)
    const arc=(group?35:24)*weight+27*tanh(sweep/27)
    const follow=(group?13:10)*(.64*drive(before)+.36*drive(past))
    // 脚尖交接时微屈，重心完全移过去之后重新拔起。快速掠过的浮袖只带动少量身段。
    const dip=12*tanh(abs(future[14]-before[14]))+3*(1-weight*weight)
    return {p,before,past,arc,follow,dip,weight,height:max(140,p[3]-p[5])}
  })
  const lead=bodies[group?1:0].p
  function project(x,y){
    let dx=0,dy=0
    if(group){
      // 两侧沿原有舞位稍稍拉开，分界留在两人之间，触地的脚不随上身漂移。
      const torso=ease((y-195)/285)
      const mid=(lead[4]*.4+lead[2]*.6)*torso
      const j=x<mid?0:2
      const partner=bodies[j].p
      const sep=342*(1-torso)+torso*max(235,abs(partner[4]*.4+partner[2]*.6-mid))
      dx+=(j-1)*77*ease((abs(x-mid)/sep-.235)/.53)
    }
    for(const {p,arc,follow,dip,weight,height} of bodies){
      const t=(y-p[5])/height
      const axis=p[4]+(p[2]-p[4])*clamp(t)
      const gap=x-axis
      const near=1-ease((abs(gap)-78)/(group?107:177))
      const waist=1-ease(abs(t-.24)*1.55)
      const hip=1-ease(abs(t+.07)*.93)
      const chest=ease((t-.15)*1.18)
      const head=1-ease((abs(y-p[1])-47)/68)
      const around=head*(1-ease((abs(x-p[0])-50)/80))
      const pressure=ease((y-max(p[11],p[13])-18)/max(120,p[5]-max(p[11],p[13])-18))
      // 从脚踝到胯逐渐放开侧移，肩向反侧还原，形成连续的反向弧线。
      const curve=arc*hip-follow*chest
      const taper=waist*.131+(group?.086:.034)*(1-head)
      dx+=near*pressure*(curve-gap*taper)-around*(x-p[0])*(group?.185:.113)
      dy+=near*pressure*(-dip+gap*weight*(.123*hip-.054*chest))-around*(y-p[1])*.042
    }
    return [x+dx,y+dy]
  }
  return {bodies,project}
}

// 随乐的短舞把完整动作分配到乐段，拍点只作小幅校正，保留收脚和提气时的速度变化。
export function danceTime(clip,style,cue){
  const {length}=clip
  const {time,beat,original,part}=cue
  if(original){
    // 原声末尾有平台片尾时，把最后一次收扇自然延长到音乐结束。
    const tail=max(0,cue.duration-length)
    const s=clamp((time-length+6)/(6+tail))
    return {seconds:min(length,time-tail*s*s*(3-2*s)),loop:0}
  }
  if(part&&style!==2){
    const duration=part.end-part.start
    const beats=part.beats
    const total=beats.length-1-(beats.at(-1)-part.end)/(beats.at(-1)-beats.at(-2))
    const t=clamp((time-part.start)/duration),u=clamp((beat-part.first)/total)
    return {seconds:min(length,duration*1.13)*(.78*t+.22*u),loop:0}
  }
  const clock=.8*time+.2*beat*[.59,.51,.69][style]
  const seconds=clock%length,edge=length-seconds
  // 外部配乐比舞长时，首尾通过星尘衔接，不倒放步子。
  const loop=edge<.62?-clamp(1-edge/.62):clock>=length?clamp(1-seconds/.7):0
  return {seconds,loop}
}
