import {T,attributes} from '../stage.js'
import {skyLight,mote,surfaceSamples,reflected} from './brush.js'
import raw from './feline.txt?raw'

// Amil《Running Tiger》，CC BY 4.0。中立体态与纹路的生成过程见 tools/baihu.mjs。
// 将四关节共同影响的整张体表变形一次。虎纹、倒影、须毛均附着在同一连续表面上。
export function whiteTiger(ctx){
  const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
  const d=new DataView(bytes.buffer)
  const n=d.getUint16(0,true),nb=d.getUint16(2,true),ni=d.getUint32(4,true)
  const rest=new Float32Array(3*n),uv=new Float32Array(2*n)
  const joints=new Uint8Array(4*n),weights=new Float32Array(4*n)
  const base=Array.from({length:nb},(_,i)=>new T.Vector3().fromArray(new Float32Array(bytes.buffer,8+12*i,3)))
  const bones=base.map(()=>new T.Matrix4())
  let k=8+12*nb
  for(let i=0;i<n;i++,k+=18){
    for(let j=0;j<3;j++)rest[3*i+j]=d.getInt16(k+2*j,true)/128
    const total=bytes[k+10]+bytes[k+11]+bytes[k+12]+bytes[k+13]
    for(let j=0;j<4;j++){
      joints[4*i+j]=bytes[k+6+j]
      weights[4*i+j]=bytes[k+10+j]/total
    }
    uv[2*i]=d.getUint16(k+14,true)/65535
    uv[2*i+1]=d.getUint16(k+16,true)/65535
  }
  const indices=new Uint16Array(bytes.buffer,k,ni)
  k+=ni*2
  const count=182000
  const {sample,tris}=surfaceSamples(indices,rest,3,count,741)
  const details=new Float32Array(count*4)
  for(let i=0;i<count;i++){
    const u=sample[4*i],v=sample[4*i+1],w=1-u-v
    const a=tris[i*3],b=tris[i*3+1],c=tris[i*3+2]
    const x=Math.min(511,Math.floor(512*(uv[2*a]*u+uv[2*b]*v+uv[2*c]*w)))
    const y=Math.min(511,Math.floor(512*(uv[2*a+1]*u+uv[2*b+1]*v+uv[2*c+1]*w)))
    details[4*i+3]=((bytes[k+y*128+(x>>2)]>>((x%4)*2))&3)/3
    for(let j=0;j<3;j++)details[4*i+j]=rest[3*a+j]*u+rest[3*b+j]*v+rest[3*c+j]*w
  }
  const buffer=new Float32Array(4096*4)
  const poses=new T.DataTexture(buffer,1024,4,T.RGBAFormat,T.FloatType)
  const extra={poses:{value:poses},head:{value:bones[6]},spine:{value:bones[3]}}
  const code=skyLight+`
    uniform highp sampler2D poses;
    uniform mat4 head,spine;
    vec3 joint(int i){return texelFetch(poses,ivec2(i%1024,i/1024),0).xyz;}
  `
  // 只遮住重叠的背面光点，水光穿过虎纹之间的空隙。体表不写入任何底色。
  const shape=attributes(new T.BufferGeometry(),{position:[rest,3]})
  shape.setIndex(new T.BufferAttribute(indices,1))
  ctx.add(shape,ctx.material(code+`
    out float cover;
    void main(){
      vec3 p=joint(gl_VertexID);
      gl_Position=project(p);
      gl_Position.z+=.012/max(1.,gl_Position.w);
      cover=mist(p)*ramp(3.2,4.7,birth);
    }`,`in float cover;out vec4 rgba;
    void main(){if(cover<.09)discard;rgba=vec4(0.);}`,
    {depthTest:true,depthWrite:true,colorWrite:false},extra),ctx.scene,T.Mesh,3)
  const g=attributes(new T.BufferGeometry(),{triangle:[tris,3],aSeed:[sample,4],mark:[details,4]})
  g.setDrawRange(0,count)
  reflected(ctx,count,'#define FAMILY 1\n'+code+mote+`
    in vec3 triangle;
    in vec4 mark;
    void main(){
      vec3 a=joint(int(triangle.x)),b=joint(int(triangle.y)),c=joint(int(triangle.z));
      vec3 p=a*aSeed.x+b*aSeed.y+c*(1.-aSeed.x-aSeed.y);
      vec3 normal=normalize(cross(b-a,c-a)+vec3(.0000001));
      vec3 eye=normalize(cameraPosition-p);
      float edge=pow(1.-abs(dot(eye,normal)),1.8);
      float crown=ramp(95.,115.,mark.z)*ramp(51.,74.,mark.y);
      float band=level(16.+floor(15.99*fract((mark.z+85.)*.004)));
      float curl=sin(3.7*time+mark.y*.31+mark.z*.063+5.*aSeed.z);
      float wisp=pow(aSeed.z,5.)*(1.-.68*crown);
      float light=shine(aSeed.w);
      vec3 forward=normalize(spine[2].xyz);
      vec3 across=normalize(spine[0].xyz);
      float x=abs(mark.x),y=mark.y,z=mark.z;
      float beard=crown*ramp(10.,19.,x)*ramp(108.,88.,y);
      // 保留着力点，肩背和尾部的光尘顺着脊线流散；不同频段分别经过各段虎纹。
      float wind=ramp(9.,41.,y)*(1.-.81*crown);
      float phase=.091*z+sin(.164*y+.029*z)+.041*x-time*2.34;
      float stream=bell(3.4*sin(phase));
      float veil=.5+.5*sin(.24*y+.126*z+2.3*sin(.048*z-time*1.7)+.08*x);
      float drift=wisp*wind*(.52+.53*band+.45*pull+.91*release);
      float lengthen=(.044+.32*wisp+.195*beard)*aSeed.w;
      p+=normal*lengthen;
      p-=forward*(drift*(1.19+.42*veil)+.4*beard*aSeed.z);
      p+=across*(sign(mark.x)*beard*.19+.22*drift*curl);
      p.y+=drift*(.24+.49*curl)-beard*.33*aSeed.z;
      float stripe=.018+.96*sq(mark.w);
      // 眉间深色王纹和眼下泪纹，转头时仍留出颧弓和鼻梁的轮廓。
      float brow=ramp(102.,108.,y)*ramp(16.,10.,x)*ramp(136.,143.,z);
      float tiger=abs(fract(.223*(y-.24*x+.13*z+.63*sin(.58*x)))-.5);
      stripe=mix(stripe,ramp(.095,.21,tiger)*ramp(.47,1.34,x),brow);
      stripe*=1.-.84*bell((x-6.7+(.17*(y-97.)))*.81)*ramp(150.,154.,z)*ramp(104.,98.,y);
      float throat=ramp(80.,65.,y)*ramp(109.,127.,z);
      stripe=mix(stripe,.52,throat);
      float socket=length(vec3((x-9.6)*.76,1.24*(y-101.23)-.32*(x-9.6),z-151.35));
      stripe*=ramp(2.,4.2,socket);
      float stare=bell(length(vec3((x-9.6)*.53,1.47*(y-101.3)-.45*(x-9.6),.59*(z-151.8))));
      float wave=bell(4.*sin(.036*z-time*1.71+.012*y));
      vec3 silver=mix(vec3(.21,.49,.97),vec3(.88,.975,1.12),.44+.36*edge+.17*curl);
      float value=(.088+.28*edge+.39*light+.092*wave+.24*stream)*(.72+.41*band+.18*release);
      value*=stripe*(1.-.12*crown)+.047*edge;
      value*=mix(.26+1.05*veil,1.,.52*crown);
      float star=pow(aSeed.w,13.)*(.62+.78*stream);
      value+=star*stripe*(.38+.45*band);
      // 暗纹留空，背脊的碎银光顺着肩峰向两肋分叉。
      float ribs=ramp(37.,68.,y)*ramp(-72.,-44.,z)*ramp(105.,73.,z);
      float arc=.255*z+.064*y+.86*sin(.081*z+.085*y)+.005*x*x;
      float fur=bell(4.7*sin(arc))+.44*bell(6.8*sin(arc+.57+.019*y));
      value+=ribs*fur*(.24+.47*light+.33*band)*(.46+.54*stripe);
      value*=1.+.24*crown+.22*ribs;
      silver=mix(silver,vec3(.38,.79,1.24),sat(ribs*fur*.8));
      silver=mix(silver,vec3(.91,.83,.58),.39*star);
      vec3 rgb=silver*value+vec3(3.1,1.28,.16)*stare*1.59;
      lightPoint(p,rgb,1.04+.47*light+.27*edge+.55*star+.086*crown);
    }`,g,extra)
  // 虎须与鬓毛顺着面颊的切线穿出，由头部矩阵直接带动。
  ctx.points(7800,'#define FAMILY 1\n'+code+mote+`
    void main(){
      float side=gl_VertexID%2==0?-1.:1.;
      float i=floor(8.*aSeed.y),t=aSeed.x;
      vec3 q=vec3(6.5,88.+.7*i,160.-.32*i);
      q+=vec3((21.+i)*t,(i-4.)*2.2*t-4.*t*t,-19.*t*t);
      q.x*=side;
      vec3 p=(head*vec4(q,1.)).xyz;
      p.y+=t*t*.047*sin(3.*time+i);
      lightPoint(p,mix(ice,ivory,.58)*(.16+.23*shine(aSeed.w))*sq(1.-t),1.12);
    }`,{extra,seed:506})
  return {base,bones,paint(){
    for(let i=0;i<n;i++){
      const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2]
      let X=0,Y=0,Z=0
      for(let j=i*4;j<i*4+4;j++){
        const w=weights[j]
        if(!w)continue
        const a=bones[joints[j]].elements
        X+=w*(x*a[0]+y*a[4]+z*a[8]+a[12])
        Y+=w*(x*a[1]+y*a[5]+z*a[9]+a[13])
        Z+=w*(x*a[2]+y*a[6]+z*a[10]+a[14])
      }
      buffer[4*i]=X;buffer[4*i+1]=Y;buffer[4*i+2]=Z
    }
    poses.needsUpdate=true
  }}
}
