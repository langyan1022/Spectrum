import {T,TAU,clamp} from './stage.js'

export function smooth(a,b,v){
  const t=clamp((v-a)/(b-a))
  return t*t*(3-2*t)
}
const follow=(dt,speed)=>-Math.expm1(-dt*speed)
const gauss=(x,w)=>Math.exp(-((x/w)**2))

// 在远处转向，借助下一次重拍起跳，越过近景后换向继续奔跑。
export function foxMotion({u,orbit}){
  const v={clock:0,run:0,step:0,side:1,angle:.38,speed:0,thrust:0,
    origin:new T.Vector3(),rotation:new T.Quaternion(),bend:0,arc:0,glide:0,land:0}
  const rotation=new T.Euler(0,0,0,'YXZ')
  let revision=-1,position=-1,pace=1.6,elapsed=60,timing=null,priorAngle=v.angle
  let lastBeat=-2,spacing=.58,warm=0,manual=false,sign=-1,lastPeak=null,swoop=0
  const view=[0,2.66,0]
  function trigger(){
    if(elapsed<4.68)return
    manual=true
    sign=v.side
    swoop=.5+.5*Math.sin(v.clock*.87)
    elapsed=0
    timing=null
  }
  function update(s,a,dt){
    const flow=s.dt,playing=s.playing&&u.motion.value>.24
    if(revision!==a.revision||position>a.position+.15||a.position>position+.83){
      revision=a.revision
      if(a.playing||!manual){timing=null;manual=false;elapsed=60}
      lastPeak=null
      if(!a.playing)warm=0
    }
    position=a.position
    v.clock+=flow
    const c=v.clock
    if(playing&&s.beat&&c-lastBeat>.29){
      const gap=c-lastBeat
      if(gap<.91)spacing+=(gap-spacing)*.22
      lastBeat=c
    }
    if(timing&&!playing){manual=true;timing=null}
    if(!manual&&playing&&a.crescendos?.length){
      const peak=a.crescendos.find(p=>p.time>=a.position-3.32&&p.time<a.position+2.44)
      if(peak&&peak.time!==lastPeak&&elapsed>4.92){
        timing=peak;lastPeak=peak.time;sign=v.side;elapsed=0
        swoop=(a.crescendos.indexOf(peak)%2)*peak.power
      }
    }
    if(timing&&playing)elapsed=a.position-timing.time+2.44
    else elapsed+=dt
    if(elapsed>5.76){manual=false;timing=null}
    const t=elapsed-2.44
    if(t>=.52)v.side=-sign
    const h=(a,b)=>smooth(a,b,t)
    const travel=h(-2.44,-.78)*(1-h(1.43,3.31))
    const spring=h(-.76,-.08)*(1-h(.14,1.29))
    const landing=gauss(t-1.26,.177)
    const gather=gauss(t+.787,.222)
    const charge=h(-2.16,-.98)*(1-h(-.87,.24))
    const close=h(-.88,.56)*(1-h(.75,2.58))
    const sprint=playing?1:0
    warm+=(sprint-warm)*follow(dt,playing?1.56:2.13)
    v.run=Math.max(warm,travel)
    v.thrust+=(Math.max(s.kick,s.attack*.58)-v.thrust)*follow(dt,13)
    const bpm=a.bpm||60/spacing
    const stride=.5+.32*Math.sin(1.55*c)+.18*Math.sin(c*.781-.62)
    const rate=clamp(.75+.41*bpm/60+.62*s.charge+.47*charge-.51*stride,1.08,2.66)
    pace+=(rate-pace)*follow(dt,3.5)
    v.speed=(pace+.22*v.thrust)*v.run
    v.step+=flow*v.speed*(1-.82*spring)
    v.bound=stride*v.run*(1-travel)
    const air=smooth(.5,.73,v.step%1)*(1-smooth(.74,1,v.step%1))
    v.skip=(.09+.38*v.bound+.17*s.surge)*v.run*air*(1-travel)
    v.arc=spring
    v.glide=h(-.72,-.19)*(1-h(.66,1.29))
    v.land=landing;v.gather=gather
    v.stretch=h(-.75,-.32)*(1-h(.07,.98))
    v.phase=t
    v.heat=travel
    v.near=close
    const change=h(-.26-.31*swoop,1.47-.21*swoop)
    const turn=1-2*change
    const wander=.33+.232*Math.sin(.77*c)+.135*Math.sin(.47*c+.8)
    const away=h(-2.44,-1.83)*(1-h(-1.62,-.92))
    const yaw=sign*turn*(Math.PI*.5-wander-.44*charge-.31*spring+.63*away)
    const target=Math.PI*.5-yaw
    v.angle+=(target-v.angle)*follow(dt,9)
    v.bend+=(clamp((v.angle-priorAngle)/Math.max(.003,dt),-2.74,2.74)-v.bend)*follow(dt,8.2)
    priorAngle=v.angle
    const direction=sign*turn
    const x=direction*(-1.78+v.run*(1.3*Math.cos(c*1.24)+.68*Math.sin(c*.51)))+
      sign*(3.9*charge-1.1*close+1.16*spring+1.68*swoop*(close-spring))
    const z=1.02+v.run*(1.03*Math.sin(c*.88-.5)-.87*Math.sin(c*.36))-5.21*charge+(3.04+1.07*swoop)*close
    const arc=clamp((t+.75)/2.02)
    const altitude=(2.68-.72*swoop)*4*arc*(1-arc)
    v.origin.x+=(x-v.origin.x)*follow(dt,6.8)
    v.origin.y=altitude+v.skip
    v.origin.z+=(z-v.origin.z)*follow(dt,7.8)
    const pitch=-.38*gauss(t+.46,.42)+.23*gauss(t-.98,.36)+.119*v.bound*Math.sin(TAU*(v.step-.74))
    rotation.set((.101+.055*swoop)*v.bend,v.angle,pitch)
    v.rotation.setFromEuler(rotation)
    const narrow=1-smooth(.65,1.56,s.aspect)
    view[0]=.24*v.origin.x-.28*direction*narrow
    view[1]=3.21+.69*altitude+.07*close+.16*(1-v.run)-.12*landing+.12*v.skip
    view[2]=.27*v.origin.z
    orbit(s,13.46+.99*close+.63*spring+.26*Math.cos(c*.42),
      .048*Math.sin(c*.38),.084+.053*Math.sin(c*.62)-.112*spring,view,.82,1.15+.084*travel)
    return v
  }
  return {trigger,update}
}
