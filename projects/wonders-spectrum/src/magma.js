import {T,surface} from './stage.js'

const heat=`
uniform float eruption;
vec3 blackBody(float q){
  return vec3(1.9*pow(q,1.05),.46*pow(q,2.45),.075*pow(q,4.4));
}
float plume(vec2 p){
  float rise=pathTime*.55;
  vec2 q=vec2(p.x/(.19+max(0.,p.y)*.42),p.y)*4.;
  float shape=fb(q-vec2(0.,rise)+fb(q*.73-rise*.57)*2.1);
  float spread=.04+.21*p.y+.05*shape;
  return pow(shape,2.)*halo(p.x+.045*sin(time*.52+p.y*8.)*p.y,spread);
}`
const basalt=`
float caldera(vec2 p){
  float r=length(p);
  float a=atan(p.y,p.x);
  float edge=1.52+.135*sin(a*5.)+.126*sin(a*9.+1.74);
  float v=max(0.,r-edge);
  float layer=fb(p*.91);
  float summit=(2.64+.8*layer+.31*eruption+.13*bass)*exp(-.205*v-.061*v*v);
  float rim=ramp(edge-.76,edge,r);
  float rock=layer*.72+.26*fb(p*5.)+.25*field(p*13.);
  float valley=pow(1.-abs(sin(a*5.+.79*r+layer*2.)),9.);
  return -3.4+mix(2.44+.15*field(p*5.+time)+eruption*.96,summit+rock*.69-valley*.28,rim)
    +.48*layer*ramp(3.,9.,r)+.13*wave((r-1.)*.22)*ramp(1.,3.,r);
}`

export function buildWorld({u,sky,material,add,points,orbit}){
  const eruption=u.eruption={value:.36}
  sky(heat+`
  void main(){
    vec2 p=screen(uv);
    float y=p.y+.15;
    vec2 q=p+look.xy*.05;
    float pyro=plume(vec2(q.x,y));
    float cloud=fb(q*7.+vec2(time*.04,-pathTime*.08));
    float ash=fb(q*22.+cloud*3.-time*.1);
    float fire=exp(-abs(y)*5.4-abs(p.x)*1.8);
    vec3 c=vec3(.018,.015,.027)*(.42+cloud);
    c+=blackBody((.19+fire)*(.23+.77*ash)*(.4+.48*eruption));
    c+=vec3(.2,.038,.008)*halo(y+.006,.046)*(.8+.25*bass);
    c+=vec3(.014,.013,.018)*ash;
    c+=pyro*(vec3(.11,.069,.074)+vec3(1.,.16,.015)*fire*(.64+eruption));
    c+=vec3(.4,.029,.004)*halo(q.x,.05+.16*y)*fire*(.44+eruption)*ash;
    for(int i=0;i<4;i++){
      float j=float(i),x=5.*q.x+j*153.;
      float h=-.13-.046*j+.18*fb(vec2(x,3.))+.08*fb(vec2(x*4.,2.));
      if(p.y<h)c=vec3(.026,.012,.018)+vec3(.43,.063,.012)*exp(-14.*(h-p.y))*(.8-.17*j)*fire;
    }
    rgba=vec4(c,1.);
  }`)
  const ground=new T.PlaneGeometry(48,48,340,340)
  add(ground,material(heat+basalt+`
    in vec3 position;out vec3 vP;
    void main(){
      vec2 xz=position.xy; xz*=.35+.65*length(xz)/24.;
      vP=vec3(xz.x,caldera(xz),xz.y);
      gl_Position=project(vP);
    }`,heat+`
    in vec3 vP;out vec4 rgba;
    void main(){
      vec2 p=vP.xz;
      float r=length(p),a=atan(p.y,p.x);
      float t=pathTime*.47;
      vec2 dir=p/max(.01,r);
      vec2 flow=p-dir*(t*.78);
      float n=fb(p*1.7);
      float micro=fb(p*17.+n*3.);
      float f=fb(p*5.8+2.3*n);
      float lava=fb(flow*4.4+vec2(f*1.1,micro*.75));
      float rift=abs(sin(6.*a+.91*r+1.86*n+.3*f));
      float split=abs(sin(9.*a-.6*r+1.9*n));
      float river=1.-smoothstep(.074,.39,rift+micro*.18-.31*wave(.18*r)-.115*eruption);
      river+=.45*ramp(.29,.03,split+micro*.1);
      float bin=level(32.+a*10.);
      float cell=pow(sat(1.-abs(.52-f)*13.),4.);
      float fissure=cell*(.12+.51*n+.63*bin)*ramp(.62,.31,micro);
      float mantle=1.-smoothstep(.84,1.57,r);
      float power=river*(.53+.48*lava+.17*bin+.21*eruption)+fissure+mantle;
      float h=ramp(19.,4.,r);
      vec3 hot=blackBody(min(2.23,power*(.74+lava*.61+.19*kick)));
      vec3 normal=normalize(cross(dFdx(vP),dFdy(vP)));
      float slope=abs(dot(normal,normalize(vec3(.44,.47,.79))));
      vec3 c=vec3(.073,.068,.084)*pow(slope,3.)*(.19+micro);
      c+=vec3(.21,.025,.004)*(.16+river+mantle)*(.46+.83*lava);
      c+=hot;
      c=mix(vec3(.045,.012,.015),c,h);
      c+=vec3(.26,.038,.01)*exp(-r*.47)*(.86+eruption);
      rgba=vec4(c,1.);
    }`,surface))
  points(61600,heat+`
    void main(){
      float a=TAU*aSeed.x,band=level(63.*aSeed.x);
      float v=fract(aSeed.y+pathTime*(.31+.37*aSeed.z));
      float jet=floor(31.*aSeed.x);
      float force=.54+.53*eruption+.23*band;
      float peak=(1.7+4.1*hash(jet+173.))*(.92+.15*sin(pathTime*1.7+jet));
      float height=peak*force*(.61+.39*aSeed.z)*(1.-.34*aSeed.w);
      float y=-.48+height*v*(1.-v)*3.95-3.34*v*v;
      float r=.34*aSeed.w+v*(.21+5.8*pow(aSeed.w,2.4)+2.*hash(jet+3.))*(.77+eruption*.46);
      vec3 p=vec3(cos(a)*r+.47*v*sin(pathTime+y+jet),y,sin(a)*r);
      gl_Position=project(p);
      gl_PointSize=clamp((.86+5.*pow(aSeed.z,8.))*pixels*13./max(2.,gl_Position.w),.72,8.);
      tint=blackBody((1.42+.58*band)*pow(1.-v,.68))*(.36+.79*aSeed.z);
    }`)
  points(14500,`
    void main(){
      float v=fract(aSeed.y+pathTime*(.025+.14*aSeed.z));
      vec3 p=vec3((aSeed.x-.5)*28.+sin(9.*v+aSeed.z*44.),v*12.-4.,16.*aSeed.w-7.);
      gl_Position=project(p);
      gl_PointSize=clamp((1.+3.*pow(aSeed.z,6.))*pixels*10./max(1.,gl_Position.w),.9,16.);
      tint=mix(vec3(1.,.035,.001),vec3(2.2,.69,.05),aSeed.z)*sin(PI*v)*(.25+.64*air+.81*pow(aSeed.w,4.));
    }`)
  let activity=.41
  return {frame(s){
    const cycle=.5+.5*Math.sin(.37*s.path-.4)
    const target=.17+.24*cycle+.41*s.bass+.23*s.kick+.72*s.pulse+.38*s.surge
    activity+=(target-activity)*Math.min(1,s.dt*3.1)
    eruption.value=activity
    orbit(s,12.4+1.25*Math.sin(s.time*.21)-1.55*s.pulse,.088*s.path,.24+.16*Math.sin(.16*s.path)-.13*s.pulse,[0,-.18+activity*.36,0],.85,.66)
  }}
}
