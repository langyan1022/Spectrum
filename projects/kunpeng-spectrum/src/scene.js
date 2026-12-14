import * as T from 'three'
import {lighting} from './light.js'
import {cycle,pose,ease,mix,clamp} from './motion.js'
import {creature} from './creature.js'
import {environment} from './environment.js'
import {ribbons} from './ribbons.js'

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
    target.yaw=start.yaw+x*.0054
    target.pitch=clamp(start.pitch+y*.0047,-1.06,1.17)
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!pinch&&!start.moved){
      clearTimeout(tap)
      tap=setTimeout(cross,247)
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

export async function createScene(canvas){
  const motion=cycle(),U={}
  const root=new T.Group(),scene=new T.Scene()
  const camera=new T.PerspectiveCamera(2*Math.atan(.5/5.3)*180/Math.PI,1,.05,40)
  camera.position.z=5.3
  scene.add(root)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const lite=Math.min(innerWidth,innerHeight)<560
  for(const key of [...Object.keys(motion.state),'bass','kick','air','mid','radius','hover'])U[key]={value:0}
  U.screen={value:new T.Vector2()}
  U.shift={value:new T.Vector2()}
  U.levels={value:new Float32Array(64)}
  U.beats={value:new T.Vector4(6,6,6,6)}
  const renderer=await lighting(canvas,U)
  creature(root,U,lite)
  environment(scene,root,U,lite)
  const remember=ribbons(scene,root,U,lite)
  const {target,reset}=controls(canvas,motion.cross)
  let w,h,dpr,yaw=0,pitch=0,zoom=1,r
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
    for(const key in s)U[key].value=s[key]
    for(const key of ['bass','mid','kick','air'])U[key].value=a[key]
    U.levels.value=a.levels
    U.beats.value.fromArray(a.beats)
    yaw=ease(yaw,target.yaw,9,dt)
    pitch=ease(pitch,target.pitch,9,dt)
    zoom=ease(zoom,target.zoom,9,dt)
    U.hover.value=ease(U.hover.value,target.hover,5,dt)
    const clean=document.body.classList.contains('clean')||document.body.classList.contains('idle')
    const portrait=clamp((.99-w/h)/.53)
    const narrow=clamp((1.48-w/h)/.53)
    const fit=mix(Math.min(w*(.217-.012*narrow+.009*portrait),h*.356),Math.min(w*(.131+.005*portrait),h*.229),s.morph)*(clean?1.024:1.)
    r=ease(r??fit,fit,12,dt)
    const p=pose(s)
    const view=p.zoom*zoom*r
    camera.zoom=view/h
    camera.updateProjectionMatrix()
    U.radius.value=view*dpr
    U.shift.value.set(-.008*Math.sin(yaw+p.yaw)-.017*p.x*s.morph,.009*Math.sin(pitch+p.pitch)-.027*p.y*s.morph)
    const center=.087*narrow*(1-s.soar)*(1-s.focus)
    root.position.set(p.x-center,p.y+(clean?0:Math.min(.131,31/r)),p.z)
    const incline=portrait*mix(-.312,.277,s.morph)*(1-s.surge)
    root.rotation.set(p.pitch+pitch,p.yaw+yaw,p.roll+incline,'YXZ')
    remember(s)
    renderer.render(scene,camera)
  }
  return {render,cross:motion.cross,reset}
}
