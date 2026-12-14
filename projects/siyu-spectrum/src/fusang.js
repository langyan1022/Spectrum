import {PlaneGeometry,Vector3} from 'three'
import {backdrop,geometry,surface,stardust,points} from './engine.js'
import {grow} from './tree.js'
import woodFrag from './bark.frag?raw'
import treeSky from './tree.frag?raw'
import dawn from './dawn.frag?raw'

const sway=`
vec3 sway(vec3 p,float band){
  float y=smoothstep(-.43,.87,p.y);
  float w=sin(time*1.1+p.z*5.+p.x*2.7);
  p.x+=y*(.021*w+.037*surge*sin(p.z*7.+p.y*3.+time));
  p.y+=y*(.016*sin(p.x*6.+time*.84)+.021*mid+.033*surge);
  p.z+=y*(.033*w+.025*mid);
  return p;
}`
export function fusang({scene,mount,u:shared}){
  const sun=new Vector3(.011,.582,-.095)
  const u={...shared,sun:{value:sun},radiance:{value:1}}
  backdrop(scene,u,treeSky)
  const {wood,normal,bark,surface:tri,crown,leaves,flow,wings,catkins}=grow()
  // 日光与树冠共用坐标和深度，转动视角时，枝条可以遮住光源。
  surface(mount,new PlaneGeometry(1.62,1.62),u,`
    in vec3 position;
    uniform vec3 sun;
    out vec2 local;
    void main(){
      local=position.xy;
      vec4 center=modelViewMatrix*vec4(sun,1.);
      center.xy+=local;
      gl_Position=projectionMatrix*center;
    }`,dawn,{depthTest:true},1)
  points(mount,5750,u,`
    uniform vec3 sun;
    uniform float radiance;
    void main(){
      float h=aSeed.w,seed=aSeed.z;
      float t=fract(aSeed.x+pathTime*(.084+.048*seed));
      float a=aSeed.y*TAU+1.6*t+.43*sin(5.*t+time*.47+seed);
      float l=level(seed*64.);
      float spread=.032+(.101+.094*h+.036*l+.044*wave(.59+.28*t))*t;
      float lane=sin(4.*a-t*7.+.82*pathTime);
      float r=spread*(1.+.15*lane);
      vec3 q=vec3(cos(a)*r,sin(a)*r*.78,sin(seed*TAU)*r*.79);
      q.y+=.19*t*t*(.35+.91*seed+.46*surge);
      q.x+=.057*t*sin(7.*q.y-time*.65);
      float shimmer=pow(.5+.5*sin(time*(1.7+seed*2.)+h*173.),7.);
      float fade=smoothstep(.06,.29,t)*(1.-smoothstep(.52,1.,t));
      vec3 c=mix(vec3(1.,.22,.024),ivory,h);
      emit(sun+q,1.25+1.93*h+5.*shimmer*pow(h,6.),c*fade*(.21+.62*shimmer+.36*l)*radiance);
    }`)
  const trunk=geometry({position:[wood,3],normal:[normal,3],bark:[bark,4]},tri)
  surface(mount,trunk,u,sway+`
    in vec3 position,normal;
    in vec4 bark;
    out vec3 N,local;
    out vec4 a;
    void main(){
      a=bark;
      local=position;
      N=mat3(modelViewMatrix)*normal;
      vec3 p=sway(position,bark.y);
      p.y+=.023*level(bark.y)*smoothstep(.64,.99,bark.x);
      gl_Position=clip(p);
    }`,woodFrag)
  points(mount,geometry({position:[crown,3],aSeed:[leaves,4]}),u,sway+`
    in vec3 position;
    uniform vec3 sun;
    uniform float radiance;
    out vec3 vars;
    void main(){
      float id=aSeed.x,tone=aSeed.y,f=aSeed.z,h=aSeed.w;
      vec3 p=sway(position,id);
      float l=level(id),w=wave(.47+.17*tone);
      float peak=max(surge,w*.47);
      float opening=.49+.17*sin(time*.57+tone*2.5+id)+.44*l+.48*peak;
      float rise=smoothstep(.17+f*.6,1.54+f,age)*(1.-smoothstep(3.6+f,5.8+f,age));
      float drift=rise*smoothstep(.79,.976,h);
      p+=drift*vec3((.39*sin(f*71.+time)+p.x*.72),.76*f-.18,.74*sin(h*214.+id));
      p.y+=.007*cos(4.*time+f*6.+p.x*8.)+.023*l;
      float light=(.34+.45*opening+.32*w)*(.47+.51*f)*(1.-.6*drift);
      vec3 gold=mix(vec3(.92,.125,.012),vec3(1.,.636,.124),.2+.8*tone);
      gold=mix(gold,vec3(.043,.58,.38),1.-smoothstep(.19,.43,tone+.059*peak));
      gold=mix(gold,ivory*1.32,peak*.24);
      float lit=smoothstep(.965,1.,h);
      vars=vec3(f*TAU+.43*sin(time*2.+h*8.),lit,opening);
      vec3 reflected=vec3(1.,.54,.117)*bell(length(p-sun)*3.05)*radiance;
      emit(p,(5.4+6.5*h+f*3.)*(.79+.127*opening-.26*drift),(gold+.52*reflected)*light*(.73+lit*1.69));
    }`,`
    in vec3 glow,vars;
    out vec4 rgba;
    void main(){
      vec2 q=rot(vars.x)*(gl_PointCoord*2.-1.);
      float dotp=dot(q,q);
      float w=.54-.51*abs(q.y);
      float shape=abs(q.x+.16*q.y*q.y)+.3*q.y*q.y;
      float leaf=1.-smoothstep(w*.37,w*.37+.181,shape);
      float flower=.54+.28*cos(5.*atan(q.y,q.x));
      float cluster=1.-smoothstep(.18*flower,.18*flower+.1,dotp);
      float a=mix(leaf,cluster,smoothstep(.56,1.18,vars.z)*.62);
      rgba=vec4(glow*(a*.46+.24*exp(-dotp*27.)+.065*exp(-dotp*4.)*(1.+vars.y)),1.);
    }`)
  const field=[],seed=[]
  for(let i=0;i<flow.length;i+=7){
    field.push(flow[i],flow[i+1],flow[i+2])
    seed.push(flow[i+3],flow[i+4],flow[i+5],flow[i+6])
  }
  points(mount,geometry({position:[field,3],aSeed:[seed,4]}),u,sway+`
    in vec3 position;
    void main(){
      float p=aSeed.x;
      float flash=wave(.59*p)+bell(21.*(p-age*.91));
      float light=pow(.5+.5*sin(p*29.-pathTime*5.+aSeed.y*3.),7.);
      vec3 q=sway(position,aSeed.y);
      emit(q,1.7+aSeed.z*(4.+3.3*flash),mix(jade,ivory,smoothstep(.14,.62,p))*(.26+light*.74+flash*1.62+level(aSeed.y)*.37));
    }`)
  const tips=[],seedWing=[]
  for(let i=0;i<wings.length;i+=7){
    tips.push(...wings.slice(i,i+3));seedWing.push(...wings.slice(i+3,i+7))
  }
  points(mount,geometry({position:[tips,3],aSeed:[seedWing,4]}),u,sway+`
    in vec3 position;
    out vec3 flying;
    void main(){
      float id=aSeed.x,a=aSeed.y,b=aSeed.z,c=aSeed.w;
      float life=sat((age-.32-a*1.34)/4.8);
      float f=life*life*(3.-2.*life);
      vec3 p=sway(position,id);
      p.x+=f*(sign(p.x)*(.22+b*.74)+sin(time*2.+c*32.)*.21);
      p.y+=f*(b-.62)*1.91+sin(f*10.+c*54.)*f*.37;
      p.z+=f*(.35+2.79*c);
      flying=vec3(sin(22.*time+67.*a),b*3.-1.5+.5*sin(time*4.+c*8.),c);
      float visible=smoothstep(0.,.15,life)*(1.-smoothstep(.48,1.,life));
      emit(p,(23.+32.*a)*visible,mix(jade*1.29,ivory*1.62,smoothstep(.36,.48,c))*visible*(1.+.51*air));
    }`,`
    in vec3 glow,flying;
    out vec4 rgba;
    void main(){
      vec2 q=rot(flying.y)*(gl_PointCoord*2.-1.);
      q.x=abs(q.x)/(.57+.39*flying.x);
      q.y+=.25*q.x;
      float wing=min(length((q-vec2(.41,-.165))*vec2(2.48,3.14)),length((q-vec2(.279,.24))*vec2(3.94,4.36)));
      float mask=1.-smoothstep(.87,1.,wing);
      float edge=bell((wing-.79)*12.);
      rgba=vec4(glow*(mask*(.37+.54*edge)+.53*exp(-dot(q,q)*7.)),1.);
    }`,true,6)
  const twig=[],dew=[]
  for(let i=0;i<catkins.length;i+=4){
    for(let j=0;j<48;j++){
      twig.push(...catkins.slice(i,i+3))
      dew.push(catkins[i+3],j/47,i/4,Math.sin(i*.48))
    }
  }
  points(mount,geometry({position:[twig,3],aSeed:[dew,4]}),u,sway+`
    in vec3 position;
    void main(){
      float t=aSeed.y,amp=level(aSeed.x);
      float drop=fract(pathTime*.327+aSeed.z*2.14);
      float glint=bell((t-drop)*29.);
      vec3 p=sway(position,aSeed.x);
      p.y-=t*(.196+.115*aSeed.w+.065*amp+.115*surge);
      p.x+=t*t*(.044*sin(time*1.26+t*2.+p.x*6.)+.029*aSeed.w);
      emit(p,1.7+5.*glint+step(.99,t)*5.,mix(amber,ivory,t)*(.17+.33*amp+1.64*glint));
    }`)
  points(mount,16150,u,`
    void main(){
      float a=aSeed.x*TAU+.23*pathTime;
      float r=.24+pow(aSeed.y,.85)*1.19;
      float s=.13*sin(2.*a+3.*r)+.044*sin(a*6.-r*7.);
      vec3 p=vec3(r*cos(a),-.742+s*.63+(aSeed.z-.5)*.065,r*sin(a));
      p.y+=.065*wave(.1+.41*r);
      float core=pow(.5+.5*sin(a*4.+pathTime*1.34-r*6.),7.);
      emit(p,1.3+aSeed.w*3.3,mix(jade,ivory,smoothstep(.82,.95,aSeed.w))*(.115+.78*pow(aSeed.z,4.)+.58*core)*(.96+bass+.79*surge));
    }`)
  stardust(mount,u,.26)
  return {fit:1.21,frame(t,travel,view,e,audio){
    // 快歌的下一拍响起时，上一拍的光还在向树梢传播。
    let arrival=0
    for(const delay of audio.beats)arrival+=Math.exp(-(((delay-.59)*8)**2))
    const flare=Math.exp(-(((e.age-.93)*3.2)**2))
    sun.x=.011+.017*Math.sin(t*.59)
    sun.y=.582+.015*Math.sin(t*.72)+.032*e.surge
    u.radiance.value=.86+.077*Math.sin(t*.89)+.14*audio.mid+.27*arrival+.35*flare-.12*e.surge
    mount.rotation.y+=.167*Math.sin(.21*travel)+.09*e.surge
    mount.rotation.x+=.072+.038*Math.sin(t*.17)
    mount.position.y=.052+.012*Math.sin(t*.72)
  }}
}
