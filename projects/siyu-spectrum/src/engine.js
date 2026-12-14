import * as T from 'three'
import {shader,seeds,quadVertex} from './light.js'

export const solid={depthTest:true,depthWrite:true,transparent:false,blending:T.NoBlending}
export const veil={depthTest:true,blending:T.NormalBlending}
export const matrices=`
uniform mat4 projectionMatrix,modelViewMatrix;
vec4 clip(vec3 p){return projectionMatrix*modelViewMatrix*vec4(p,1.);}
`
export function surface(parent,geo,u,vert,frag,style=solid,order=0){
  const m=new T.Mesh(geo,shader(matrices+vert,frag,u,style))
  m.frustumCulled=false
  m.renderOrder=order
  parent.add(m)
  return m
}
export function backdrop(parent,u,frag){
  const m=new T.Mesh(new T.PlaneGeometry(2,2),shader(quadVertex,frag,u,{...solid,depthTest:false,depthWrite:false}))
  m.frustumCulled=false
  m.renderOrder=-100
  parent.add(m)
}
export const spark=`
in vec3 glow;
out vec4 rgba;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  if(r>=1.)discard;
  float star=bell(q.x*22.)+bell(q.y*22.);
  float shape=exp(-r*12.)+.23*exp(-r*4.)+.26*star*(1.-r);
  rgba=vec4(glow*shape,1.);
}`
export function points(parent,count,u,vert,frag=spark,depth=true,order=4){
  const m=new T.Points(typeof count==='number'?seeds(count,count*5+133):count,shader(matrices+`
    in vec4 aSeed;
    out vec3 glow;
    void emit(vec3 p,float size,vec3 c){
      gl_Position=clip(p);
      gl_PointSize=clamp(size*pixels*4.8/max(.04,gl_Position.w),1.,190.);
      glow=c;
    }
  `+vert,frag,u,{depthTest:depth}))
  m.frustumCulled=false
  m.renderOrder=order
  parent.add(m)
  return m
}
export function geometry(data,indices){
  const g=new T.BufferGeometry()
  for(const [name,[a,n]] of Object.entries(data))g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  if(indices)g.setIndex(indices)
  const length=Object.values(data)[0]
  g.setDrawRange(0,indices?indices.length:length[0].length/length[1])
  return g
}
export function grid(count,width,height){
  const data=[],indices=[]
  for(let j=0;j<count;j++){
    for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
      const i=data.length/3
      data.push(x/width,y/height,j)
      if(x&&y)indices.push(i-width-2,i-width-1,i,i-width-2,i,i-1)
    }
  }
  return geometry({aGrid:[data,3]},indices)
}
export function stardust(group,u,hue=0){
  points(group,2650,{...u,tint:{value:hue}},`
    uniform float tint;
    void main(){
      float id=aSeed.w;
      vec3 p=(aSeed.xyz-.5)*vec3(7.6,4.2,5.2);
      p.y=mod(p.y+pathTime*(.018+.038*id),4.2)-2.1;
      p.x+=sin(p.y*2.+time*.18+id*66.)*.145;
      float f=.5+.5*sin(time*(.7+id*2.)+id*326.);
      float l=level(id*64.);
      float size=1.2+id*id*2.7+9.*pow(id,51.);
      vec3 c=mix(mix(amber,ivory,id),mix(ice,jade,id),tint);
      emit(p,size*(.77+.33*l),c*(.026+.33*f*f+.41*l)*(.5+id*.5));
    }`)
}
