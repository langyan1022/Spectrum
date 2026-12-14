// 将原片中屈膝、换脚与甩袖的时刻放在拍点上，中间保留原有的加减速。
const phrase=(clip,step,...frames)=>({clip,step,frames,length:step*(frames.length-1)})
export const calm=[
  phrase(0,4,219,293,351,415,480,537,594,654,716),
  phrase(1,4,3,53,108,163,213,270),
  phrase(4,4,4,62,128,185,251,309,373,437,491,556,612),
  phrase(5,4,3,55,112,169,223,276,329,383,434),
  phrase(6,4,2,61,122,187,245,303,369,433),
  phrase(0,4,8,78,147,211)
]
// 逐电的整支舞共 134 拍，每拍采样 10 次。所有动作都在同一条连续轨迹上。
export const quick=[phrase(7,134,0,1340)]
export const street=[
  phrase(2,1,5,17,29,41,53,65,78,90,103,115,127,139,154,166,177,188,198,211,225,239,251),
  phrase(3,1,4,18,32,44,54,65,79,93,106,120,133,149,161,173,185,196,209,222,235,248,264,277,292,307,322,337,352,365,378,391,408,422,437,453,466,479,489),
  phrase(8,4,3,55,106,160,198,255,317,366,422,472,515,560,612),
  phrase(9,4,3,42,88,142,194,238,280,322,375,415,456,495,541,591,641,677)
]
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
export function frameAt(c,beat){
  const f=c.frames,t=clamp(beat/c.length)*(f.length-1)
  const i=Math.min(f.length-2,Math.floor(t)),u=t-i
  const a=f[i],b=f[i+1],v=i?(b-f[i-1])*.5:b-a
  const w=i+2<f.length?(f[i+2]-a)*.5:b-a
  return a+(b-a)*ease(u)+u*(1-u)*(v*(1-u)-w*u)
}

export function director(program=quick,lockFast=false){
  let current,rapid,turn=0,at=0,started=false
  let pending,fade=0,duration=1,age=0
  const bookmarks=new Map()
  let revision
  function perform(dt,a,state,ready){
    const {rate,beat,style,blend}=state.meter
    const builtIn=a.bpm>0
    const fast=lockFast||(builtIn?a.bpm>=118:style===2&&rate>1.75||rate>2.04&&blend>.28)
    if(revision!==a.revision){
      bookmarks.clear()
      revision=a.revision
      pending=null
      age=0
    }
    // 由音频进度直接定位。同一首歌内，拖动进度条、暂停、切回页面都维持原舞序。
    if(builtIn&&fast&&program===quick){
      current=quick[0]
      rapid=true
      turn=0
      if(a.playing||a.position>0)started=true
      at=a.duration?current.length*clamp(a.position/a.duration):0
      return {clip:current.clip,frame:frameAt(current,at),scatter:0,turn,rapid,next:current.clip}
    }
    if(!current){
      rapid=fast
      current=(rapid?program:calm)[0]
    }
    if(!a.playing&&!started){
      at=rapid?.38+.31*Math.sin(state.time*1.3):.21+.18*Math.sin(state.time*.57)
      const list=rapid?program:calm
      return {clip:current.clip,frame:frameAt(current,at),scatter:0,turn,rapid,next:(list[1]??current).clip}
    }
    started=true
    const speed=state.quietMotion?.21:1
    let delta=a.playing?dt*speed*rate:0
    if(a.playing&&!state.quietMotion){
      const phase=builtIn?(a.position-.046)*rate:state.count
      const err=phase-at-Math.round(phase-at)
      delta+=Math.max(-.48*delta,Math.min(delta*.54,err*(1-Math.exp(-dt*4.4))))
    }
    age+=delta
    at=Math.min(current.length,at+delta)
    const minBeats=bookmarks.size?10:4
    const newStyle=a.playing&&rapid!==fast&&(builtIn||age>minBeats&&
      (fast?beat||blend>.68:rate<1.77||blend<.23&&rate<1.99))
    const width=rapid?.51:.68
    let waiting
    if(!pending&&(newStyle||at>=current.length-width)){
      const next=newStyle?fast:rapid
      const set=next?program:calm
      const resume=newStyle&&bookmarks.get(next)
      const index=newStyle?(resume?.index??0):(turn+1)%set.length
      if(ready(set[index].clip)){
        pending={cue:set[index],rapid:next,index,start:resume?.start??0}
        duration=newStyle?.71:2*width
        fade=0
      }else waiting=set[index].clip
    }
    let scatter=0
    if(pending){
      const tail=fade
      fade+=delta/duration
      if(tail<.5&&fade>=.5){
        // 同一首歌中，间奏和副歌分别续跳。接近结尾时从下一句开始。
        if(rapid!==pending.rapid&&!builtIn){
          const list=rapid?program:calm
          bookmarks.set(rapid,at>=current.length-width
            ? {index:(turn+1)%list.length,start:0}
            : {index:turn,start:at})
        }
        current=pending.cue
        turn=pending.index
        rapid=pending.rapid
        age=(fade-.5)*duration
        at=pending.start+age
      }
      scatter=ease(1-Math.abs(2*fade-1))
      if(fade>=1)pending=null
    }
    const set=rapid?program:calm
    const next=waiting??(pending&&fade<.5?pending.cue.clip:set[(turn+1)%set.length].clip)
    return {clip:current.clip,frame:frameAt(current,at),scatter,turn,rapid,next}
  }
  return perform
}
