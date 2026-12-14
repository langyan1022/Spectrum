import * as T from 'three'
import {shader,seeds} from './light.js'
import form from './form.glsl?raw'
import wake from './wake.glsl?raw'
import {clamp,ease,ramp} from './dance.js'
import sparks from './sparks.vert?raw'
import threads from './threads.vert?raw'
import fleck from './fleck.frag?raw'
import water from './water.frag?raw'

const waterVertex=`
in vec3 position;
uniform mat4 hip;
out vec2 loc;
void main(){
  loc=position.xy;
  vec3 w=vec3(hip[3].x+loc.x,.004,hip[3].z+loc.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);
}`

// 以固定的时间间隔保存关节经过的位置。星尘可以脱离舞者，在原处继续飘动。
function movement(u){
  const rows=46,columns=13
  const history=new Float32Array(rows*columns*4)
  const tex=new T.DataTexture(history,columns,rows,T.RGBAFormat,T.FloatType)
  u.track={value:tex}
  u.dissolve={value:0}
  let accumulated=0,vel=0
  return (p,dt,fresh)=>{
    const arm=p.hands
    const points=[0,1,2,5,6,7].map(j=>arm[j])
    points.push(...[p.hip,p.chest,p.head].map((m,i)=>new T.Vector3(0,[0,.365,.138][i],0).applyMatrix4(m)))
    points.push(p.feet[1],p.feet[3],p.feet[5],p.feet[7])
    const stride=columns*4
    if(!fresh){
      const delta=i=>points[i].distanceTo(new T.Vector3().fromArray(history,4*i))
      const speed=(delta(2)+delta(5))*.5/dt
      vel=ease(vel,clamp((speed-.39)/2.67),8,dt)
    }else vel=0
    const reach=Math.abs(arm[2].x-arm[7].x)
    const close=1.-ramp(.38,1.1,reach)
    u.dissolve.value=clamp(.1+vel*.44+p.speed*.47+close*.31)
    accumulated+=dt
    while(accumulated>=1/45){
      accumulated-=1/45
      history.copyWithin(stride,0,history.length-stride)
    }
    points.forEach((position,i)=>position.toArray(history,i*4))
    if(fresh)for(let r=1;r<rows;r++)history.copyWithin(stride*r,0,stride)
    tex.needsUpdate=true
  }
}
function filaments(){
  const stream=[]
  function add(k,s,i,n){
    for(let j=0;j<n;j++)stream.push(j/n,k,s,i)
  }
  for(const side of [-1,1]){
    for(let i=0;i<2;i++){
      add(0,side,i,358)
      add(1,side,i,214)
      add(3,side,i,512)
      add(10,side,i,449)
    }
    add(2,side,0,155)
    for(let i=0;i<7;i++)add(7,side,i,540)
    for(let i=0;i<=8;i++)add(6,side,i,1520)
  }
  for(let i=0;i<18;i++)add(5,1,i,881)
  const g=new T.BufferGeometry()
  g.setAttribute('stream',new T.Float32BufferAttribute(stream,4))
  g.setDrawRange(0,stream.length/4)
  return g
}

export function dancer(parent,U,index,lite){
  const palettes=[
    [[.038,.604,1],[1,.557,.169]],
    [[1,.126,.293],[1,.568,.246]],
    [[.052,1,.654],[.716,.827,1]]
  ]
  const group=new T.Group()
  parent.add(group)
  const path=Array.from({length:48},()=>new T.Vector3())
  const [tone,foil]=palettes[index]
  const u={...U,tint:{value:new T.Vector3(...tone)},pearl:{value:new T.Vector3(...foil)},arc:{value:path}}
  const names=['hip','chest','head','hands','feet','visible','leap','speed','sway','trail','phase','mirror']
  for(const name of names)u[name]={value:null}
  const fraction=(index?.7:1)*(lite?.56:1)
  u.density={value:fraction}
  const remember=movement(u)
  const points=new T.Points(seeds(Math.round(102000*fraction),5719+index),shader(form+wake+sparks,fleck,u))
  const ripples=new T.Mesh(new T.PlaneGeometry(3.34,3.34),shader(waterVertex,water,u))
  const silk=new T.Points(filaments(),shader(form+wake+threads,fleck,u))
  points.frustumCulled=ripples.frustumCulled=silk.frustumCulled=false
  group.add(points,silk,ripples)
  let fresh=true
  return (dt,s,p)=>{
    group.visible=p.visible>.002
    if(!group.visible){fresh=true;return}
    remember(p,dt,fresh)
    for(const key of names)u[key].value=p[key]
    const lag=1-Math.exp(-(19+8*s.groove)*dt)
    for(let j=0;j<2;j++){
      const a=j*24,pt=p.hands[j*5+2]
      for(let i=23;i>=1;i--){
        if(fresh)path[i+a].copy(pt)
        else path[i+a].lerp(path[i+a-1],lag)
      }
      path[a].copy(pt)
    }
    fresh=false
  }
}
