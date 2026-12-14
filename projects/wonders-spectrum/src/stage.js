import * as T from 'three'
import {shader,seeds,quadVertex} from '../../siyu-spectrum/src/light.js'
export {T,seeds}
export const TAU=2*Math.PI
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export function random(seed=48){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
}
export function makeGrain(){
  const rand=random(219)
  const data=Uint8Array.from({length:256*256*4},()=>rand()*256)
  const tex=new T.DataTexture(data,256,256,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}
export const surface={transparent:false,depthTest:true,depthWrite:true,blending:T.NoBlending}
export const veil={transparent:true,depthTest:true,depthWrite:false,blending:T.NormalBlending}
const common=`
  uniform mat4 projectionMatrix,modelViewMatrix,viewMatrix,modelMatrix;
  uniform vec3 cameraPosition;
  uniform float ratio,bar,moment,eventId,charge,hush;
  uniform sampler2D grain;
  float rnd(vec2 p){return textureLod(grain,(p+.5)/256.,0.).r;}
  float field(vec2 p){
    vec2 f=fract(p);return rnd(floor(p)+f*f*(3.-2.*f));
  }
  float fb(vec2 p){
    float v=0.,w=.52;
    for(int i=0;i<6;i++){
      v+=w*field(p);
      p=mat2(1.67,1.21,-1.21,1.67)*p+17.35;w*=.49;
    }
    return v;
  }
  vec3 star(vec2 p,float s,float par){
    p=p*s+par*look.xy;
    vec2 id=floor(p);float n=hash2(id+3.);
    vec2 d=fract(p)-.14-.72*vec2(hash2(id+9.),hash2(id-12.));
    return mix(vec3(.34,.62,1.),ivory,hash2(id-90.))*pow(n,13.)*exp(-dot(d,d)*648.)
      *(.58+.37*sin(time*1.6+n*824.)+air*level(n*59.));
  }
  vec2 screen(vec2 p){return (p-.5)*vec2(ratio,1.);}
  vec4 project(vec3 p){return projectionMatrix*modelViewMatrix*vec4(p,1.);}
  float sq(float x){return x*x;}
  float ramp(float a,float b,float x){float v=sat((x-a)/(b-a));return v*v*(3.-2.*v);}
  float halo(float x,float width){return 1./(1.+sq(x/width));}
`
export const dots=`
  in vec3 tint;
  out vec4 rgba;
  void main(){
    vec2 v=gl_PointCoord*2.-1.;
    float r=dot(v,v);
    if(r>1.)discard;
    rgba=vec4(tint*(.76*exp(-3.8*r)+.24*(1.-r)),1.);
  }`
export function attributes(geometry,props){
  for(const [key,[arr,n]] of Object.entries(props)){
    geometry.setAttribute(key,new T.BufferAttribute(arr instanceof Float32Array?arr:new Float32Array(arr),n))
  }
  return geometry
}
export function rig(scene,camera,u){
  function material(vert,frag,options={},uniforms={}){
    return shader(common+vert,common+frag,{...u,...uniforms},options)
  }
  function add(g,m,parent=scene,Type=T.Mesh,order=1){
    const obj=new Type(g,m)
    obj.frustumCulled=false;obj.renderOrder=order;parent.add(obj)
    return obj
  }
  function sky(fragment,extra={}){
    const mat=material(quadVertex,'in vec2 uv;out vec4 rgba;\n'+fragment,
      {transparent:false,blending:T.NoBlending},extra)
    return add(new T.PlaneGeometry(2,2),mat,scene,T.Mesh,-200)
  }
  function points(n,vert,options={}){
    const {geometry=seeds(n,options.seed||121),fragment=dots,parent=scene,order=8,props={},extra={}}=options
    return add(geometry,material('in vec4 aSeed;out vec3 tint;\n'+vert,fragment,{depthTest:true,...props},extra),parent,T.Points,order)
  }
  function orbit(s,distance,yaw=0,pitch=.04,target=[0,0,0],drag=1,portrait=.67){
    const v=u.look.value
    yaw+=v.x*drag;pitch+=v.y*drag
    const d=distance*Math.max(1,portrait/Math.max(.36,s.aspect))
    camera.position.set(d*Math.sin(yaw)*Math.cos(pitch),d*Math.sin(pitch),d*Math.cos(yaw)*Math.cos(pitch))
    camera.position.x+=target[0];camera.position.y+=target[1];camera.position.z+=target[2]
    camera.lookAt(...target)
    camera.updateMatrixWorld()
  }
  function fog(color,count=3600,speed=.15){
    return points(count,`
    void main(){
      vec3 v=aSeed.xyz;
      float q=fract(v.y+pathTime*${speed.toFixed(3)}*(.12+v.z)*.15);
      vec3 p=vec3((v.x-.5)*36.+sin(aSeed.w*45.+time*.48),q*17.-8.5,17.*v.z-9.);
      gl_Position=project(p);
      gl_PointSize=clamp(pixels*(1.+4.*pow(aSeed.w,8.))*12./max(1.,gl_Position.w),.85,12.);
      tint=vec3(${color})*sin(PI*q)*(.08+.72*pow(v.z,3.))*(.58+.42*sin(9.*v.x+time*1.5)+level(v.x*64.));
    }`)
  }
  return {scene,camera,u,material,add,sky,points,orbit,fog}
}
