import * as T from 'three'
import {lighting,shader,seeds} from './light.js'
import {dial} from './dial.js'
import {pair} from './pair.js'
import {interact} from './interact.js'
import {orbit} from './orbit.js'
import {updateMeters} from './meter.js'
import current from './current.glsl?raw'
import wind from './wind.vert?raw'
import fleck from './fleck.frag?raw'
import silk from './silk.vert?raw'
import gauze from './silk.frag?raw'

const approach=(a,b,s,dt)=>a+(b-a)*(1-Math.exp(-s*dt))
export async function createScene(stage,reading){
  const scene=new T.Scene(),mount=new T.Group()
  scene.add(mount)
  const camera=new T.PerspectiveCamera(42,1,.1,33)
  camera.position.z=4.85
  const lite=Math.min(innerWidth,innerHeight)<530
  const U={}
  for(const name of ['time','flow','turn','kick','bass','mid','air','radius','core','burst','age','accent']){
    U[name]={value:0}
  }
  U.age.value=6
  U.screen={value:new T.Vector2()}
  U.shift={value:new T.Vector2()}
  U.selectId={value:new T.Vector2(-2,-2)}
  U.beats={value:new T.Vector4(6,6,6,6)}
  U.bands={value:new Float32Array(64)}
  U.levels={value:new Float32Array(64)}
  U.octave={value:new Float32Array(8)}
  const rings=orbit()
  U.guaPose={value:rings.guaPose}
  U.hexPose={value:rings.hexPose}
  U.tide={value:rings.tide}
  U.spread={value:rings.spread}
  U.fishPose={value:new T.Matrix3()}
  const renderer=await lighting(stage,U)
  let zoom=1,flash=5,tapAge=Infinity
  const system=pair(mount,U,lite)
  dial(mount,U)
  const counts=[72000,46080,5700,17700,24576,18,21248]
  counts.forEach((n,i)=>{
    const parts=lite&&i!==5?2:1
    const points=new T.Points(seeds(n/parts,i+34),shader(current+wind,fleck,{
      ...U,layer:{value:i},amount:{value:parts}
    }))
    points.frustumCulled=false
    mount.add(points)
  })
  const surface=new T.PlaneGeometry(1,1,288,48)
  for(let i=0;i<8;i++){
    const cloth=new T.Mesh(surface,shader(current+silk,gauze,{...U,wing:{value:i}}))
    cloth.frustumCulled=false
    mount.add(cloth)
  }
  let width=0,height=0,dpr,unit,tx=0,ty=0,zoomBase
  function layout(){
    width=innerWidth
    height=innerHeight
    dpr=Math.min(2.4,Math.max(1,devicePixelRatio,1.25),Math.sqrt(2850000/(width*height)))
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    U.screen.value.set(w,h)
    renderer.resize(w,h)
    camera.aspect=w/h
    camera.fov=2*Math.atan(.5/camera.position.z)*180/Math.PI
    const heightMargin=height<=560?66:height<=780&&width/height>=1.4?99:height<820?122:135
    const captionWidth=width/height>=.9&&width/height<=1.4?94:0
    const captionHeight=width/height<.9&&width/height>.6667?43:0
    unit=Math.min(width*.445,width*.5-captionWidth,height*.401,Math.max(.25*height,height*.5-heightMargin-captionHeight))
    reading.style.setProperty('--disk',unit+'px')
  }
  window.addEventListener('resize',layout)
  layout()
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  function summon(strength=1){
    flash=0
    U.burst.value=strength*(reduce.matches ? .28 : 1)
    if(strength>=.7){
      U.age.value=0
      tapAge=0
      U.accent.value=U.burst.value
    }
  }
  const control=interact(stage,reading,camera,mount,U,summon)
  function render(dt,sound){
    if(width!==innerWidth||height!==innerHeight)layout()
    const motion=reduce.matches ? .23 : 1
    const {kick,bass,mid,air,bands,beats,levels}=sound
    U.age.value+=dt
    if(beats[0]===0 && U.age.value>2.32 && kick>.56){
      U.age.value=0
      U.accent.value=motion*(.22+kick*.78)
    }
    U.bands.value=bands
    U.beats.value.fromArray(beats)
    tapAge+=dt
    updateMeters(levels,U.levels.value,U.octave.value,tapAge)
    flash+=dt
    const burst=U.burst.value*=Math.exp(-dt*2.65)
    if(flash<.79){
      const b=U.beats.value
      b.set(flash,b.x,b.y,b.z)
    }
    U.time.value+=dt*motion
    const t=U.time.value
    U.flow.value+=dt*(.68+.59*mid+.61*air+.82*kick+1.1*burst)*motion
    rings.advance(dt,sound,burst,motion,U.age.value,U.accent.value)
    U.turn.value=rings.angles.core
    U.bass.value=bass
    U.mid.value=mid
    U.air.value=air
    U.kick.value=kick
    U.core.value=.442*rings.spread.z*(1+motion*(.009*Math.sin(t*1.63)+.018*bass+.022*kick+.033*burst+.013*rings.tide.y))
    const target=control.target
    tx=approach(tx,target.x,10,dt)
    ty=approach(ty,target.y,10,dt)
    zoom=approach(zoom,target.zoom,10,dt)
    const immersive=document.body.classList.contains('clean')||document.body.classList.contains('idle')
    const fit=immersive?Math.min(width*.431,height*.413):unit
    zoomBase=approach(zoomBase??fit,fit,6,dt)
    const r=zoomBase*zoom
    U.radius.value=r*dpr
    camera.zoom=r/height
    camera.updateProjectionMatrix()
    const movement=motion*(.11+.112*mid+.093*air)
    mount.rotation.set(tx+movement*Math.sin(.33*t)+.026,ty+movement*Math.sin(.25*t+.36),0,'YXZ')
    const free=Math.max(0,1-Math.hypot(tx,ty)*1.3)
    system.rotation.set(free*.118*Math.sin(.51*t),free*.12*Math.cos(.43*t),0)
    system.updateMatrix()
    U.fishPose.value.setFromMatrix4(system.matrix)
    U.shift.value.set(-.007*ty,.007*tx)
    control.follow()
    renderer.render(scene,camera)
  }
  return {render,summon,...control}
}
