import {T,random,attributes} from './stage.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import horse from '../art/steed.glb?url'

// 在骨骼姿态上采样。各个距离共用同一组星尘坐标，接近时逐渐显出更多光点。
export async function gallop(u){
  const {scene,animations}=await new GLTFLoader().loadAsync(horse)
  const clip=T.AnimationClip.findByName(animations,'Gallop')
  const mixer=new T.AnimationMixer(scene),parts=[],indices=[]
  mixer.clipAction(clip).play()
  let size=0
  scene.traverse(node=>{
    if(!node.isSkinnedMesh)return
    parts.push(node)
    for(const id of node.geometry.index.array)indices.push(id+size)
    size+=node.geometry.attributes.position.count
  })
  const width=2048,rows=Math.ceil(size/width),steps=36,atlas=new Float32Array(4*width*rows*steps)
  const p=new T.Vector3()
  for(let k=0;k<steps;k++){
    mixer.setTime(k*clip.duration/steps);scene.updateMatrixWorld(true)
    let cursor=k*4*width*rows
    for(const mesh of parts){
      const part=['Hair','Hooves','Muzzle','Eye_Black','Eye_White'].indexOf(mesh.material.name)+1
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld)
        atlas[cursor++]=p.x
        atlas[cursor++]=p.y
        atlas[cursor++]=p.z
        atlas[cursor++]=part
      }
    }
  }
  const map=new T.DataTexture(atlas,width,rows*steps,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  u.strideMap={value:map};u.rowCount={value:rows}
  const triangles=[],a=new T.Vector3(),b=a.clone(),c=a.clone()
  let total=0
  for(let i=0;i<indices.length;i+=3){
    a.fromArray(atlas,indices[i]*4);b.fromArray(atlas,indices[i+1]*4);c.fromArray(atlas,indices[i+2]*4)
    total+=b.sub(a).cross(c.sub(a)).length()
    triangles.push(total)
  }
  const rand=random(511)
  const count=65536,tri=new Float32Array(3*count),uv=new Float32Array(3*count)
  for(let i=0;i<count;i++){
    const x=rand()*total
    let lo=0,hi=triangles.length-1
    while(lo<hi){
      const m=(lo+hi)>>1
      if(triangles[m]<x)lo=m+1;else hi=m
    }
    const u=Math.sqrt(rand()),v=rand()
    for(let j=0;j<3;j++)tri[i*3+j]=indices[lo*3+j]
    uv.set([u*(1-v),u*v,rand()],3*i)
  }
  const surface=attributes(new T.InstancedBufferGeometry(),{triangle:[tri,3],weights:[uv,3]})
  const hair=[],threads=[]
  for(let i=0;i<size;i++)if(atlas[4*i+3]===1)hair.push(i)
  for(let i=0;i<112;i++){
    const root=hair[Math.floor(rand()*hair.length)]
    for(let j=0;j<20;j++)for(let k=0;k<2;k++)threads.push(root,(j+k)/20,i)
  }
  const strands=attributes(new T.InstancedBufferGeometry(),{strand:[threads,3]})
  strands.setDrawRange(0,threads.length/3)
  return {surface,strands}
}

export const ride=`
  uniform highp sampler2D strideMap;
  uniform int rowCount;
  uniform float runPhase,travel,drive,rush,throb;
  in vec4 offset,style,rank;
  vec4 fetchPoint(int id,int frame){
    return texelFetch(strideMap,ivec2(id%2048,frame*rowCount+id/2048),0);
  }
  vec4 posed(int id,float phase){
    float f=fract(phase)*36.;
    int a=int(f);
    return mix(fetchPoint(id,a),fetchPoint(id,(a+1)%36),fract(f));
  }
  vec3 world(vec3 p){
    p.xz=rot(style.y)*p.xz;
    return offset.xyz+p*offset.w;
  }
  vec3 radiance(){
    return mix(vec3(1.17,.46,.083),vec3(.088,.48,1.15),style.z)
      +rank.y*vec3(.23,.18,.068);
  }
  float footprint(float leg,float lag){
    float contact=leg<.5?.425:leg<1.5?.59:leg<2.5?.804:.913;
    return fract(style.x-contact-lag);
  }
`

export const grains=ride+`
  in vec3 triangle,weights;
  void main(){
    float amount=ramp(1.,.75,float(gl_VertexID)/style.w);
    if(amount<.001){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;tint=vec3(0.);return;}
    float q=weights.z,drift=pow(q,9.);
    float past=style.x-drift*.135;
    vec4 a=posed(int(triangle.x),past),b=posed(int(triangle.y),past),c=posed(int(triangle.z),past);
    vec3 loc=a.xyz*(1.-weights.x-weights.y)+b.xyz*weights.x+c.xyz*weights.y;
    vec3 normal=cross(b.xyz-a.xyz,c.xyz-a.xyz);
    normal/=max(.00001,length(normal));
    normal.xz=rot(style.y)*normal.xz;
    bool trail=a.w==1.;
    float spill=drift*(trail?4.8:.59)*(.76+.54*mid+.72*rush);
    loc.z-=spill;
    loc.x+=spill*(.19*sin(q*864.+pathTime*4.)+.11*rank.w);
    loc.y+=spill*.15*sin(q*176.-pathTime*6.);
    vec3 p=world(loc);
    float dotEye=abs(dot(normal,normalize(cameraPosition-p)));
    float contour=pow(1.-dotEye,2.32);
    float stream=sin(17.*loc.y+2.4*loc.z+2.*sin(3.1*loc.z+loc.x)+pathTime*3.);
    float lining=pow(abs(stream),13.);
    p+=normal*(.002+.017*lining+.012*air)*sin(time*4.+q*643.);
    gl_Position=project(p);
    float twinkle=pow(fract(713.13*q+.21*time+rank.z),6.);
    float power=.069+.67*contour+.095*lining+.26*float(trail)+1.15*twinkle;
    float energy=level(63.*fract(q*35.+rank.z));
    float hot=float(a.w>=4.)*1.47+float(a.w==2.)*.48*throb+float(a.w==3.)*.18;
    vec3 color=mix(radiance(),ivory,.29*twinkle+hot*.53);
    float near=ramp(16.,4.,-offset.z);
    float face=ramp(2.4,3.2,loc.z);
    tint=color*(power+hot)*(.83+.51*energy+.23*throb)*rank.x*amount*(1.+face*(.27+.64*near));
    gl_PointSize=clamp(pixels*(1.44+1.08*twinkle+.51*drift)*(.84+rank.y*.095+.38*near+.46*near*face),.91,6.3)*1.44;
  }`

export const starlight=`
  in vec3 tint;
  out vec4 rgba;
  void main(){
    vec2 v=gl_PointCoord*2.-1.;
    float r=dot(v,v);
    if(r>1.)discard;
    float light=.79*exp(-8.7*r)+.21*max(0.,1.-r*1.96);
    rgba=vec4(tint*light,.38*light+.18*sq(1.-r));
  }`

export const mane=ride+`
  in vec3 strand;out vec3 filament;
  void main(){
    float t=strand.y,k=hash(strand.z),a=TAU*k;
    vec3 p=posed(int(strand.x),style.x-t*.21).xyz;
    float spill=t*(.89+4.16*k)*(.8+.44*mid+.83*rush);
    p.z-=spill;
    p.y+=t*(.29+.44*sin(t*5.2-pathTime*6.+a*.39))+.09*t*spill;
    p.x+=t*(.27*cos(a+t*7.+pathTime*4.)+.13*sin(p.z+pathTime))+.16*spill*rank.w;
    gl_Position=project(world(p));
    filament=radiance()*pow(1.-t,1.52)*(.119+.13*level(63.*k))*rank.x*ramp(34.,16.,-offset.z);
  }`

// 依次取前后蹄触及云面的步态相位，释放的星屑留在蹄印处。
export const sparks=ride+`
  void main(){
    float leg=floor(aSeed.x*4.);
    float side=2.*mod(leg,2.)-1.;
    float front=step(1.5,leg);
    float t=footprint(leg,.092*aSeed.w);
    float f=pow(aSeed.z,2.)*(.62+throb*.45+.2*rush);
    float angle=TAU*aSeed.y;
    vec3 p=vec3(.42*side+t*(1.84*cos(angle)+side)*f,
      .073+t*(1.-t)*4.3*f,mix(.04,2.21,front)-t*(6.6+f*3.+1.2*sin(angle)));
    gl_Position=project(world(p));
    gl_PointSize=clamp(pixels*(.93+2.5*aSeed.w)*22./max(6.,-offset.z),.86,10.);
    tint=mix(radiance(),ivory,.42)*(.51+.58*throb)*rank.x*sq(1.-t)*ramp(78.,23.,-offset.z);
  }`

export const plumes=ride+`
  in vec3 position;
  out vec2 coord;
  out vec3 glow;
  out float t,seed;
  void main(){
    float leg=floor(float(gl_VertexID)/6.);
    float side=2.*mod(leg,2.)-1.;
    t=footprint(leg,0.);
    seed=leg*7.+rank.z*135.;
    vec3 anchor=vec3(.42*side+side*t*t*.81,-.06+t*.43,(leg>1.5?2.21:.04)-t*6.5);
    vec4 q=modelViewMatrix*vec4(world(anchor),1.);
    coord=position.xy;
    q.xy+=coord*vec2(1.2+t*3.84,.45+t*1.58)*(.97+.31*throb);
    gl_Position=projectionMatrix*q;
    glow=mix(radiance(),vec3(.28,.51,.91),.28+.36*t)*rank.x*
      (.55+.45*throb)*ramp(96.,42.,-offset.z)*ramp(.0,.086,t)*sq(1.-t);
  }`
export const plumeLight=`
  in vec2 coord;
  in vec3 glow;
  in float t,seed;
  out vec4 rgba;
  void main(){
    float f=fb(coord*vec2(5.,3.)+vec2(seed,-t*1.3));
    float radius=length(coord)+.19*(f-.5);
    float puff=ramp(.45,.04,radius)*sq(f)*1.45;
    rgba=vec4(glow*(puff+.25*halo(radius,.091)),1.);
  }`
