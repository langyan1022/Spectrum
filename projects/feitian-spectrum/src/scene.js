import * as T from 'three'
import {lighting} from './light.js'
import {theatre} from './stage.js'
import {readDances} from './motion.js'
import {sequence} from './choreography.js'
import skyImage from './sky.png'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function controls(canvas,cross){
  const target={yaw:0,pitch:0,zoom:1}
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
    if(!pointers.has(e.pointerId)){canvas.style.cursor='grab';return}
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(pointers.size>=2){target.zoom=clamp(pinch.zoom*distance()/pinch.distance,.54,2.45);return}
    if(pinch)return
    const x=e.clientX-start.x,y=e.clientY-start.y
    start.moved ||= Math.hypot(x,y)>5
    if(!start.moved)return
    canvas.style.cursor='grabbing'
    target.yaw=clamp(start.yaw+x*.0025,-.47,.47)
    target.pitch=clamp(start.pitch+y*.0022,-.31,.31)
  }
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!pinch&&!start.moved){
      clearTimeout(tap)
      tap=setTimeout(cross,245)
    }
    if(!pointers.size)pinch=null
    canvas.style.cursor='grab'
  }
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);if(!pointers.size)pinch=null}
  canvas.ondblclick=()=>{clearTimeout(tap);reset()}
  canvas.onwheel=e=>{
    e.preventDefault()
    target.zoom=clamp(target.zoom*Math.exp(-e.deltaY*.0012),.54,2.45)
  }
  return {reset,target}
}
export async function createScene(canvas){
  const loader=new T.TextureLoader()
  const [sky,clips]=await Promise.all([loader.loadAsync(skyImage),readDances()])
  const camera=new T.PerspectiveCamera(2*Math.atan(1.16/4.8)*180/Math.PI,1,.045,35)
  camera.position.set(0,0,4.8)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const u={viewport:{value:new T.Vector2()},look:{value:new T.Vector3(0,0,1)},beats:{value:new T.Vector4()},
    levels:{value:new Float32Array(64)},sky:{value:sky},scatter:{value:0}}
  for(const key of ['time','pathTime','bass','mid','air','kick','pulse','surge','age','attack','motion','pixels'])u[key]={value:0}
  const renderer=lighting(canvas,u)
  const scene=new T.Scene(),mount=new T.Group()
  scene.add(mount)
  const draw=theatre(scene,mount,u,clips,camera)
  const score=sequence(clips)
  let width=0,height=0,quality=1,slow=0,n=0
  const input=controls(canvas,score.cross)
  function render(dt,audio){
    const reduce=reduced.matches
    const inputWeight=1-Math.exp(-dt*9.1)
    const view=u.look.value,v=input.target
    view.x+=(v.yaw-view.x)*inputWeight
    view.y+=(v.pitch-view.y)*inputWeight
    view.z+=(v.zoom-view.z)*inputWeight
    const state=score.run(dt,audio,reduce)
    u.time.value+=reduce?0:dt
    u.pathTime.value+=reduce?0:dt*(.31+.68*state.velocity+audio.kick*.65+audio.mid*.31)
    u.motion.value=reduce?0:1
    u.levels.value=audio.levels
    u.beats.value.fromArray(audio.beats)
    for(const key of ['bass','mid','air','kick'])u[key].value=audio[key]
    for(const [key,value] of Object.entries(state.effect))u[key].value=value
    const ar=innerWidth/Math.max(1,innerHeight)
    const zoom=view.z*Math.min(1,ar/.89)
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt(2490000/(innerWidth*innerHeight)))*quality
    const w=Math.max(2,Math.round(innerWidth*dpr)),h=Math.max(2,Math.round(innerHeight*dpr))
    if(w!==width||h!==height){
      width=w;height=h
      u.viewport.value.set(w,h)
      renderer.resize(w,h)
    }
    camera.aspect=ar
    camera.zoom=zoom
    camera.updateProjectionMatrix()
    u.pixels.value=Math.max(.55,zoom*h/900)
    mount.rotation.set(view.y,view.x,0,'XYZ')
    draw(reduce?0:dt,state,ar)
    renderer.render(scene,camera,dt)
    if(!document.hidden){
      n++
      if(n>36&&dt>1/31)slow++
      if(n>=120){
        if(slow>45&&quality>.68)quality*=.82
        n=slow=0
      }
    }
    return state.dance
  }
  return {render,reset:input.reset,cross:score.cross}
}
