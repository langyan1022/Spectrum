import {T,clamp} from './stage.js'

const smooth=(lo,hi,x)=>T.MathUtils.smoothstep(x,lo,hi)
const follow=(rate,dt)=>-Math.expm1(-rate*dt)
export const passage=5.4, spacing=203

// 摄影机与第一排的距离。经过镜头时保持速度连续，队尾通过后，下一队已在远方。
function approach(left,span){
  const t=clamp(left/Math.max(2,span))
  return 14.8+57.2*Math.pow(t,1.45)-6.8*Math.exp(-3.78*left)
}
function crossing(elapsed){
  const p=clamp(elapsed/passage)
  return 8-139*p*(1+.83*p*(1-p))
}

export function charge({camera,u}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  for(const key of ['drive','rush','travel','runPhase','wind','throb'])u[key]={value:0}
  const view={front:72,wave:0,drive:0,rush:0,travel:0,runPhase:0,wind:0,throb:0}
  let list,peaks=[],revision=-1,elapsed=0,energy=0,beat=0,tempo=0,clock=0
  let live=0,pass=-1,manual=-1,launch=0,serial=0,wait=0
  let free=false,catchup=0
  let prior=-1,lastHit=-2,step=.55
  const target=new T.Vector3()
  function trigger(){
    if(pass>=0&&pass<passage)return
    if(manual>0){
      launch=view.front
      manual=elapsed=Math.min(manual,.46)
      return
    }
    free=true
    launch=Math.max(8,view.front)
    manual=elapsed=clamp(.86+(launch-8)*.044,1.12,3.65)
  }
  function frame(s,a,dt){
    const quiet=reduced.matches
    const {position,playing}=a
    if(revision!==a.revision||position<prior-.2){
      revision=a.revision;prior=-1;manual=pass=-1
      wait=live=catchup=0;lastHit=-2;step=.55;serial=0;free=false
    }
    if(list!==a.crescendos){
      list=a.crescendos;peaks=[]
      for(const peak of list||[]){
        if(!peaks.length||peak.time-peaks.at(-1).time>passage+2.7)peaks.push(peak)
        else if(peak.power>peaks.at(-1).power)peaks[peaks.length-1]=peak
      }
    }
    clock+=dt
    const accent=playing&&(a.attack||a.beats[0]<.072&&s.kick>.34)&&clock-lastHit>.205
    const volume=.5*s.bass+.31*s.mid+.19*s.air
    energy+=(volume-energy)*follow(1.42,dt)
    beat*=Math.exp(-6.3*dt)
    if(accent){
      const delta=clock-lastHit
      if(delta>.25&&delta<1.14)step+=(delta-step)*.25
      lastHit=clock
      beat=Math.max(beat,.39+.37*s.bass+.22*s.air)
    }
    const bpm=a.bpm||60/step
    tempo+=(clamp((bpm-65)/95)-tempo)*follow(1.6,dt)
    const pressure=clamp(.43*s.kick+.55*beat+.1*s.surge)
    view.throb+=(pressure-view.throb)*follow(18,dt)
    const next=peaks.findIndex(e=>e.time>position)
    const previous=peaks[next<0?peaks.length-1:next-1]
    const left=next<0?Infinity:peaks[next].time-position
    const since=previous?position-previous.time:Infinity
    const span=next<0?0:Math.min(18,peaks[next].time-(previous?previous.time+passage:0))
    const downbeat=previous&&since<passage&&playing&&!quiet&&(prior<0||prior<previous.time)
    wait=Math.max(0,wait-dt)
    if(manual>0){
      manual-=dt
      const p=clamp(1-manual/elapsed)
      view.front=8+(launch-8)*(1-p*p*(2-p))
      if(manual<=0)pass=0
    }else if(pass<0&&downbeat&&wait<=0){
      pass=since;free=false
    }else if(pass<0&&playing&&left<=span+.001&&!quiet){
      const aim=approach(left,span)
      const weight=catchup>0?Math.max(.91,4./Math.max(.12,left)):9+14*s.kick
      view.front=prior<0||left<.18?aim:view.front+(aim-view.front)*follow(weight,dt)
      catchup=Math.max(0,catchup-dt)
      live=0
    }else if(pass<0&&playing&&left>span){
      // 很长的前奏和无法预读的音频由实时低频与起音推动。
      if(volume>.045)live+=dt*(.025+.059*volume)+(accent?.028:0)
      if(!quiet&&live>.87&&left>passage+5.5&&accent&&(s.kick>.56||volume>energy+.064)){
        trigger()
      }
      const aim=72-38*clamp(live)
      view.front+=(aim-view.front)*follow(.72,dt)
    }
    if(pass>=0){
      if(!free)pass=since
      view.front=crossing(pass)
      if(pass>=passage){
        if(free)catchup=2.5
        view.front+=spacing;pass=-1;live=0;wait=1;serial++;free=false
      }else if(free)pass+=dt
    }
    if(playing)prior=position
    const approaching=clamp((72-view.front)/58)
    const lift=pass<0?0:smooth(2.66,passage,pass)
    const tension=approaching*(1-lift)
    view.drive=tension
    view.rush=pass<0?1-smooth(8,22,view.front):1-smooth(2.83,passage,pass)
    view.wave=serial
    const {drive,rush,throb}=view
    const speed=.64+.47*drive+.33*rush+.36*energy+.19*tempo+.31*throb
    view.runPhase+=s.dt*speed*1.37
    view.travel+=s.dt*speed*8.85
    view.wind+=s.dt*(1.2+3.5*drive+21*rush+3.6*throb)
    for(const key of ['drive','rush','travel','runPhase','wind','throb'])u[key].value=view[key]
    // 由俯视云海转为贴近马肩的视角，横竖屏均保留左右两条通路。
    const look=u.look.value,narrow=clamp((1.25-s.aspect)/.81)
    const jolt=quiet?0:rush*(.025+throb*.054)
    const distance=pass<0?Math.max(10,view.front):10+lift*(view.front+spacing-10)
    const sway=Math.sin(s.time*.51)
    const height=1.92+11.1*Math.pow(1-drive,1.27)+3.52*lift*(1-lift)
    camera.fov=23.5+9*drive+27*rush+1.05*throb+10*narrow
    camera.zoom*=1-.17*narrow
    camera.position.set(sway*(1.32-drive*1.17)+look.x*3.6+jolt*Math.sin(clock*33.),
      Math.max(.64,height+look.y*(3.2+6*(1-drive)))+.038*Math.sin(6.28*view.runPhase)+jolt*Math.sin(clock*29.),0)
    target.set(1.57*Math.sin(.38*s.time)*(1-drive)-look.x*distance*.28,
      2.05+3.35*(1-drive)+.48*rush-.08*throb+look.y*1.54,-distance-4.5-10.*(1-drive))
    camera.lookAt(target)
    camera.rotateZ(.008*sway+.0018*Math.sin(clock*22.)*rush)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    return view
  }
  return {trigger,frame}
}
