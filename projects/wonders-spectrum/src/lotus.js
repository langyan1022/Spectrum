import {T,random,seeds,attributes} from './stage.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import scan from '../art/seated.glb?url'

function script(){
  const canvas=document.createElement('canvas')
  canvas.width=4096;canvas.height=192
  const ink=canvas.getContext('2d')
  ink.fillStyle='#fff';ink.textAlign='center';ink.textBaseline='middle'
  ink.font='116px "Nirmala UI","Mangal",sans-serif'
  const syllables=['ॐ','म','णि','प','द्मे','हूँ']
  for(let i=0;i<36;i++)ink.fillText(syllables[i%6],(i+.5)*4096/36,86,109)
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=T.RepeatWrapping
  return tex
}
function haloWheel({add,material}){
  const disk=add(new T.PlaneGeometry(14,14),material(`
    in vec3 position;out vec2 at;void main(){at=position.xy;gl_Position=project(position);}
  `,`
    in vec2 at;out vec4 rgba; uniform sampler2D letters;
    float line(float x){return halo(x,.009)+.11*halo(x,.034);}
    void main(){
      float r=length(at),a=atan(at.y,at.x);
      float v=a+.031*pathTime;
      float w=a-.066*pathTime;
      float f=level(32.+31.*sin(a*1.5));
      float bloom=ramp(.0,1.,pulse);
      float crest=ramp(.0,1.6,age)*ramp(4.3,1.9,age);
      float d=r-.071*charge-.18*bloom-.41*crest;
      float beam=sin(38.*w);
      float inner=1.06+.62*pow(abs(sin(8.*v)),.8);
      float plume=(.05+pow(sat(cos(54.*v)),19.)*.13)*halo(d-1.45,1.42);
      float a1=line(d-1.13)+.36*line(d-1.21)+line(d-inner)+line(d-inner-.035)*.53;
      float radial=.64*line(d-2.06)+1.14*line(d-2.13)+.84*line(d-2.56)+.58*line(d-2.63);
      float word=texture(letters,vec2(-w/TAU,(d-2.34)/.422+.5)).a*ramp(.21,.178,abs(d-2.34));
      float ray=pow(abs(cos(83.*v)),26.)*ramp(2.64,2.69,d)*ramp(2.86+.65*f,2.75+.65*f,d);
      float relief=abs(sin(12.*w));
      float pattern=line(d-2.97-.98*relief)+.7*line(d-2.91-.91*relief);
      pattern+=crest*(line(d-3.38-1.25*relief)+.71*line(d-4.45-.72*abs(sin(18.*v))));
      float dots=halo(length(vec2(d-4.14,sin(36.*v)*.34)),.037);
      float gold=(plume+.91*a1+.81*radial+word*1.9+ray*.7+.58*pattern+dots)*(1.02+f*.54);
      float fine=pow(abs(cos(137.*v)),28.)*bell((d-3.2)/1.46);
      vec3 c=vec3(1.,.57,.19)*gold+vec3(.84,.31,.064)*(.45*halo(d-1.32,.67)+fine*.11);
      c+=vec3(1.,.71,.23)*halo(d-.57,1.03)*(.84+bloom)+ivory*.4*halo(d-2.34,.21);
      c+=vec3(.65,.28,.08)*halo(d-5.32,.018)*(.48+beam*.26);
      rgba=vec4(c*ramp(7.,5.6,r)*.46*(.006+.994*ramp(1.29,2.08,r)),1.);
    }`,{depthTest:true},{letters:{value:script()}}))
  disk.position.set(0,1.89,-1.98)
}
const gilded=`
  uniform float presence;
  vec3 bend(vec3 p){
    float height=sat((p.y+3.)*.18);
    p.x+=.015*sin(time*1.2+height*4.)*height;
    return p+vec3(0.,.058*sin(time*.68)+.17*pulse,0.);
  }
  float lit(vec3 n,vec3 p){
    float key=sat(dot(n,normalize(vec3(-.48,.75,.64))));
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-p))),2.35);
    return key*key*1.37+.93*rim+.054;
  }`

async function figure({points}){
  const glb=await new GLTFLoader().loadAsync(scan)
  glb.scene.updateMatrixWorld(true)
  let geometry
  glb.scene.traverse(node=>{
    if(node.isMesh)geometry=node.geometry.clone().applyMatrix4(node.matrixWorld)
  })
  geometry.computeBoundingBox()
  const factor=6.41/(geometry.boundingBox.max.y-geometry.boundingBox.min.y)
  geometry.center().scale(factor,factor,factor).translate(0,-.26,0)
  const body=new T.Mesh(geometry)
  const count=189000,rand=random(183)
  const surfacePoints=new MeshSurfaceSampler(body).setRandomGenerator(rand).build()
  const p=new T.Vector3(),n=new T.Vector3(),pos=new Float32Array(count*3),normal=new Float32Array(count*3)
  for(let k=0;k<count;k++){
    surfacePoints.sample(p,n)
    p.toArray(pos,k*3);n.toArray(normal,k*3)
  }
  points(count,gilded+`
    in vec3 position,normal;
    void main(){
      vec3 p=bend(position)+normal*.011;
      float q=fract(aSeed.x+.139*time);
      float drift=ramp(.72,1.,q)*(.36+sq(1.-presence)*2.3+.28*air);
      float curl=p.y*4.3+pathTime*.91+5.*q;
      p+=normal*drift+vec3(.61*sin(curl),1.82,.57*cos(curl))*drift;
      float k=lit(normal,p),d=dot(normal,normalize(cameraPosition-p));
      float hem=pow(.5+.5*cos(36.*position.y+3.7*position.z+.72*time),15.);
      float stream=halo(position.y+2.51-5.43*fract(pathTime*.153),.108);
      float gleam=pow(.5+.5*sin(aSeed.w*492.+time*2.26),11.);
      gl_Position=project(p);
      gl_PointSize=pixels*(1.32+1.47*pow(aSeed.z,9.)+.38*gleam);
      float light=(.064+.19*k+.13*hem+.61*stream+.98*gleam)*(.18+.82*ramp(-.36,.07,d));
      float lower=ramp(-1.69,-.49,position.y);
      float rim=pow(1.-abs(d),2.3);
      tint=mix(vec3(1.,.34,.048),ivory,aSeed.y)*lower*sin(q*PI)*(.72+.51*level(32.+p.y*10.))*(.54+presence*.69)*(light*1.32+rim*.43);
    }`,{geometry:attributes(seeds(count),{position:[pos,3],normal:[normal,3]})})
}

function petals({add,material},fine){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,fine?4:14,fine?6:18))
  g.instanceCount=fine?840:160
  const petals=add(g,material(`
    in vec2 uv;out vec2 v;out float shine,kind,farDust;
    void main(){
      v=uv;
      float i=float(gl_InstanceID),seed=hash(i+12.);
      float k=i<16.?0.:i<40.?1.:i<72.?2.:i<112.?3.:4.;
      float count=16.+8.*k;
      float a=(i+fract(k*.42))/count*TAU+.052*pathTime*(1.-.12*k);
      float h=v.y,x=v.x*2.-1.,band=level(mod(i*7.,64.));
      float phase=age-.17*k;
      float close=ramp(0.,.58,phase)*ramp(1.49,.61,phase);
      float bloom=ramp(.52,1.78,phase)*ramp(4.96,2.21,phase);
      float unfold=wave(.18*k)*.46+1.86*bloom+.67*pulse;
      float spread=pow(max(0.,sin(PI*h)),.67)*(.35+.11*k);
      float r=.4+.29*k+(2.28+.26*k+unfold*.39)*h;
      float y=-2.55-.134*k+(.18+pow(h,3.)*1.23)*(1.21-.204*k)+.31*x*x*spread;
      y+=h*(.13*sin(a*3.+time)+.44*band-.34*unfold)-.39*sin(PI*h);
      r-=close*h*(.91+.07*k);
      y+=close*h*(1.42+.13*k)+bloom*.26*h*h;
      a+=.13*bloom*(1.-.28*k);
      vec3 p=vec3(r,y,x*spread);
      farDust=1.;
      ${fine?`
        float life=fract(hash(i+71.)+.034*pathTime);
        a=i*2.39996+pathTime*.07;
        p=vec3(4.5+8.*life+.54*h,-3.17+8.9*life*life+1.21*sin(i*33.+life)+.32*h,x*spread*.25);
        p.xy+=.33*sin(vec2(i,2.*i)+time+2.*h);
        float fountain=age-.34-1.56*hash(731.*i);
        float arc=sat(fountain*.33);
        float drift=ramp(.0,.46,fountain)*ramp(3.41,2.,fountain);
        vec3 rise=vec3(2.8+arc*(3.6+6.*seed)+.42*h,-2.5+arc*(12.4-seed*4.)-.31*h,x*spread*.27);
        p=mix(p,rise,drift);
        a+=drift*.84;
        farDust=.41*sin(PI*life)*ramp(1.8,7.,distance(cameraPosition,p));
        farDust+=.22*drift;
      `:''}
      p.xz=rot(a)*p.xz;
      farDust*=ramp(3.,7.6,distance(cameraPosition,p));
      shine=band*.6+.31*unfold+.21*seed;kind=k;
      gl_Position=project(p);
      ${fine?`farDust*=.03+.97*ramp(.12,.32,abs(gl_Position.x*ratio/gl_Position.w));`:''}
    }`,`
    in vec2 v;in float shine,kind,farDust;out vec4 rgba;
    void main(){
      float x=abs(2.*v.x-1.),h=v.y;
      float veins=pow(abs(sin(32.*v.x+2.*h)),15.)*.14;
      float edge=halo(1.-x,.053)+.63*halo(1.-h,.051);
      vec3 c=mix(vec3(.46,.044,.076),vec3(1.,.53,.11),.25+.75*h);
      c*=.31+.15*shine+.16*veins;
      c+=vec3(1.,.63,.22)*(edge*1.7+.39*halo(x,.071)+veins+.23*pow(h,5.))*(1.+shine);
      float mist=hash2(floor(v*vec2(115.,163.))+kind);
      float fibre=pow(.5+.5*cos(32.*x+4.*h+time*.37),13.);
      float dust=pow(mist,9.)*(.21+.49*shine);
      float rim=halo(1.-x,.033)+halo(x,.024)*.35+halo(1.-h,.038);
      float strength=(.006+.021*fibre+.19*rim+.086*dust)*(.59+.41*mist);
      strength*=(kind<1.5?.45:1.)*(.32+.68*ramp(.12,.9,h));
      rgba=vec4(c*farDust*strength,1.);
    }`))
  return petals
}
export async function buildWorld(ctx){
  const {sky,fog,u,orbit}=ctx
  u.presence={value:1}
  sky(`
    void main(){
      vec2 p=screen(uv);
      float r=length(p-vec2(0.,.13)),a=atan(p.y-.13,p.x);
      float silk=fb(vec2(cos(a),sin(a))*8.3+vec2(r*4.-time*.29,0.));
      float mist=fb(p*6.+time*.029);
      vec3 c=mix(vec3(.022,.005,.029),vec3(.095,.014,.05),mist);
      c+=vec3(.38,.13,.028)*halo(r,.29)*(.45+silk);
      c+=vec3(.17,.077,.019)*pow(silk,3.)*(1.+air);
      c+=vec3(.25,.05,.023)*pow(fb(vec2(p.x*3.+time*.05,p.y*13.)+mist),3.);
      rgba=vec4(c*.38+star(p,69.,.41)*.55,1.);
    }`)
  haloWheel(ctx);petals(ctx,false);petals(ctx,true)
  await figure(ctx)
  fog('1.7,.71,.12',7000,.37)
  return {frame(s){
    const bloom=s.age<5.2?Math.sin(Math.PI*s.age/5.2)**2:0
    u.presence.value=.68+.24*Math.sin(.29*s.time+.5)+.12*s.mid+.11*s.pulse-.28*bloom
    orbit(s,11.87-.87*s.pulse+1.21*bloom+.35*Math.sin(.17*s.time),.11*Math.sin(.23*s.time)+.22*bloom,.065+.044*Math.sin(.3*s.time)+.1*bloom,[0,-.28,0],.64,.87)
  }}
}
