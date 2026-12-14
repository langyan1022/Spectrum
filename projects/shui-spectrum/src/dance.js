import * as T from 'three'
import {rhythm} from './rhythm.js'
import clips from '../motion/phrases.json' with {type:'json'}

export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix=(a,b,u)=>a+(b-a)*u
export const ease=(a,b,s,dt)=>mix(a,b,-Math.expm1(-s*dt))
export const tau=Math.PI*2
export function ramp(a,b,x){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
const bell=(x,w)=>Math.exp(-((x/w)**2))
const v=(x,y,z)=>new T.Vector3(x,y,z)

// 动捕的每个片段占用完整的舞蹈乐句。前后两段重叠一拍，用来衔接动作。
const phrases=[
  [['reach',5],['turn',10],['leap',8],['flower',16],['hands',12]],
  [['flower',16],['hands',10],['turn',8],['leap',8]],
  [['glide',8],['hands',12],['spin',8],['step',8],['flower',16]]
]
function cue(genre,index,start){
  const [key,duration]=phrases[genre][index%phrases[genre].length]
  return {genre,key,start,duration}
}

export function choreography(){
  const state={time:0,flow:0,count:3.57,age:40,trio:0,bloom:0,energy:0,push:0,accent:0,quietMotion:0,
    flash:0,groove:0,orbit:0,current:cue(0,0,0),previous:null}
  let rest=0,manual=false,closing=false,exit=0,active=false,adjust=0,track=-1,solo=0
  const next=[1,0,0]
  const listen=rhythm()
  function enter(byHand=false){
    manual=byHand
    closing=false
    solo=0
    state.age=0
    state.flash=1
  }
  function cross(){
    if(state.age>26)enter(true)
    else state.flash=1
  }
  function step(dt,a,reduce=false){
    const s=state
    const motion=reduce?.24:1
    s.quietMotion=Number(reduce)
    const power=.43*a.bass+.36*a.mid+.21*a.air
    s.energy=ease(s.energy,power,6.1,dt)
    s.accent=ease(s.accent,a.kick,13,dt)
    s.flash*=Math.exp(-dt*2.1)
    s.time+=dt*motion
    s.flow+=dt*motion*(.6+.7*s.energy+.48*a.air+.53*s.accent)
    const {beat,rate,blend,style}=listen(a,dt)
    s.meter={beat,rate,blend,style}
    s.groove=blend
    if(a.playing&&(!active||track!==a.revision)){adjust=0;track=a.revision;solo=0}
    active=a.playing
    if(active&&(a.bpm||beat)){
      const phase=a.bpm?(a.position-.06)*rate:0
      adjust=phase-s.count-Math.round(phase-s.count)
    }
    const pace=active||s.age<=26?rate:.377
    const sync=active&&!reduce?adjust*(1-Math.exp(-dt*2.47)):0
    const last=s.count
    if(!active&&track===-1&&s.age>26&&s.current.start===0)s.count=3.57+.395*Math.sin(.79*s.time)
    else s.count+=dt*motion*pace+sync
    adjust-=sync
    const change=style!==s.current.genre&&s.count-s.current.start>3&&Math.floor(last)<Math.floor(s.count)
    if(change||s.count>=s.current.start+s.current.duration){
      s.previous=s.current
      s.current=cue(style,next[style]++,Math.floor(s.count))
    }
    rest=power<.055?rest+dt:0
    if(s.age>26&&active)solo+=dt*rate
    if(solo>14.74&&active&&((beat&&power>.092)||(s.energy>.11&&solo>16.1))){
      enter()
    }
    s.age+=dt*rate
    if(!manual&&!closing&&rest>1.12&&s.age<23){closing=true;exit=s.age}
    const fade=closing?1-ramp(exit,exit+1.9,s.age):1
    s.trio=ramp(.0,3.18,s.age)*(1-ramp(21.35,24.9,s.age))*fade
    s.orbit=tau*ramp(4.42,19.31,s.age)
    s.bloom=(bell(s.age-8,.94)+.92*bell(s.age-16,1.08)+.53*bell(s.age-1.58,1.2))*fade
    s.push=motion*(.32*s.flash+.44*s.bloom+.34*s.accent)
    if(closing&&fade===0){s.age=30;closing=false;solo=0}
    return s
  }
  return {step,cross,state}
}

const handoff=1.07
// 群舞的两翼交替呼应领舞。共用乐句的时长和重拍，各自保留完整的舞步。
const responses={turn:'leap',leap:'turn',step:'glide',glide:'step',hands:'flower',spin:'step'}
function capture(c,t,side){
  const reply=side!==0&&side===(Math.floor(c.start/4)%2?1:-1)
  const frames=clips[reply&&responses[c.key]||c.key]
  const arrival=c.start===0?0:handoff
  const span=c.start===0?c.duration+1.15:c.duration-arrival
  const x=clamp((t-c.start-arrival)/span)*(frames.length-1)
  const i=Math.min(x|0,frames.length-2)
  const a=frames[i],b=frames[i+1]
  const joint=n=>v().fromArray(a,3*n).lerp(v().fromArray(b,3*n),x-i).multiplyScalar(.001)
  const bones=Array.from({length:18},(_,i)=>joint(i))
  const lo=frames[Math.max(0,i-4)],hi=frames[Math.min(frames.length-1,i+4)]
  const angle=p=>Math.atan2(p[11],p[9])
  const turn=angle(hi)-angle(lo)
  return {bones,speed:Math.tanh(1.7*Math.sin(turn*.5))}
}
function orientation(x,y){
  const z=v().crossVectors(x,y).normalize()
  return new T.Matrix4().makeBasis(x.clone().normalize(),v().crossVectors(z,x).normalize(),z)
}
function interpolate(a,b,f){
  if(f>=1)return b
  if(f<=0)return a
  const q=new T.Quaternion()
  const up=v(0,1,0)
  const left=a.bones[3],right=b.bones[3]
  const yaw=Math.atan2(left.z*right.x-left.x*right.z,left.x*right.x+left.z*right.z)
  const bones=b.bones.map((p,i)=>{
    const old=a.bones[i]
    if(!i)return old.lerp(p,f)
    p.applyAxisAngle(up,-yaw)
    const rot=new T.Quaternion().setFromUnitVectors(old.normalize(),p.normalize())
    return old.applyQuaternion(q.identity().slerp(rot,f)).applyAxisAngle(up,yaw*f)
  })
  return {bones,speed:mix(a.speed,b.speed,f)}
}
export function stance(s,index,span){
  const side=[0,-1,1][index]
  const {age,trio,groove}=s
  const k=1-s.quietMotion
  const enter=side===1?.68:0
  const visible=side?ramp(.09+enter,3.24+enter,age)*(1-ramp(21.15+enter,24+enter,age))*clamp(trio*2.3):1
  const mirror=side===1?-1:1
  const lag=side?(side===1?1.34:.65)*(1.-.59*groove)*(1-bell(age-16,2)):0
  const t=s.count-lag
  const current=capture(s.current,t,side)
  const blend=ramp(0,handoff,t-s.current.start)
  const action=s.previous&&blend<1?interpolate(capture(s.previous,Math.min(t,s.current.start),side),current,blend):current
  const b=action.bones
  const theta=s.orbit+side*tau/3
  const drive=trio*k*(1.-.15*groove)
  const sweep=mix(side*span*.876,span*Math.sin(theta),drive)
  const depth=mix(side?-1.25:.06,1.12*Math.cos(theta)-.59,drive)
  const spin=action.speed*mirror
  const speed=Math.abs(spin)
  const yaw=-.36*side+.229*Math.sin(t*.37)+.29*drive*Math.cos(theta)
  const swing=.097*Math.sin(t*.766-.22)
  const x=sweep+.63*b[0].x*mirror+swing+side*(1-visible)*.38
  const z=depth+.63*b[0].z+(.326*Math.sin(.63*t-.31)+.095*s.push)*k*(1-.74*trio)
  const down=.5+.5*Math.cos(t*tau)
  const height=b[0].y-k*(.019*s.accent+groove*(.042*down+.016*s.accent))
  const origin=v(x,height,z)
  const world=new T.Matrix4().makeRotationY(yaw).scale(v(mirror,1,1))
  for(let i=1;i<b.length;i++)b[i].transformDirection(world)
  const hip=orientation(b[1],v(0,1,0).lerp(b[2],.36)).setPosition(origin)
  const chest=orientation(b[3],b[2]).setPosition(origin)
  const neck=v(0,.552,0).applyMatrix4(chest)
  const head=orientation(b[4],v().crossVectors(b[5],b[4]).multiplyScalar(mirror)).setPosition(neck)
  const hands=[],feet=[]
  for(const dir of [-1,1]){
    const i=dir===1?12:6
    const shoulder=v(dir*.158,.468,0).applyMatrix4(chest)
    const elbow=shoulder.clone().addScaledVector(b[i],.282)
    const wrist=elbow.clone().addScaledVector(b[i+1],.26)
    const aim=b[i+2].lerp(b[i+1],.25).normalize()
    const palm=v().crossVectors(aim,b[i]).normalize()
    hands.push(shoulder,elbow,wrist,aim,palm)
    const thigh=v(dir*.081,0,0).applyMatrix4(hip)
    const knee=thigh.clone().addScaledVector(b[i+3],.431)
    const ankle=knee.clone().addScaledVector(b[i+4],.422)
    const toe=ankle.clone().addScaledVector(b[i+5],.148)
    feet.push(thigh,knee,ankle,toe)
  }
  const floor=Math.min(...[2,3,6,7].map(i=>feet[i].y-.028))
  const shift=Math.max(0,-floor)
  hip.elements[13]+=shift
  chest.elements[13]+=shift
  head.elements[13]+=shift
  for(let i=0;i<10;i++)if(i%5<3)hands[i].y+=shift
  for(const p of feet)p.y+=shift
  const palms=[2,7].map(j=>hands[j].clone().addScaledVector(hands[j+1],.115))
  return {hip,chest,head,hands,feet,palms,x,z,visible,leap:clamp(floor,0,.43),speed,
    sway:swing*6,trail:.084*Math.sin(.58*t)+spin*.47,phase:t,mirror}
}

// 预读即将抬起的手势，提前为腾身和指尖上方的水花留出空间。
export function headroom(s,poses,span,yaw,center){
  const angle=yaw+.117*Math.sin(.27*s.time)
  let limit=1
  function reserve(x,y,z){
    const depth=5.3+Math.sin(angle)*x-Math.cos(angle)*z
    limit=Math.min(limit,.438*depth/(5.3*Math.max(.02,y-center)))
  }
  for(let i=0;i<poses.length;i++){
    if(poses[i].visible<.15)continue
    for(const lead of [0,.24,.52]){
      const p=lead?stance({...s,count:s.count+lead},i,span):poses[i]
      const m=p.head.elements
      reserve(m[12],m[13]+.267,m[14])
      for(const j of [2,7]){
        const pt=p.hands[j].clone().addScaledVector(p.hands[j+1],.126)
        reserve(pt.x,pt.y+.05,pt.z)
      }
    }
  }
  return limit
}
