import * as T from 'three'
import {surface,grid,backdrop,points,stardust,geometry} from './engine.js'
import space from './space.glsl?raw'
import atlas from './atlas.frag?raw'
import metal from './metal.frag?raw'
import sphere from './planet.frag?raw'
import jewels from './jewels.frag?raw'
import {randomSource} from './random.js'

export const houses='角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
function lettering(){
  const canvas=document.createElement('canvas')
  canvas.width=4096;canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='white'
  c.font='bold 104px STKaiti, KaiTi, SimSun, serif'
  c.textAlign='center'
  c.textBaseline='middle'
  c.scale(.506,1)
  for(let i=0;i<28;i++)c.fillText(houses[i],(i+.5)*4096/28/.506,66)
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=T.RepeatWrapping
  tex.anisotropy=8
  return tex
}
const bandVertex=`
  in vec3 aGrid;
  uniform vec3 form;
  out vec3 point;
  out vec3 uvw;
  void main(){
    float a=aGrid.x*TAU;
    float cross=aGrid.y*TAU;
    vec2 shape=vec2(cos(cross),sin(cross));
    shape=sign(shape)*pow(abs(shape),vec2(.31));
    vec3 p=vec3(rot(a)*vec2(form.x+form.y*shape.x,0.),form.z*shape.y);
    uvw=vec3(aGrid.x,shape);
    point=(modelViewMatrix*vec4(p,1.)).xyz;
    gl_Position=clip(p);
  }`
const starVertex=`
  uniform float orbit;
  void main(){
    float a=aSeed.x*TAU+.38*pathTime;
    float r=orbit+.009*(aSeed.y-.5);
    vec3 p=vec3(r*sin(a),r*cos(a),.017+.002*aSeed.w);
    float brightness=.067+.34*level(64.*aSeed.x)+pow(.5+.5*cos(3.*a-.14*time),17.);
    emit(p,1.+aSeed.w*4.2,mix(jade,ivory,aSeed.y)*brightness);
  }`
function dial(mount,u){
  const ring=new T.Group()
  mount.add(ring)
  const glyph={value:lettering()}
  function hoop(r,w,thickness,type){
    const g=new T.Group()
    g.userData.radius=r
    ring.add(g)
    surface(g,grid(1,384,24),{...u,form:{value:new T.Vector3(r,w,thickness)},kind:{value:type},glyph},bandVertex,metal)
    points(g,1100,{...u,orbit:{value:r+w+.013}},starVertex)
    return g
  }
  const rings=[hoop(.925,.046,.019,0),hoop(.823,.025,.019,1),hoop(.739,.026,.016,2),
    hoop(.657,.024,.016,3),hoop(.574,.016,.016,4),hoop(.445,.016,.012,5)]
  const satellite=new T.SphereGeometry(1,40,24)
  for(let j=1;j<rings.length;j++){
    const radius=rings[j].userData.radius
    const a=2.39*j+.47
    const local={...u,order:{value:j},offset:{value:a},orbit:{value:radius}}
    const body=surface(rings[j],satellite,local,`
      in vec3 position,normal;
      out vec3 N,P;
      void main(){
        P=position;
        N=mat3(modelViewMatrix)*normal;
        gl_Position=clip(position);
      }`,jewels)
    body.position.set(radius*Math.cos(a),radius*Math.sin(a),0)
    body.scale.setScalar(.064-.004*j)
    points(rings[j],1080,local,`
      uniform float order,offset,orbit;
      void main(){
        float t=aSeed.y;
        float a=offset+(mod(order,2.)<.5?1.:-1.)*t*1.42;
        float r=orbit+(.026*(1.-t)+.012*t)*cos(26.*t+pathTime*1.8)+.018*(aSeed.w-.5);
        vec3 p=vec3(r*cos(a),r*sin(a),.019+.035*sin(t*16.+pathTime)*(1.-t)+aSeed.z*.008);
        float f=power2(1.-t)*(.39+.63*level(order*12.)+.44*surge);
        emit(p,1.+3.21*aSeed.x,mix(amber,ice,mod(order,2.))*f);
      }`)
  }
  surface(rings[0],grid(64,3,5),u,`
    in vec3 aGrid;
    out vec3 coord;
    void main(){
      float i=aGrid.z,t=aGrid.y;
      float l=level(i);
      float r=.977+t*(.046+.071*l+.021*surge);
      float a=i*TAU/64.+(aGrid.x-.5)*.063;
      coord=vec3(l,t,aGrid.x);
      gl_Position=clip(vec3(cos(a)*r,sin(a)*r,.006));
    }`,`
    in vec3 coord;
    out vec4 rgba;
    void main(){
      float f=1.-smoothstep(coord.x,coord.x+.094,coord.y);
      float bars=smoothstep(.23,.37,fract(coord.z*4.));
      vec3 hue=mix(ice,ivory,smoothstep(.18,.91,coord.y));
      rgba=vec4(hue*bars*(.17+.84*f+surge*.49)*(.78+.61*coord.x),1.);
    }`,{depthTest:true})
  // 随外环旋转的星官图案。每个扇区连接一组独立的星点。
  const rng=randomSource(287)
  const stars=[],ids=[],lines=[],links=[]
  for(let i=0;i<28;i++){
    const start=(i+.5)*Math.PI/14
    const count=3+Math.floor(rng()*5)
    let prev=null
    for(let j=0;j<count;j++){
      const a=start+(rng()-.5)*.123
      const r=1.085+.214*j/count+rng()*.063
      const p=[r*Math.cos(a),r*Math.sin(a),.042]
      stars.push(...p)
      ids.push(i,rng(),rng(),rng())
      if(prev){lines.push(...prev,...p);links.push(i,i)}
      prev=p
    }
  }
  const connect=geometry({position:[lines,3],house:[links,1]})
  const threads=new T.LineSegments(connect,new T.RawShaderMaterial({
    glslVersion:T.GLSL3,uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`precision highp float;
    uniform mat4 projectionMatrix,modelViewMatrix;
    in vec3 position;
    in float house;
    uniform float levels[64],surge;
    out float light;
    void main(){
      light=.12+.48*levels[int(house*2.26)]+.64*surge;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`precision highp float;
    in float light;
    out vec4 color;
    void main(){color=vec4(vec3(.19,.46,.68)*light,1.);}`
  }))
  threads.frustumCulled=false
  rings[0].add(threads)
  points(rings[0],geometry({position:[stars,3],aSeed:[ids,4]}),u,`
    in vec3 position;
    void main(){
      float amp=level(aSeed.x*2.26);
      float chain=pow(.5+.5*cos(aSeed.x*TAU/28.-pathTime*1.07),21.);
      float v=.22+amp*.7+chain+surge;
      emit(position,5.+6.*aSeed.y+v*4.,mix(ice,ivory,aSeed.z)*v*2.7);
    }`)
  return rings
}
export function huntian({scene,mount,u}){
  backdrop(scene,u,space+atlas)
  const rings=dial(mount,u)
  const core=new T.Group()
  mount.add(core)
  surface(core,new T.SphereGeometry(.297,112,72),u,`
    in vec3 position,normal;
    out vec3 N,P;
    void main(){
      P=position/.297;
      N=normalize(mat3(modelViewMatrix)*normal);
      gl_Position=clip(position);
    }`,space+sphere)
  points(mount,21900,u,`
    void main(){
      float a=TAU*aSeed.x+.18*pathTime;
      float d=aSeed.y;
      float r=.316+.053*d*d+.08*pow(aSeed.z,19.);
      vec3 p=vec3(r*cos(a),r*sin(a),(.42-d)*.156);
      p.yz=rot(.6*sin(a*4.+time*.42)*d)*p.yz;
      float v=(.13+.46*level(aSeed.x*64.)+.13*kick)*(.57+.43*cos(d*15.+a*6.-time));
      emit(p,1.3+aSeed.w*2.85,mix(ice,jade,d)*v);
    }`)
  points(mount,9710,u,`
    void main(){
      float f=fract(aSeed.z+pathTime*.14);
      float id=floor(aSeed.x*28.);
      float a=(id+.5)*TAU/28.+.48*sin(f*PI)*sin(time*.48+id)+.024*aSeed.y-.012;
      float r=.312+.592*f;
      vec3 p=vec3(cos(a)*r,sin(a)*r,(aSeed.w-.5)*.042+.181*sin(f*PI));
      emit(p,(1.2+4.*aSeed.y)*(1.+pulse),mix(jade,ivory,f)*
        (.034+.084*level(id*2.26)+.88*surge)*sin(PI*f));
    }`)
  stardust(mount,u,.86)
  return {fit:1.,frame(t,travel,view,e,a){
    const aspect=u.viewport.value.x/u.viewport.value.y
    const balance=T.MathUtils.smoothstep(aspect,.8,1.31)
    mount.scale.setScalar(.945-.098*balance)
    mount.position.y=.051*balance
    const lock=e.surge
    for(const [i,g] of rings.entries()){
      const s=i%2===0?1:-1
      if(i===0){
        g.rotation.set(.097+.073*Math.sin(.187*travel),.132*Math.sin(.181*travel),.057*travel)
      }else{
        const angle=.28*i+travel*(.111+.018*i)+.42
        const tilt=(1.1+.43*Math.cos(1.77*i+travel*.131))*(1.-lock*.953)
        g.rotation.set(tilt,0,s*(angle+i*.87),'ZXY')
        g.rotateZ(travel*s*.37)
        g.scale.setScalar(1.+.023*e.pulse+.018*a.kick)
      }
    }
    core.rotation.set(.35+.13*Math.sin(.39*travel),.28*travel,-.35)
    core.scale.setScalar(1.+.052*a.bass+.056*e.pulse+.07*lock)
    mount.rotation.z+=.072*Math.sin(t*.13)
  }}
}
