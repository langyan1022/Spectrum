import {T,clamp} from './stage.js'
import {tiger} from './guardians/tiger.js'
import {firmament} from './guardians/sky.js'
import {dragon} from './guardians/dragon.js'
import {bird} from './guardians/bird.js'
import {turtle} from './guardians/turtle.js'
import {tides} from './guardians/tides.js'
import {mansions} from './guardians/mansions.js'

const cue=2.42
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const {sin,cos,atan2}=Math

// 从音乐分析结果提前选一段弧线。利用加减速安排迎面腾跃，途中换歌或手动触发也不改变位置。
function approach(){
  let until=0,goal=0
  const turn=2*Math.PI
  return (s,a,angle,t,rate,drive)=>{
    let ahead=.43-t
    if(ahead<=0&&a.playing){
      const next=a.crescendos?.find(e=>e.time>a.position+cue)
      if(next)ahead=next.time-a.position+.43
    }
    if(ahead<=0||ahead>6.45||rate<.48){
      until=0
      return drive
    }
    const span=ahead*rate
    if(!until||Math.abs(until-ahead)>.23){
      const heading=.47+.24*sin(1.95*s.number)
      goal=heading+turn*Math.round((angle+(.75+.22*s.charge)*span-heading)/turn)
      if(goal<angle+.21*span)goal+=turn
      // 当下一个正面方向太远，保留侧扑，避免临近拍点突然疾转。
      goal=Math.min(goal,angle+1.37*span)
    }
    until=ahead
    const plan=clamp((goal-angle)/span,.36,1.45)
    const weight=ease(ahead/.53)*(.63+.33*ease((5.1-ahead)/3.))
    return drive+(plan-drive)*weight
  }
}

function frameCamera(ctx,s,hud,tall,release,orbit){
  const h=innerHeight,w=innerWidth
  const top=h<=520?41:w<=650?51:41+clamp(h*.032,16,40)
  const bottom=h<=520?68:w<=650?144:97+clamp(.037*h,20,52)
  const reserved=hud*(top+bottom)/h
  const offset=hud*.5*(bottom-top)/h
  ctx.camera.setViewOffset(w,h,0,offset*h,w,h)
  const fit=.918/Math.max(.59,1-reserved)
  const d=24.8*Math.max(1,fit*(1+tall*.91),(1.42-.405*tall)/s.aspect)
  ctx.orbit(s,d*(1+.047*release),.074*sin(.57*orbit),.052+.021*cos(orbit*.42),[0,.44,0],.5,0)
  return 1-reserved
}

export async function buildWorld(ctx){
  const {u}=ctx
  u.birth={value:0}
  u.skyHeight={value:1}
  u.moonPos={value:new T.Vector3(0,1.16,-12)}
  u.voices={value:new T.Vector4()}
  for(const key of ['pull','release','flash','tall','sincePeak','travel'])u[key]={value:0}
  firmament(ctx)
  const chart=mansions(ctx)
  const run=tiger(ctx)
  const align=approach()
  const swim=dragon(ctx)
  const fly=bird(ctx)
  const dive=turtle(ctx)
  const cast={cat:new T.Vector3(),shell:new T.Vector3(),origins:Array.from({length:4},()=>new T.Vector3())}
  const sea=tides(ctx,cast)
  let hud=1,current=.12,trackAngle=.24,velocity=.39
  return {
    cue,
    trigger:sea.launch,
    frame(s,a,dt){
      const voices=u.voices.value,levels=u.levels.value
      for(let i=0;i<4;i++){
        let total=0
        for(let j=0;j<16;j++)total+=levels[16*i+j]**2
        const v=voices.getComponent(i),goal=Math.sqrt(total/16)
        voices.setComponent(i,v+(goal-v)*-Math.expm1(-dt*(v<goal?10:4)))
      }
      const t=u.sincePeak.value=s.age-cue
      const pull=u.pull.value=ease(s.age/cue)*(1-ease((t+.06)/.42))
      const release=u.release.value=ease(t/.54)*(1-ease((t-.56)/2.85))
      u.flash.value=Math.exp(-((t-.12)**2)/.057)
      const tall=u.tall.value=ease((1.38-s.aspect)/.86)
      const hidden=document.body.matches('.clean,.idle')
      hud+=((hidden?0:1)-hud)*-Math.expm1(-dt*6)
      const travel=u.travel.value+=s.dt*(.27+.63*s.charge+.22*s.kick+.32*pull+.71*release)*(.09+.91*ease((u.birth.value-3.3)/1.5))
      u.birth.value=Math.min(6,u.birth.value+dt*(1+.29*s.charge+.19*s.kick))
      if(u.motion.value<.22)u.birth.value=6
      const orbit=travel*.52
      const swing=ease((u.birth.value-2.1)/2.6)*(1-.83*pull)
      u.moonPos.value.set(1.96*swing*sin(orbit),1.16+.44*swing*sin(2*orbit),-12+2.18*swing*cos(orbit)+1.1*release)
      chart(frameCamera(ctx,s,hud,tall,release,travel))
      const drive=.194+.37*s.charge+.21*voices.y+.15*s.kick+.27*pull+.46*release
      const pace=align(s,a,trackAngle,t,u.motion.value,drive)
      velocity+=(pace-velocity)*-Math.expm1(-s.dt*3.8)
      trackAngle+=s.dt*velocity*ease((u.birth.value-3.07)/1.25)
      const angle=trackAngle-.19*sin(trackAngle-.4),width=11.92-5.65*tall
      const track=width*.84,depth=9.42-1.18*tall
      cast.cat.set(track*cos(angle)-.16*width,-5.42-.74*tall,-2.86+depth*sin(angle))
      // 玄武随低音划水，与虎步不同速。相遇时潜入水下，再从白虎身后浮起。
      current+=s.dt*ease((u.birth.value-3.1)/1.5)*(.162+.264*voices.x+.145*release)*(.94+.21*cos(s.path*2.2))
      const swimAngle=current-.28*sin(current)
      cast.shell.set(-.78*width*cos(swimAngle),-5.16-.74*tall+.19*sin(s.path*1.31)+.27*voices.x+.48*pull,
        -3.28+6.36*sin(swimAngle))
      cast.shell.y-=6.31*ease((8.25-2.62*tall-cast.shell.distanceTo(cast.cat))/(5.55-1.84*tall))
      cast.swim=atan2(.78*width*sin(swimAngle),6.36*cos(swimAngle))
      cast.pace=atan2(-track*sin(angle),depth*cos(angle))
      cast.curve=track*depth/Math.hypot(track*sin(angle),depth*cos(angle))**3
      Object.assign(cast,{travel,tall,pull,release})
      run(cast,s)
      swim(cast,s)
      fly(cast,s)
      dive(cast,s)
      sea.frame(t)
    }
  }
}
