import * as T from 'three'
import {shader,seeds} from './light.js'
import metal from './relic.frag?raw'
import fleck from './fleck.frag?raw'
import stars from './stars.vert?raw'
import spiral from './spiral.glsl?raw'
import veil from './veil.frag?raw'

import {ornament} from './ornament.js'

// 将中轴、云纹、金饰、悬玉放进同一组顶点，按表面选择材质。
function sculpture(){
  const vertices=[],alloys=[]
  function part(source,alloy,x=0,y=0,z=0){
    const geo=source.index?source.toNonIndexed():source
    geo.translate(x,y,z)
    for(const v of geo.attributes.position.array)vertices.push(v)
    for(let i=0;i<geo.attributes.position.count;i++)alloys.push(alloy)
  }
  function stroke(path,r,alloy=1){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    part(new T.TubeGeometry(curve,Math.max(16,path.length*4),r,6,false),alloy)
  }
  function hoop(x,y,z,r,t,m=1){
    part(new T.TorusGeometry(r,t,8,56),m,x,y,z)
  }
  function relief(shape,depth,alloy,bevel=.004,z=0){
    const solid=new T.ExtrudeGeometry(shape,{curveSegments:18,depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2})
    part(solid,alloy,0,0,z-depth*.5)
  }
  // 横截面的折面分别反射天光、云海和中心的星辉。
  const slice=[[-1,0],[-.69,.77],[-.52,.94],[-.47,.8],[-.414,.98],[0,1.08],[.414,.98],[.47,.8],[.52,.94],[.69,.77],[1,0]]
  for(const face of [-1,1]){
    const sections=[[-.96,.0002,.001],[-.773,.046,.021],[-.37,.058,.027],[.12,.066,.031],[.32,.07,.034],[.409,.064,.03]]
    for(let n=1;n<sections.length;n++){
      const row=k=>slice.map(([a,b])=>[a*sections[k][1],sections[k][0],b*sections[k][2]*face])
      const p=row(n-1),q=row(n)
      for(let i=0;i<slice.length-1;i++){
        const m=[0,2,4,1,2,2,1,4,2,0][i]
        for(const v of [p[i],p[i+1],q[i+1],p[i],q[i+1],q[i]]){
          vertices.push(...v)
          alloys.push(m)
        }
      }
    }
  }
  for(const s of [-1,1]){
    stroke([[.07*s,.331,0],[.066*s,.12,0],[.058*s,-.37,0],[.046*s,-.773,0],[0,-.961,0]],.002,4)
  }
  ornament({part,stroke,hoop,relief})
  const model=new T.BufferGeometry()
  model.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  model.setAttribute('alloy',new T.Float32BufferAttribute(alloys,1))
  return model
}

function letters(text){
  const paper=document.createElement('canvas')
  paper.width=256
  paper.height=text.length*256
  const ink=paper.getContext('2d')
  ink.font='226px STXingkai, 华文行楷, STKaiti, KaiTi, serif'
  ink.textAlign='center'
  ink.textBaseline='middle'
  ink.fillStyle='white'
  Array.from(text).forEach((c,i)=>ink.fillText(c,128,i*256+142,246))
  const tex=new T.CanvasTexture(paper)
  tex.anisotropy=8
  return tex
}

export function relic(root,U,lite){
  const shrine=new T.Group()
  root.add(shrine)
  const mesh=new T.Mesh(sculpture(),shader(`
    in vec3 position;
    in float alloy;
    out vec3 p,eye;
    flat out float kind;
    void main(){
      kind=alloy;
      p=position;
      vec4 v=modelViewMatrix*vec4(p,1.);
      eye=v.xyz;
      gl_Position=projectionMatrix*v;
    }`,metal,{...U,script:{value:letters('萬劍歸宗')},chop:{value:letters('蜀山')}},
    {depthWrite:true,transparent:false,blending:T.NoBlending}))
  shrine.add(mesh)
  const sheet=new T.PlaneGeometry(1,1,168,22)
  for(const side of [0,1]){
    const strand=new T.Mesh(sheet,shader(spiral+`
      in vec2 uv;
      uniform float band;
      out vec3 st;
      out float energy;
      void main(){
        st=vec3(uv.x,uv.y*2.-1.,band);
        vec3 p=spiral(st.x,st.y,band);
        energy=translucence(p)*smoothstep(0.,.24,sin(PI*st.x))*(1.-smoothstep(.69,1.,abs(st.y)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,veil,{...U,band:{value:side}}))
    strand.frustumCulled=false
    shrine.add(strand)
  }
  for(const [layer,count] of [56600,21300,14500,4].entries()){
    const points=new T.Points(seeds(lite&&layer!==3?count/2:count,90+layer),
      shader(spiral+stars,fleck,{...U,layer:{value:layer}}))
    points.frustumCulled=false
    shrine.add(points)
  }
  return shrine
}
