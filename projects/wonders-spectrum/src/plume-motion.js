import {clamp} from './stage.js'

function ramp(x,a,b){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
const follow=(value,target,dt,rate)=>value+(target-value)*(-Math.expm1(-dt*rate))

// 每次起音都给对应羽眼一个独立的亮度峰值。持续音控制瞳孔，余辉比音头消退得慢。
export function plumeMotion(ctx){
  const {u}=ctx
  const eyes=new Float32Array(64),hits=new Float32Array(64),last=new Float32Array(64)
  u.iris={value:eyes}
  u.glints={value:hits}
  for(const name of ['lift','spread','bloomAge','display','beatLift'])u[name]={value:0}
  let revision=-1,accents=0,beatLift=0,lift=0,spread=0,pose=0,display=0,cooldown=0
  function frame(s,a,dt){
    if(a.revision!==revision){
      last.fill(0);eyes.fill(0);hits.fill(0)
      revision=a.revision
      accents=beatLift=cooldown=0
    }
    const active=s.playing&&u.motion.value>.24
    const beat=60/(a.bpm||108)
    const spectrum=u.levels.value
    let energy=0
    for(let i=0;i<64;i++){
      const v=clamp(spectrum[i])
      const impact=Math.max(0,v-last[i])
      last[i]=v
      hits[i]=Math.max(hits[i]*Math.exp(-dt*6.6),clamp(impact*2.6))
      eyes[i]=follow(eyes[i],v,dt,v>eyes[i]?31:8.5)
      energy+=eyes[i]/64
    }
    cooldown-=dt
    accents*=Math.exp(-dt*(active?.65:2.5))
    if(active&&cooldown<=0&&(s.beat||a.beats[0]<.065&&s.kick>.24)){
      accents=clamp(accents+.072+.116*s.kick+.11*s.bass)
      cooldown=beat*.43
    }
    beatLift=follow(beatLift,accents,dt,3.6)
    const volume=clamp(.78*s.charge+.79*energy)
    // 按歌曲时间定位蓄势与盛放，拖动进度条和切回主题都能接上当前乐句。
    let ahead=Infinity,since=Infinity
    if(active&&a.crescendos?.length){
      for(const peak of a.crescendos){
        const gap=peak.time-a.position
        if(gap>.42){ahead=gap;break}
        since=-gap
      }
    }
    const manual=s.age<5.75
    const age=manual?s.age-.62:since
    const buildup=Math.min(10,beat*16)
    const approach=ramp(ahead,buildup+.42,.42)
    const relax=ramp(age,1.65,4.68)
    const build=Math.max(approach,1-relax)
    const push=active?clamp(.67*beatLift+.54*volume):0
    const pulse=active?clamp(.64*s.kick+.36*s.attack):0
    const quiet=1-ramp(age,2.22,4.74)*ramp(age,7.91,4.74)
    const ready=clamp(build*(.79+.27*push)+.245*push*quiet)
    const target=clamp(.064+quiet*(.09*push+.022*pulse)+build*(.155+.057*push))
    const rate=manual?6.9:active?2.25:1.75
    lift=follow(lift,ready,dt,rate)
    spread=follow(spread,target,dt,manual?7.3:3.05)
    pose=follow(pose,ramp(ready,.04,.86),dt,manual?6.56:1.92)
    // 大开屏保留给重拍，随后数拍渐次归拢。
    const bloom=ramp(age,-.36,.015)*(1-ramp(age,1.47,4.17))
    display=follow(display,bloom,dt,bloom>display?45:6.2)
    u.bloomAge.value=Number.isFinite(age)?age:20
    u.display.value=display
    u.beatLift.value=pulse
    u.spread.value=spread
    u.lift.value=lift
    const front=Math.max(pose,display)
    const narrow=ramp(s.aspect,1.41,.59)
    ctx.orbit(s,10.96+1.65*front+.22*display-.21*s.bass,
      (1-front)*(1.02-.14*narrow)+(.084+.037*front)*Math.sin(s.time*.34),
      .23-front*.152+.019*Math.cos(s.time*.41),
      [0,-1.83*(1-front),-(2.55+.46*narrow)*(1-front)],.74,1.22+.38*front)
  }
  return {timeline:true,frame}
}
