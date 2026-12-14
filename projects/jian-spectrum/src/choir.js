import * as T from 'three'
import {shader} from './light.js'
import {voices,locate} from './flight.js'
import vert from './chord.vert?raw'
import frag from './chord.frag?raw'
import fleck from './fleck.frag?raw'
import storm from './storm.vert?raw'
import wake from './wake.vert?raw'

const count=voices.length

function shape(distant=false){
  const xyz=[],cells=[]
  function section(keys){
    const start=xyz.length/3
    for(const [y,w,d] of keys)xyz.push(-w,y,0,0,y,d,w,y,0,0,y,-d)
    for(let i=0;i<keys.length-1;i++)for(let j=0;j<4;j++){
      const a=start+i*4+j,b=start+i*4+(j+1)%4
      cells.push(a,b,b+4,b+4,a+4,a)
    }
  }
  const disc=new T.TorusGeometry(.018,.006,distant?3:6,distant?7:20).translate(0,.02,0)
  xyz.push(...disc.attributes.position.array)
  cells.push(...disc.index.array)
  section([[.035,.018,.012],[.044,.02,.014],[.052,.014,.012],[.176,.015,.013],[.186,.024,.018]])
  section([[.168,.007,.007],[.184,.035,.019],[.197,.068,.021],[.217,.079,.02],[.222,.045,.018],[.265,.003,.002]])
  for(const side of [-1,1]){
    const start=xyz.length
    section([[.203,.011,.008],[.217,.015,.014],[.233,.009,.008],[.246,.001,.002]])
    for(let i=start;i<xyz.length;i+=3)xyz[i]+=side*(.066+(xyz[i+1]-.217)*.16)
  }
  section([[.23,.033,.014],[.832,.026,.011],[1,.0001,.0001]])
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(cells)
  return geo
}

const dustVertex=`
in vec3 position;
in vec4 anchor,axis,across;
uniform vec3 sourcePoint;
out vec3 power;
out float star;
void main(){
  float id=float(gl_InstanceID);
  vec3 seed=fract(position+vec3(.352,.161,.317)*id);
  vec3 normal=normalize(cross(axis.xyz,across.xyz));
  float u=fract(seed.x+flow*(.49+.29*seed.z));
  float a=seed.y*TAU+u*5.;
  float reach=.28+anchor.w*.88;
  vec3 p=anchor.xyz+axis.xyz*(-.27+u*reach);
  p+=(across.xyz*cos(a)+normal*length(across.xyz)*sin(a))*(.029+u*u*seed.z*.129);
  float glare=pow(seed.z,4.);
  float level=sin(u*PI)*(.045+glare*.97)*(.52+anchor.w+across.w);
  if(seed.y<.27){
    vec3 end=anchor.xyz-.31*axis.xyz;
    float bow=sin(u*PI);
    vec2 arc=(end.xy-sourcePoint.xy).yx*vec2(-1.,1.);
    p=mix(sourcePoint,end,u);
    p.xy+=bow*(arc*mix(.33,-.33,axis.w)+.039*(seed.yz-.5));
    p.z-=bow*(.28+.18*seed.z);
    level=bow*(.035+.92*glare)*(.064*anchor.w+.56*focus+.22*impulse+.17*pulse(u*.36));
    level*=smoothstep(.035,.18,length(p-sourcePoint))*(1.-smoothstep(.81,1.21,age)+smoothstep(3.53,4.29,age));
  }
  power=mix(gold,skyBlue,axis.w)*level;
  star=step(.986,seed.z);
  gl_PointSize=clamp((1.4+glare+star*14.)*radius/373.,1.05,36.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`

function trace(parent,U){
  const steps=20,width=steps*2
  const geo=new T.BufferGeometry(),faces=[],coords=[]
  const pos=new T.BufferAttribute(new Float32Array(count*width*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<count;i++)for(let j=0;j<steps;j++){
    const v=i*width+j*2
    if(j<steps-1)faces.push(v,v+1,v+2,v+1,v+3,v+2)
    for(const side of [-1,1])coords.push(side,j/(steps-1),voices[i].outer?0:1)
  }
  geo.setIndex(faces)
  geo.setAttribute('position',pos)
  geo.setAttribute('aCurve',new T.Float32BufferAttribute(coords,3))
  const mesh=new T.Mesh(geo,shader(`
    in vec3 position,aCurve;
    out vec3 trail;
    void main(){
      trail=aCurve;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    in vec3 trail;
    out vec4 rgba;
    void main(){
      float x=trail.x;
      float k=hill(x,.46)*.12+hill(x,.061)*.48+.2*hill(abs(x)-.6,.051);
      float fade=sq(1.-trail.y);
      rgba=vec4(mix(sun,jade,trail.z)*k*fade*(.34+.19*charge+.6*flight+.25*ring)*(1.-smoothstep(1.87,2.24,age)+smoothstep(3.18,3.79,age)),1.);
    }`,U))
  mesh.frustumCulled=false
  parent.add(mesh)
  let first=true
  return (dt,anchor,axis,across)=>{
    const k=first?1:dt/(dt+.009)
    const a=pos.array
    for(let i=0;i<count;i++){
      const start=i*width*3
      for(let j=0;j<6;j++){
        const n=4*i+j%3
        a[start+j]=anchor[n]-.38*axis[n]+(j<3?-.059:.059)*across[n]
      }
      for(let j=start+6;j<start+width*3;j++)a[j]+=(a[j-6]-a[j])*k
    }
    first=false
    pos.needsUpdate=true
  }
}

// 每列都从同一处发光，尾迹沿飞行方向延伸，远处的队列依次穿过近景。
function procession(parent,U,lite){
  const copies=64*(lite?12:22)
  const ranks=shape(true)
  ranks.instanceCount=copies
  const rows=new T.Mesh(ranks,shader(storm+vert,frag,U,{side:T.FrontSide,defines:{FORMATION:1}}))
  const planes=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,1))
  planes.instanceCount=copies
  const traces=new T.Mesh(planes,shader(storm+wake,`
    in vec2 stroke;
    flat in vec3 shade;
    out vec4 rgba;
    void main(){
      float w=stroke.x,t=stroke.y;
      float plume=hill(w,.55)*.041+hill(w,.081)*.55+.105*hill(abs(w)-.36,.044);
      rgba=vec4(shade*plume*sq(1.-t)*smoothstep(0.,.073,t),1.);
    }`,U))
  const group=new T.Group()
  traces.frustumCulled=rows.frustumCulled=false
  group.add(rows,traces)
  parent.add(group)
  return group
}

export function choir(parent,U,lite){
  const ranks=procession(parent,U,lite)
  const ribbon=trace(parent,U)
  const geo=shape(),dust=new T.InstancedBufferGeometry()
  const seeds=new Float32Array((lite?144:324)*3)
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
  dust.setAttribute('position',new T.BufferAttribute(seeds,3))
  const attrs=['anchor','axis','across'].map(name=>{
    const att=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    att.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name,att)
    dust.setAttribute(name,att)
    return att
  })
  geo.instanceCount=dust.instanceCount=count
  const mesh=new T.Mesh(geo,shader(vert,frag,U,{side:T.FrontSide}))
  const sparks=new T.Points(dust,shader(dustVertex,fleck,U))
  mesh.frustumCulled=sparks.frustumCulled=false
  parent.add(mesh,sparks)
  const [anchor,axis,across]=attrs.map(a=>a.array)
  return (dt,state)=>{
    ranks.visible=state.age<3.37
    for(let i=0;i<count;i++)locate(i,state,U.levels.value,U.narrow.value,anchor,axis,across)
    for(const att of attrs)att.needsUpdate=true
    ribbon(dt,anchor,axis,across)
  }
}
