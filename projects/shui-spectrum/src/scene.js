import * as T from 'three'
import {lighting} from './light.js'
import {choreography,ease,mix,clamp} from './dance.js'
import {performer} from './performer.js'
import {readDances} from './fields.js'
import {director,quick,street} from './reel.js'
import {environment} from './environment.js'

function controls(canvas,cross){
  const target={yaw:0,pitch:0,zoom:1,hover:0}
  const pointers=new Map()
  let start,pinch,tap
  function reset(){target.yaw=0;target.pitch=0;target.zoom=1}
  function distance(){
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    canvas.setPointerCapture(e.pointerId)
    start={x:e.clientX,y:e.clientY,...target,moved:pointers.size>1}
    if(pointers.size===2)pinch={distance:distance(),zoom:target.zoom}
  }
  canvas.onpointermove=e=>{
    target.hover=Number(Math.abs(e.clientX-innerWidth*.5)<.28*innerWidth&&Math.abs(e.clientY-innerHeight*.5)<.22*innerHeight)
    if(!pointers.has(e.pointerId)){canvas.style.cursor=target.hover?'pointer':'grab';return}
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size>=2){target.zoom=clamp(pinch.zoom*distance()/pinch.distance,.52,2.1);return}
    if(pinch)return
    const x=e.clientX-start.x,y=e.clientY-start.y
    start.moved ||= Math.hypot(x,y)>5
    if(!start.moved)return
    canvas.style.cursor='grabbing'
    target.yaw=clamp(start.yaw+x*.0031,-.48,.48)
    target.pitch=clamp(start.pitch+y*.0024,-.39,.42)
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!pinch&&!start.moved){
      clearTimeout(tap)
      tap=setTimeout(()=>cross(e.clientX/innerWidth,1-e.clientY/innerHeight),247)
    }
    if(!pointers.size)pinch=null
    canvas.style.cursor='grab'
  }
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);if(!pointers.size)pinch=null}
  canvas.onpointerleave=()=>{target.hover=0}
  canvas.ondblclick=()=>{clearTimeout(tap);reset()}
  canvas.onwheel=e=>{
    e.preventDefault()
    target.zoom=clamp(target.zoom*Math.exp(-e.deltaY*.0012),.52,2.1)
  }
  return {reset,target}
}

export async function createScene(canvas,dance=new URLSearchParams(location.search).get('dance')){
  const motion=choreography(),U={reflection:{value:0}}
  const root=new T.Group(),scene=new T.Scene()
  const camera=new T.PerspectiveCamera(2*Math.atan(.5/5.3)*180/Math.PI,1,.05,40)
  camera.position.set(0,.944,5.3)
  scene.add(root)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const lite=Math.min(innerWidth,innerHeight)<560
  const params=Object.keys(motion.state).filter(k=>typeof motion.state[k]==='number')
  for(const key of [...params,'bass','kick','air','mid','radius','hover'])U[key]={value:0}
  U.screen={value:new T.Vector2()}
  U.touch={value:new T.Vector3(.5,.2,4)}
  U.shift={value:new T.Vector2()}
  U.levels={value:new Float32Array(64)}
  U.beats={value:new T.Vector4(6,6,6,6)}
  const program=dance==='street'?street:quick
  const [renderer,clips]=await Promise.all([lighting(canvas,U),readDances(program[0].clip)])
  const perform=director(program,dance==='modern'||dance==='street')
  const ensemble=[0,1,2].map(index=>performer(root,U,index,lite,clips))
  environment(scene,U,lite)
  function cross(x=.5,y=.2){
    U.touch.value.set(x,y,0)
    motion.cross()
  }
  const {target,reset}=controls(canvas,cross)
  let w,h,dpr,yaw=0,pitch=0,zoom=1,r,centerY=.91
  function layout(){
    w=innerWidth
    h=innerHeight
    dpr=Math.min(2.42,Math.max(devicePixelRatio,1.38),Math.sqrt(3160000/(w*h)))
    const x=Math.round(w*dpr),y=Math.round(h*dpr)
    U.screen.value.set(x,y)
    renderer.resize(x,y)
    camera.aspect=x/y
  }
  layout()
  function render(dt,a){
    if(w!==innerWidth||h!==innerHeight)layout()
    const s=motion.step(dt,a,reduced.matches)
    const cue=perform(dt,a,s,clips.ready)
    clips.prepare(cue)
    U.touch.value.z=Math.min(4,U.touch.value.z+dt)
    for(const key of params)U[key].value=s[key]
    for(const key of ['bass','mid','kick','air'])U[key].value=a[key]
    U.levels.value=a.levels
    U.beats.value.fromArray(a.beats)
    yaw=ease(yaw,target.yaw,9,dt)
    pitch=ease(pitch,target.pitch,9,dt)
    zoom=ease(zoom,target.zoom,9,dt)
    U.hover.value=ease(U.hover.value,target.hover,5,dt)
    const clean=document.body.classList.contains('clean')||document.body.classList.contains('idle')
    const slim=clamp((1.44-w/h)/.96)
    const fit=mix(Math.min(w*.492,h*.364),Math.min(w*(.239+.084*slim),h*.311),s.trio)
    const span=mix(1.76,1.001,slim)
    const magnify=(clean?1.044:1.)*(1.+.017*s.accent+.021*s.flash)
    r=ease(r??fit,fit,7,dt)
    const view=zoom*r*magnify
    camera.zoom=view/h
    camera.updateProjectionMatrix()
    U.radius.value=view*dpr
    U.shift.value.set(-.008*Math.sin(yaw)+.004*Math.sin(s.time*.26),.006*Math.sin(pitch))
    centerY=ease(centerY,clean?.961:.91,9,dt)
    camera.rotation.x=pitch*.37
    camera.position.set(0,centerY-5.3*Math.sin(camera.rotation.x),5.3*Math.cos(camera.rotation.x))
    root.rotation.y=yaw+.117*Math.sin(.27*s.time)
    for(const draw of ensemble)draw(dt,s,cue,span)
    renderer.render(scene,camera,root)
    return cue.clip
  }
  return {render,cross,reset}
}
