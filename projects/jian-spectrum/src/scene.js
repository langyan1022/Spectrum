import * as T from 'three'
import {lighting} from './light.js'
import {choreography,leadPose,eyeZ} from './flight.js'
import {choir} from './choir.js'
import {relic} from './relic.js'
import {realm} from './realm.js'

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const damp=(a,b,k,dt)=>a+(b-a)*-Math.expm1(-k*dt)

function controls(stage,summon){
  const target={x:0,y:0,zoom:1,hover:0}
  const active=new Map()
  let start,pinch
  const reset=()=>{target.x=target.y=0;target.zoom=1}
  function span(){
    const [a,b]=active.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  stage.onpointerdown=e=>{
    if(e.button!==0)return
    stage.setPointerCapture(e.pointerId)
    active.set(e.pointerId,{x:e.clientX,y:e.clientY})
    start={x:e.clientX,y:e.clientY,rx:target.x,ry:target.y,moved:active.size>1}
    if(active.size===2)pinch={d:span(),zoom:target.zoom}
  }
  stage.onpointermove=e=>{
    target.hover=Number(Math.abs(e.clientX-innerWidth*.5)<innerWidth*.092)
    if(!active.has(e.pointerId)){
      stage.style.cursor=target.hover?'pointer':'grab'
      return
    }
    active.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(active.size>=2){target.zoom=clamp(pinch.zoom*span()/pinch.d,.62,2.1);return}
    if(pinch)return
    const x=e.clientX-start.x,y=e.clientY-start.y
    start.moved ||= Math.hypot(x,y)>5
    if(!start.moved)return
    stage.style.cursor='grabbing'
    target.x=clamp(start.rx+y*.004,-.56,.61)
    target.y=clamp(start.ry+x*.004,-1.24,1.24)
  }
  stage.onpointerup=e=>{
    if(!active.delete(e.pointerId))return
    if(!pinch&&!start.moved)summon()
    if(!active.size)pinch=null
    stage.style.cursor='grab'
  }
  stage.onpointercancel=e=>{active.delete(e.pointerId);if(!active.size)pinch=null}
  stage.onpointerleave=()=>{target.hover=0}
  stage.ondblclick=reset
  stage.onwheel=e=>{
    e.preventDefault()
    target.zoom=clamp(target.zoom*Math.exp(-e.deltaY*.00115),.62,2.1)
  }
  return {target,reset}
}

export async function createScene(canvas){
  const scene=new T.Scene(),root=new T.Group()
  scene.add(root)
  const camera=new T.PerspectiveCamera(38,1,.08,40)
  camera.position.z=eyeZ
  const motion=choreography()
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const lite=Math.min(innerWidth,innerHeight)<544
  const U={}
  for(const key of [...Object.keys(motion.state),'bass','kick','air','mid','radius','narrow','hover'])U[key]={value:0}
  U.screen={value:new T.Vector2()}
  U.shift={value:new T.Vector2()}
  U.sourcePoint={value:new T.Vector3()}
  U.levels={value:new Float32Array(64)}
  U.beats={value:new T.Vector4(6,6,6,6)}
  const renderer=await lighting(canvas,U)
  const main=relic(root,U,lite)
  const fill=choir(root,U,lite)
  realm(root,main,U,lite)
  const {target,reset}=controls(canvas,motion.summon)
  let h,w,dpr,fit,immersive,r,tx=0,ty=0,zoom=1
  function layout(){
    h=innerHeight
    w=innerWidth
    dpr=Math.min(2.45,Math.max(devicePixelRatio,1.4),Math.sqrt(3180000/(w*h)))
    const x=Math.round(w*dpr),y=Math.round(h*dpr)
    U.screen.value.set(x,y)
    camera.aspect=x/y
    camera.fov=2*Math.atan(.5/camera.position.z)*180/Math.PI
    renderer.resize(x,y)
    fit=Math.min(w*.355,h*(h<550?.277:.324))
    immersive=Math.min(w*.36,h*.345)
  }
  layout()
  function render(dt,sound){
    if(w!==innerWidth||h!==innerHeight)layout()
    const s=motion.update(dt,sound,reduce.matches)
    for(const key in s)U[key].value=s[key]
    for(const key of ['bass','mid','kick','air'])U[key].value=sound[key]
    U.beats.value.fromArray(sound.beats)
    U.levels.value=sound.levels
    const clean=document.body.classList.contains('clean')||document.body.classList.contains('idle')
    const size=clean?immersive:fit
    r=damp(r??size,size,6,dt)
    U.narrow.value=clamp((w/r-.72)/3.33,.606,1.)
    tx=damp(tx,target.x,10,dt)
    ty=damp(ty,target.y,10,dt)
    zoom=damp(zoom,target.zoom,10,dt)
    U.hover.value=damp(U.hover.value,target.hover,7,dt)
    const t=s.time
    const free=1-s.face
    const windowSize=Math.min(w*.495,h*.329)
    const view=(r*zoom*free+windowSize*s.face)*(1-.102*s.focus+.033*s.advance+.021*s.impact)
    camera.zoom=view/h
    camera.updateProjectionMatrix()
    U.radius.value=view*dpr
    const recoil=s.impact*Math.sin(s.age*59)
    U.shift.value.set(-.007*ty*free,.008*tx*free+.006*recoil)
    root.position.y=damp(root.position.y,clean?0:free*Math.min(.102,32/r),10,dt)
    root.rotation.set((tx+.031+.045*Math.sin(.46*t)+.064*s.ring)*free,
      (ty+.09*Math.sin(.36*t))*free,.009*recoil,'YXZ')
    const pose=leadPose(s,clamp(h*.329/windowSize,1,1.35))
    main.visible=pose.visible
    main.scale.set(pose.width,pose.length,pose.thickness)
    main.position.set(0,pose.y,pose.z)
    main.rotation.set(pose.tilt,pose.yaw,pose.roll,'YXZ')
    main.updateMatrix()
    U.sourcePoint.value.set(0,.395,.09).applyMatrix4(main.matrix)
    fill(dt,s)
    renderer.render(scene,camera)
  }
  return {render,summon:motion.summon,reset}
}
