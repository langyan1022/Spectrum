import * as T from 'three'
import {lighting} from '../../siyu-spectrum/src/light.js'
import {buildWorld} from '@world'
import {clamp,makeGrain,rig} from './stage.js'

function interaction(canvas,summon){
  const aim=new T.Vector3(0,0,1),touches=new Map()
  let pinch=0,moved=false,tap
  const reset=()=>aim.set(0,0,1)
  const separation=()=>{
    const [a,b]=touches.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
    moved=touches.size>1
    if(moved)pinch=separation()
  }
  canvas.onpointermove=e=>{
    const last=touches.get(e.pointerId)
    if(!last)return
    const dx=e.clientX-last.x,dy=e.clientY-last.y
    if(!moved&&dx*dx+dy*dy<16)return
    moved=true
    last.x=e.clientX;last.y=e.clientY
    if(touches.size===1){
      aim.x=clamp(aim.x-dx*.005,-1.6,1.6)
      aim.y=clamp(aim.y+dy*.004,-.72,.92)
    }else{
      const d=separation()
      aim.z=clamp(aim.z*d/pinch,.68,2.6);pinch=d
    }
  }
  canvas.onpointerup=e=>{
    if(!touches.delete(e.pointerId)||moved)return
    clearTimeout(tap)
    tap=setTimeout(summon,230)
  }
  canvas.onpointercancel=e=>touches.delete(e.pointerId)
  canvas.ondblclick=()=>{clearTimeout(tap);reset()}
  canvas.onwheel=e=>{
    e.preventDefault()
    aim.z=clamp(aim.z*Math.exp(-.001*e.deltaY),.68,2.6)
  }
  return {aim,reset}
}

export async function createScene(canvas,onPass){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.07,480)
  const grain=makeGrain(),reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const u={viewport:{value:new T.Vector2()},look:{value:new T.Vector3(0,0,1)},beats:{value:new T.Vector4()},
    levels:{value:new Float32Array(64)},grain:{value:grain}}
  for(const key of ['time','pathTime','bass','mid','air','kick','pulse','surge','age','motion','attack','pixels',
    'moment','charge','bar','eventId','hush','ratio'])u[key]={value:0}
  const post=lighting(canvas,u)
  const set=rig(scene,camera,u)
  const world=await buildWorld(set,onPass)
  if(world.warmup){
    camera.position.z=14
    u.viewport.value.set(8,8)
    u.ratio.value=u.pixels.value=1
    await post.warmup(scene,camera)
  }
  const state={time:0,path:0,age:100,number:0,bar:0,charge:0,hush:0,surge:0,pulse:0,attack:0}
  const options={response:1,rotation:1}
  let listening=0,refractory=11,contrast=.08,cueAt=null
  function summon(at=null){
    cueAt=at
    listening=0;refractory=16
    state.age=0;state.number++
    world.trigger?.(state)
  }
  const input=interaction(canvas,summon)
  let base=0,revision=-1,fps=0,frames=0,quality=1,armed=true,rate=1,prior=-1,score
  function render(dt,a){
    const restore=world.restore&&(revision!==a.revision||score!==a.crescendos)
    if(revision!==a.revision){
      revision=a.revision
      if(world.cue!=null||world.timeline){state.age=100;prior=a.position;cueAt=null}
      state.bar=a.position*(a.bpm||90)/60
      state.charge=base=0
      listening=0;refractory=11;contrast=.08
      armed=true
    }
    const motion=(reduced.matches?.12:1)*options.rotation
    // 跳转或波形分析刚完成时，按播放头恢复正在进行的机动。手动触发仍从当前姿态接入。
    if(restore){
      score=a.crescendos
      if(!reduced.matches&&motion>.24){
        const pose=world.restore(a)
        state.number=pose.number
        cueAt=pose.at
        if(cueAt==null)state.age=100
        prior=a.position
      }
    }
    const level=x=>Math.min(1.32,x*options.response)
    const bass=level(a.bass),mid=level(a.mid),air=level(a.air),kick=level(a.kick)
    const energy=.45*bass+.37*mid+.18*air
    const fade=(-Math.expm1(-dt*2.5))
    state.charge+=(energy-state.charge)*fade
    base+=(energy-base)*(-Math.expm1(-dt*.22))
    state.hush+=((a.playing&&energy<.12?1:0)-state.hush)*dt*1.4
    state.surge*=Math.exp(-dt*1.6)
    state.attack=Math.max(state.attack*Math.exp(-dt*9),a.attack?1:0)
    // 预告的强拍使用媒体时钟，暂停、缓冲时保留蓄力。手动触发仍使用动画时钟。
    if(cueAt!=null&&(a.position<prior-.04||a.position-prior>.69)){
      cueAt=null;state.age=100
    }
    state.age=cueAt==null?state.age+dt:Math.max(0,a.position-cueAt)
    // 比较当前音量和最近数秒的起伏。高动态乐曲保留强拍，平稳乐曲等待下一次明显起音。
    contrast+=(Math.abs(energy-base)-contrast)*(-Math.expm1(-dt*.61))
    if(a.playing&&energy>.036)listening+=dt
    const accent=(energy-base)/Math.max(.037,contrast)+kick*.86
    const ready=listening>refractory&&state.age>10
    const onset=kick>.44&&a.beats[0]<.082||a.attack&&energy>base
    const planned=(world.cue!=null||world.timeline)&&a.crescendos?.length
    if(planned&&!world.timeline&&a.playing&&!reduced.matches&&motion>.24&&state.age>7.1&&a.position>=prior&&a.position-prior<.69){
      const peak=a.crescendos.find(e=>e.time-world.cue>prior&&e.time-world.cue<=a.position)
      if(peak)summon(peak.time-world.cue)
    }
    prior=a.position
    if(!planned&&ready&&onset&&accent>Math.max(.8,1.78-.064*(listening-refractory))
      &&motion>.24&&!world.cycles&&!reduced.matches)summon()
    state.pulse=(1-Math.exp(-state.age*11))*Math.exp(-state.age*.86)*1.42
    if(!a.playing||state.charge<base+.025)armed=true
    if(armed&&a.playing&&state.charge>base+.115&&state.charge>.23&&state.age>5.4&&kick>.33){
      state.surge=1;armed=false
    }
    rate+=((a.playing?(a.bpm||106)/60:.62)-rate)*fade
    state.bar+=rate*dt*motion
    state.time+=dt*motion
    state.path+=dt*motion*(.64+.45*bass+.34*mid+.29*kick)
    state.dt=dt*motion
    Object.assign(state,{bass,mid,air,kick,beat:a.attack,playing:a.playing,position:a.position})
    for(const [key,value] of Object.entries({time:state.time,pathTime:state.path,age:state.age,bar:state.bar,charge:state.charge,
      eventId:state.number,attack:state.attack,surge:state.surge,pulse:state.pulse,hush:state.hush,
      motion,bass,mid,air,kick,moment:a.position}))u[key].value=value
    u.beats.value.fromArray(a.beats)
    for(let i=0;i<64;i++)u.levels.value[i]=level(a.levels[i])
    u.look.value.lerp(input.aim,-Math.expm1(-dt*10))
    const aspect=innerWidth/innerHeight
    u.ratio.value=aspect
    const scale=Math.min(Math.max(1.12,devicePixelRatio),2,Math.sqrt(2420000/(innerHeight*innerWidth)))*quality
    const w=Math.max(2,Math.round(innerWidth*scale)),h=Math.max(2,Math.round(innerHeight*scale))
    if(w!==canvas.width||h!==canvas.height){
      post.resize(w,h);u.viewport.value.set(w,h)
    }
    u.pixels.value=Math.max(.62,Math.min(w/1060,h/705))
    state.aspect=camera.aspect=aspect
    camera.zoom=u.look.value.z
    world.frame(state,a,dt)
    camera.updateProjectionMatrix()
    post.render(scene,camera,dt)
    if(!document.hidden&&state.time>.6){
      fps+=dt
      if(++frames===70){
        if(fps>2.2)quality=Math.max(.68,quality*.88)
        else if(fps<1.32)quality=Math.min(1,quality+.04)
        fps=frames=0
      }
    }
  }
  return {render:(dt,a)=>{render(dt,a);return world.chapter},summon,reset:input.reset,speedControl:true,
    get sections(){return world.sections},
    get actionName(){return world.actionName},
    adjust(key,v){options[key]=v}}
}
