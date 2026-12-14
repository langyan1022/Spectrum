import * as T from 'three'
import {shader,seeds} from './light.js'
import {currents} from './history.js'
import {beads} from './beads.js'
import {clamp,ramp} from './dance.js'
import trace from './trace.glsl?raw'
import streams from './streams.glsl?raw'
import drops from './drops.vert?raw'
import density from './density.frag?raw'
import rills from './rills.vert?raw'
import fleck from './fleck.frag?raw'
import pool from './pool.frag?raw'

const poolVertex=`
in vec3 position;
out vec2 loc;
uniform mat4 hip;
void main(){
  loc=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(hip[3].x+loc.x,.006,hip[3].z+loc.y,1.);
}`

function channels(scale){
  const array=[]
  function strand(type,side,i,n){
    const count=Math.round(n*scale)
    for(let p=0;p<count;p++)array.push(type,side,i,p/count)
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)strand(0,s,i,487)
    for(let i=0;i<7;i++)strand(1,s,i,486)
    for(let i=0;i<8;i++)strand(2,s,i,677)
    for(let i=0;i<9;i++)strand(3,s,i,958)
    for(let i=0;i<7;i++)strand(4,s,i,842)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('line',new T.Float32BufferAttribute(array,4))
  g.setDrawRange(0,array.length/4)
  return g
}

export function dancer(parent,U,index,lite){
  const group=new T.Group(),path=currents()
  const scale=(index?.666:1)*(lite?.61:1)
  const u={...U,track:{value:path.map},budget:{value:scale},variant:{value:[.5,.028,.972][index]}}
  const names=['hip','chest','head','visible','leap','speed','sway','trail','phase','mirror']
  for(const key of [...names,'handSpeed','force','confluence','fraction'])u[key]={value:0}
  function add(object,layer=0){
    object.layers.set(layer)
    object.frustumCulled=false
    group.add(object)
  }
  const field=shader(trace+streams+drops,density,u)
  add(new T.Points(seeds(Math.floor(86500*scale),7013+index),field),1)
  add(new T.Points(channels(scale),shader(trace+streams+rills,density,u)),1)
  const lights=shader('#define GLEAM\n'+trace+streams+drops,fleck,u)
  add(new T.Points(seeds(Math.floor(44300*scale),8179+index),lights))
  add(new T.Mesh(new T.PlaneGeometry(4.24,4.24),shader(poolVertex,trace+pool,u)))
  const splash=beads(add,u,index)
  parent.add(group)
  let fresh=true
  return (dt,s,p)=>{
    group.visible=p.visible>.001
    if(!group.visible){fresh=true;return}
    const {handSpeed,fraction}=path.sample(p,s,dt,fresh)
    for(const key of names)u[key].value=p[key]
    u.handSpeed.value=handSpeed
    u.fraction.value=fraction
    u.force.value=clamp(.41*handSpeed+.32*p.speed+.46*s.accent+.27*s.bloom+.32*s.flash)
    const rise=index?p.visible:ramp(.02,1.16,s.time/(s.quietMotion?.24:1))
    u.confluence.value=rise
    splash(s,p,fresh)
    fresh=false
  }
}
