import {clamp,T} from './stage.js'

const mix=(a,b,t)=>a+(b-a)*t
const ease=(a,b,x)=>{
  const f=clamp((x-a)/(b-a))
  return f*f*(3-2*f)
}
const chase=(a,b,dt,k)=>mix(a,b,-Math.expm1(-dt*k))

export const passage=`
  uniform float aperture,prelude,journey,sunrise,curtain,accent,impulse,flightSide;
  float crestLight(float start,float width){return bell((journey-start)/width);}
  float day(){return ramp(.52,3.1,journey);}
  float stroke(float path){return bell((fract(bar*.25-.14*path)-.47)/.13);}
  vec3 hinge(vec3 p,float side){
    vec2 pin=vec2(2.84*side,.0);
    p.xz=pin+rot(side*1.657*aperture)*(p.xz-pin);
    return p;
  }
`

// 由曲目时间定位开门的重拍。抵达云端后，借前景的云层回到门前。
function route(peaks,now,beat){
  let prior=-1
  for(let i=0;i<peaks.length;i++){
    if(peaks[i].time>now)break
    prior=i
  }
  const last=peaks[prior],next=peaks[prior+1]
  if(last){
    const gap=next?next.time-last.time:Infinity
    const duration=clamp(gap*.64,3.42,10.95)
    const elapsed=(now-last.time)*10.95/duration
    if(elapsed<10.95)return {t:elapsed,build:1,index:prior}
  }
  if(!next)return {t:-20,build:0,index:0}
  const to=next.time-now
  const lead=Math.min(next.lead,beat*16,last?.time?Math.max(1,(next.time-last.time)*.36):10)
  return {t:-to,build:ease(lead,.25,to),index:prior+1}
}

export function flyThrough(ctx){
  const {u,camera}=ctx
  for(const key of ['aperture','prelude','journey','sunrise','curtain','accent','impulse','flightSide']){
    u[key]={value:0}
  }
  let manual=Infinity,sequence=0,revision=-1,beatLift=0,lastHit=-1,entrance=0
  let progress=-20,opening=0,power=0,remembered=0,side=1,enteredAt=0
  const aim=new T.Vector3()
  function trigger(){
    if(manual<10.95||progress>-.48&&progress<9.5)return
    manual=-1.65
    sequence++
  }
  function frame(s,a,dt){
    const active=s.playing&&u.motion.value>.24
    const first=revision<0
    const seek=a.revision!==revision&&!first
    if(first||seek){
      revision=a.revision
      enteredAt=first?a.position:0
      beatLift=entrance=power=opening=0
      manual=Infinity
      progress=-20
      lastHit=-1
    }
    const beat=60/(a.bpm||98)
    beatLift*=Math.exp(-dt*(active?1.85:5.2))
    if(active&&(s.beat||s.kick>.39&&a.beats[0]<.071)&&s.time-lastHit>beat*.4){
      beatLift=clamp(beatLift+.36+.49*s.kick+.14*s.mid)
      lastHit=s.time
    }
    power=chase(power,active?clamp(.65*s.charge+.38*beatLift+.27*s.bass):0,dt,4.4)
    const peaks=a.crescendos||[]
    let t=-20,build=0
    if(a.position<remembered-.16)enteredAt=0
    const held=!active&&manual>=10.95&&progress>-.54&&progress<9.47&&Math.abs(a.position-remembered)<.18
    if(manual<10.95){
      manual+=dt
      t=manual;build=ease(-1.65,-.39,t)
      side=sequence%2?1:-1
      if(t>=9.47)enteredAt=a.position
    }else if((active||seek&&u.motion.value>.24)&&peaks.length){
      const pose=route(peaks,a.position,beat)
      if(peaks[pose.index].time>=enteredAt-.1){
        t=pose.t;build=pose.build;side=pose.index%2?-1:1
      }
    }else if(active){
      build=clamp((power-.28)*1.09+.14*beatLift)
    }else if(held){
      // 飞行中暂停可以停下来观察殿宇，重新播放时仍跟随原乐句。
      t=progress;build=1
    }
    remembered=a.position
    progress=t
    const veil=ease(7.85,9.36,t)*ease(10.95,9.57,t)
    const inside=t>=-.57&&t<9.47
    if(t>=9.47){build=0;opening=0;entrance=0}
    const phase=t>=9.47?-20:t
    const go=(a,b)=>ease(a,b,phase)
    const lock=manual<10.95?1:power
    if(seek)entrance=build*.88
    else if(!held)entrance=chase(entrance,build*(.65+.45*lock),dt,manual<10.95?6.3:2.22)
    const strike=clamp(.63*s.kick+.37*s.attack)
    const slow=clamp(entrance*(.36+.102*beatLift+.031*strike),0,.47)
    if(seek)opening=slow
    else if(!held)opening=chase(opening,slow,dt,slow>opening?5.8:2.35)
    const burst=go(-.58,.045)
    const gate=mix(opening,1,burst)
    const fly=go(-.74,5.46)
    const rise=go(1.54,6.76)
    const drift=go(2.48,9.53)
    const reveal=go(.32,2.58)
    u.prelude.value=entrance
    u.aperture.value=gate
    u.journey.value=phase
    u.sunrise.value=reveal
    u.curtain.value=veil
    u.accent.value=beatLift
    u.impulse.value=strike
    u.flightSide.value=side

    const v=u.look.value,clock=s.time,portrait=clamp((1.38-s.aspect)/.8)
    const orbit=(1-go(-1.65,.37))*(1-burst)
    const front=15.74+Math.cos(.32*clock)*.37-entrance*3.27
    const start=front*Math.max(1,1.32/s.aspect)
    const distance=mix(start,11.6,go(-1.31,-.22))
    const arc=side*drift
    const wide=1-.56*portrait
    const z=distance-51.9*fly-10.7*drift+portrait*rise*16.9
    const azimuth=(.059*Math.sin(.27*clock)+.55*v.x)*orbit
    const elevation=(.026*Math.cos(.38*clock)+.42*v.y)*orbit
    const x=Math.sin(azimuth)*distance+arc*19.2*wide-4.1*side*rise+v.x*rise*18.2
    const y=mix(.72+.19*Math.sin(.47*clock),-1.29,go(-2.91,.15))+
      Math.sin(elevation)*distance+rise*(16.1+8.32*drift+v.y*9.1)+.12*s.mid*reveal
    camera.position.set(x,y,z+(Math.cos(azimuth)*Math.cos(elevation)-1)*distance)
    const target=mix(.62,-.52,go(-3.,.56))
    aim.set(-.61*arc,target+go(.33,3.13)*4.7+rise*10.5,-go(-.27,2.49)*77.-rise*34.)
    camera.lookAt(aim)
    camera.rotateZ(-side*.043*Math.sin(fly*Math.PI)+.036*arc)
    camera.fov=49+8.45*go(-.52,1.37)-5.8*go(2.44,6.08)+portrait*rise*7.2
    camera.updateMatrixWorld()
    return {gate:z>-8.3,city:inside&&phase>-.32}
  }
  return {frame,trigger}
}
