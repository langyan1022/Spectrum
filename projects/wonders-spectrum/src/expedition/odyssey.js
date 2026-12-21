import {v,mix,ease,windowed,gauss,place,point,clamp} from './space.js'
import {earth,engines} from './earth.js'
import {gasGiant} from './jupiter.js'
import {connections} from './relay.js'
import {skyLift} from './elevator.js'
import {satellite} from './luna.js'
import {orbitalStation} from './navigator.js'
import {reactor} from './power.js'

// 只改变三处强拍在时间轴上的位置。所有镜位、行星和碎片都依据同一条分段函数定位。
// 无合适强拍时保留这一段的时长比例，适用于短曲、长混音和跳转。
export function scoreTime(a){
  const duration=a.duration||1
  const peaks=a.crescendos||[]
  const anchors=[[0,0]]
  for(const [lo,mark,hi] of [[.21,.32,.414],[.45,.55,.651],[.71,.813,.875]]){
    let best=mark,max=-Infinity
    for(const events of [peaks,a.accents||[]]){
      for(const event of events){
        const f=event.time/duration
        const score=event.power-2.4*Math.abs(f-mark)
        if(f>=lo&&f<=hi&&score>max){max=score;best=f}
      }
      if(max>-Infinity)break
    }
    anchors.push([best,mark])
  }
  anchors.push([1,1])
  const u=clamp(a.position/duration)
  for(let i=1;i<anchors.length;i++){
    const [b,y]=anchors[i],[c,x]=anchors[i-1]
    if(u<=b)return mix(x,y,(u-c)/(b-c))
  }
  return 1
}
export function voyage(ctx){
  const planet=earth(ctx),fire=engines(ctx,planet),send=connections(ctx,planet)
  const giant=gasGiant(ctx),lift=skyLift(ctx,true),moon=satellite(ctx)
  const core=reactor(ctx),ship=orbitalStation(ctx)
  const {u}=ctx
  const trail=ctx.points(155000,point+`
    uniform vec3 home;
    uniform float away;
    void main(){
      float u=fract(aSeed.x+.192*jetSpeed*(.73+.33*aSeed.z));
      float theta=TAU*aSeed.y+.76*sin(5.*u-travel);
      float r=(.94+u*1.09)*(1.+.28*sin(theta*3.+u*12.-time))*aSeed.z;
      vec3 dir=normalize(vec3(.787,-.463,1.));
      vec3 crosswind=safeAxis(dir);
      vec3 p=home+dir*(.69+u*22.)+r*(crosswind*sin(theta)+cross(dir,crosswind)*cos(theta));
      p.y-=.65*sin(4.*u);
      vec3 c=mix(electric,vec3(.086,.91,1.54),pow(aSeed.y,3.));
      emit(p,c*away*(.18+.32*level(aSeed.y*64.))*pow(1.-u,2.),1.51+.97*aSeed.w);
    }`,{extra:{home:{value:planet.root.position},away:{value:0}},seed:502,order:9})
  return ({s,a,t,portrait:h})=>{
    const f=scoreTime(a)
    const part=(x,y)=>ease(x,y,f)
    const cut=(a,b,c,d)=>windowed(a,b,c,d,f)
    const sceneClock=clamp(a.duration||55,36,77)
    const sync=peak=>(f-peak)*sceneClock
    const manual=windowed(-2.42,-.04,.32,1.64,t)
    const beats=[.32,.55,.813].map(sync)
    const energy=Math.max(manual,...beats.map(t=>windowed(-.03,.28,.67,2.04,t)))
    const rise=Math.max(manual,...beats.map(t=>windowed(-1.96,-.21,.03,.61,t)))
    u.hit.value=Math.max(gauss(t,.17),...beats.map(t=>gauss(t-.09,.144)))
    u.burst.value=energy;u.rise.value=rise
    const wake=part(.025,.154)
    const network=cut(.044,.139,.172,.22)
    const motor=cut(.137,.214,.245,.291)
    const ignition=cut(.153,.185,.222,.252)
    const boarding=cut(.239,.278,.343,.378)
    const meeting=cut(.346,.377,.406,.451)
    const climb=part(.283,.337)
    const surface=cut(.15,.197,.282,.333)
    const approach=cut(.362,.454,.548,.612)
    const transit=cut(.395,.469,.63,.691)
    const gas=cut(.637,.732,.855,.931)
    const exit=part(.841,.996)
    const comet=part(.824,.934)
    const x=(-4.4+3.42*h)*approach+(-5.38+3.91*h)*gas+1.86*boarding-3.82*exit
    const y=-(.71+3.29*h)*approach-(1.19+3.48*h)*gas-1.43*boarding-17.14*surface+2.11*exit
    const z=-.68-3.56*approach-13.8*surface-2.31*boarding-6.87*exit
    const r=3.53+.39*Math.sin(Math.PI*part(0,.249))+12.79*surface-1.28*approach-
      1.46*gas-1.86*exit-.91*transit*(1-approach)
    place(planet.root,x,y,z,r)
    planet.root.rotation.set(.37+.168*Math.sin(f*9.)-.83*surface,-2.2+f*5.11+.094*Math.sin(s.path*.43),
      -.31+.31*Math.sin(f*7.),'ZXY')
    u.sunlight.value.set(-.87+.62*gas,.48,-.27+.83*wake-.29*approach).normalize()
    planet.u.awake.value=.07+.9*wake
    planet.u.shadow.value=.31+.64*wake-.46*network
    planet.u.clouds.value=.68-.41*network
    u.sunpos.value.set(-.33-.21*wake+.89*boarding,.13+.138*wake+.09*exit)
    u.flare.value=.91-.56*transit+.72*gas-.67*exit
    u.dim.value=1-.46*gauss(sync(.813)+.24,.2)
    u.band.value=.17+.42*transit+1.23*exit
    u.drift.value=f*6.7
    u.overcast.value=.51*surface*(1-ignition)
    u.dim.value*=1-.59*surface
    u.warp.value=.32+.68*Math.max(boarding,comet,gas)
    send(wake,network)
    fire(.23*manual+motor*(1-.92*surface)+cut(.771,.816,.97,1.)*.95,energy+.38*s.charge+comet,comet)
    place(core.root,0,-1.97-4.07*(1-ignition),0,.356*ignition)
    core.root.rotation.set(.21,.68+part(.167,.249)*1.37,.018,'ZXY')
    if(core.root.visible)core.run(s,ignition,.84*part(.191,.236),ignition)
    lift(s,climb,rise+.41*energy,boarding)
    // 出云后掠过停泊站，月地连线逐渐转入视野。
    const passage=part(.351,.443)
    place(ship.root,(passage-.54)*(8.2-5.1*h),.48-.53*passage,1.6,
      (.281+.059*passage)*meeting)
    if(ship.root.visible){
      ship.root.rotation.set(.176,-.39-.58*passage,.37-.17*passage+h*.56,'ZXY')
      ship.run(s,rise,.51*passage,meeting)
    }
    const life=cut(.37,.449,.642,.702)
    moon(planet,2.76-2.61*h+5.61*(1-approach),.42+2.66*h,-.19-3.35*(1-approach),
      (.016+3.49*part(.371,.536))*life,sync(.55),life)
    giant(planet,8.14-5.88*h+18.*(1.-gas),1.11+4.92*h,-5.42,
      (8.24-2.74*h)*gas,gas,sync(.813),energy)
    trail.visible=comet>.002
    trail.material.uniforms.away.value=comet
    return {d:13.57+1.01*transit-3.36*surface+1.79*gas+1.65*exit+.63*energy,
      pitch:.057+.086*Math.sin(f*11.),yaw:.12*Math.sin(f*19.)+.061*Math.sin(.24*s.path),
      fit:1.087+(.24-.58*h)*Math.max(gas,transit),drag:.41}
  }
}
