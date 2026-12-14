import {T,surface} from './stage.js'

const sea=`
uniform float song;
float surfaceLight(vec2 p){
  vec2 d=vec2(p.x,.56-p.y);
  vec2 x=vec2(d.x,1.)/max(.01,d.y);
  float n=fb(vec2(x.x*2.,x.y*.98)+time*.22);
  float s=fb(vec2(x.x*4.,x.y*2.)+n*1.24+vec2(0.,time*.42));
  return pow(1.-abs(s-.53),18.)*(.53+.54*air);
}
void main(){
  vec2 p=screen(uv)+look.xy*.03;
  float d=length(vec2(p.x+.15,p.y-.54));
  float angle=atan(p.x+.15,.7-p.y);
  float flare=halo(d,.32);
  float beam=fb(vec2(angle*14.+1.41,.13*pathTime));
  float ray=fb(vec2(angle*42.,-.23*pathTime));
  float rays=(.18+pow(beam,3.)*3.+pow(ray,2.3))*(1.+mid*.42);
  vec3 c=mix(vec3(.002,.008,.042),vec3(.006,.136,.221),ramp(-.39,.46,p.y));
  c+=vec3(.056,.54,.69)*flare*rays;
  c+=vec3(.13,.72,.85)*surfaceLight(p)*ramp(.19,.5,p.y)*(.21+flare);
  c+=vec3(.18,.38,.52)*halo(d,.2)*.71;
  if(p.y<-.128){
    float f=fb(vec2(3.*p.x,p.y*9.)+time*.023);
    c+=vec3(.021,.13,.27)*f*f*ramp(-.128,-.29,p.y);
    for(int i=0;i<3;i++){
      float k=float(i);
      float h=-.51+.13*abs(p.x)-.037*k+.26*fb(vec2(p.x*6.+k*55.,k+1.)+look.x*k);
      if(p.y<h)c=vec3(.006,.067,.103)*(1.-k*.31)*(f+.41);
    }
  }
  float ripple=fract(age*.28);
  c+=ice*halo(d-.12-.82*ripple,.014)*song*.25;
  rgba=vec4(c,1.);
}`
const skeleton=`
  uniform float swim,song;
  vec3 spine(vec3 p){
    float u=(p.x+4.48)/8.26;
    float bend=sin(swim-u*4.62);
    p.y+=.19*sin(swim-u*2.8)+(.14+1.02*ramp(.38,1.14,u))*bend*(1.+.36*song);
    p.z+=.48*sin(.63*swim-u*3.2)*ramp(.29,1.14,u);
    p.xy=rot(-.087+.034*sin(.62*swim)-.27*song)*p.xy;
    return p;
  }`
const whale=skeleton+`
  in vec2 uv;out vec3 P;out vec2 coord;out float kind;
  void main(){
    float t=uv.x,a=uv.y*TAU;
    float x=8.26*t-4.48;
    float radius=pow(sat(1.-pow(1.-t,10.)),.47)*(.15+1.04*ramp(1.02,.23,t));
    float side=mod(float(gl_InstanceID),2.)*2.-1.;
    kind=floor((float(gl_InstanceID)+1.)/2.);
    vec3 p;
    if(kind<.5){
      float y=sin(a)*radius*(.46+.5*ramp(.0,.32,t));
      float g=sin(a)+.28-.42*ramp(.03,.32,t);
      float mouth=bell(g/.045)*ramp(.331,.22,t);
      float throat=ramp(.04,.17,t)*ramp(.64,.32,t)*ramp(.0,-.35,sin(a));
      y-=.12*radius*bell((t-.22)*5.);
      y+=.019*throat*cos(53.*a);
      y+=.038*ramp(.2,.52,sin(a))*ramp(.32,.02,t)*sin(t*139.)*pow(sin(17.*a),6.);
      p=vec3(x,y+.23*bell((t-.68)/.049)*pow(max(sin(a),0.),12.),cos(a)*radius*(1.-.049*mouth));
    }else if(kind<1.5){
      float h=sin(a)*pow(max(0.,sin(PI*t)),.5);
      p=vec3(2.84+1.67*t+.64*h+.39*sq(t),.065*cos(a)+.49*t*t+side*.42*t*sin(.54*swim),side*(.012+2.02*t));
      p.x+=.34*pow(1.-t,8.);
    }else{
      float h=sin(a)*pow(max(0.,sin(t*PI)),.63);
      float width=.48*h+.043*h*sin(t*43.);
      p=vec3(-1.85+2.08*t+width,-.21-.71*t-.7*sin(PI*t)+.081*cos(a),side*(.85+2.41*t));
      p.yz=rot(side*(.26*sin(swim*.68-.5)+.26*song))*p.yz;
    }
    P=spine(p);coord=uv;
    gl_Position=project(P);
  }`
const skin=`
  in vec3 P;in vec2 coord;in float kind;out vec4 rgba;
  void main(){
    vec3 n=normalize(cross(dFdx(P),dFdy(P)));
    float rim=pow(sat(1.-abs(n.z)),2.);
    float a=coord.y*TAU,t=coord.x;
    float g=sin(a)+.28-.42*ramp(.03,.32,t);
    float mouth=bell(g/.038)*ramp(.331,.22,t);
    float flecks=fb(coord*vec2(35.,78.));
    float wavelets=fb(vec2(P.x*1.3,P.z*2.2)+fb(P.xy*1.61)+pathTime*.21);
    float caustic=pow(1.-abs(.49-wavelets),21.)*ramp(.0,.6,n.y);
    float barnacles=pow(sat((flecks-.52)*3.4),3.)*ramp(.35,.04,t);
    float light=.18+.64*max(.0,dot(n,normalize(vec3(-.33,1.,.44))))+.23*flecks;
    float throat=ramp(.13,-.56,g+flecks*.19)*ramp(.74,.36,t);
    if(kind>1.5)throat=.47+.46*flecks;
    if(kind>.5){mouth=0.;barnacles*=.3;}
    vec3 c=mix(vec3(.014,.13,.235),vec3(.41,.82,.86),throat)*light;
    c+=vec3(.14,.63,.81)*(.67*rim+.5*caustic+.57*barnacles);
    if(kind<.5){
      float grooves=pow(.5+.5*sin(a*62.+t*8.),3.);
      c*=1.-.45*grooves*throat;
      c*=1.-.94*mouth;
      float eye=length(vec2((t-.26)*6.95,g-.064));
      c=mix(c,vec3(.056,.58,.74),halo(eye-.049,.01));
      c=mix(c,vec3(.002,.009,.019),ramp(.049,.032,eye));
      c+=ice*halo(eye,.012);
    }
    float spark=hash2(floor(coord*vec2(540.,380.)));
    c+=vec3(.33,1.2,1.48)*pow(spark,42.)*(.22+level(63.*t))*(.4+rim+flecks);
    rgba=vec4(c,1.);
  }`

function jellyfish({material,add,scene}){
  const floaters=`
    uniform float song;
    void jelly(float i,out vec3 loc,out float size,out float cycle){
      float n=hash(i+1.),side=mod(i,2.)*2.-1.;
      float t=fract(.024*pathTime+.05*i+hash(7.+i));
      float x=side*(4.31+4.65*n);
      loc=vec3(x+.46*sin(.53*time+i*6.),13.*t-5.,hash(43.*i)*14.-9.);
      if(i<2.)loc=vec3(side*(5.9+.4*sin(.4*time+i)),i<.5?1.87:-.92,2.);
      size=(i<2.?.68:.23+n*.52)*ramp(0.,.11,t)*ramp(1.,.92,t);
      if(i<2.)size=.72;
      cycle=2.7*time+i*36.+.91*mid;
      loc.y+=.17*sin(cycle);
    }`
  const heads=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,46,19))
  heads.instanceCount=23
  add(heads,material(floaters+`
    in vec2 uv;out vec2 v;out vec3 hue;
    void main(){
      float i=float(gl_InstanceID);vec3 p;float size,cycle;
      jelly(i,p,size,cycle);v=uv;
      float a=uv.x*TAU,h=uv.y*1.88;
      float r=sin(h)*(.84+.16*sin(cycle-.6*h))*(1.+.06*cos(12.*a));
      vec3 b=vec3(r*cos(a),cos(h)*.81+.063*sin(a*16.)*uv.y,r*sin(a));
      gl_Position=project(p+size*b);
      hue=mix(vec3(.02,.88,1.),vec3(.51,.23,1.4),hash(i+26.));
    }`,`
    in vec2 v;in vec3 hue;out vec4 rgba;
    void main(){
      float ribs=pow(abs(sin(PI*12.*v.x)),9.);
      float rim=halo(v.y-.964,.026)+.4*halo(v.y-.84,.04);
      rgba=vec4(hue*(.074+.16*ribs+.46*rim+.17*air+.31*pow(1.-v.y,6.)),1.);
    }`,{depthTest:true}))
  const fibres=new T.InstancedBufferGeometry()
  fibres.instanceCount=23*27;fibres.setDrawRange(0,64)
  add(fibres,material(floaters+`
    out vec3 thread;
    void main(){
      float i=floor(float(gl_InstanceID)/27.),id=mod(float(gl_InstanceID),27.);
      float a=id*2.4,t=floor((float(gl_VertexID)+1.)*.5)/32.;
      vec3 p;float size,cycle;
      jelly(i,p,size,cycle);
      float r=(.23+.53*hash(id))*(1.-t*.6);
      vec3 b=vec3(r*cos(a),-.12-t*(1.4+2.7*hash(id*44.)),r*sin(a));
      b.xz+=vec2(sin(8.*t-cycle+a*.16),cos(t*7.-.6*cycle))*(.1+.38*t);
      gl_Position=project(p+b*size);
      thread=mix(vec3(.024,.89,1.),vec3(.51,.23,1.4),hash(i+26.))*(1.-t)*(.26+.32*air);
    }`,`in vec3 thread;out vec4 rgba;void main(){rgba=vec4(thread,1.);}`,{depthTest:true}),scene,T.LineSegments,3)
}
function school({material,add}){
  const g=new T.InstancedBufferGeometry()
  g.instanceCount=1550;g.setDrawRange(0,9)
  add(g,material(`
    uniform float song;
    out vec3 light;
    const vec2 shape[9]=vec2[9](vec2(.98,0),vec2(.2,.32),vec2(-.74,0),
      vec2(.98,0),vec2(.2,-.32),vec2(-.74,0),vec2(-.63,0),vec2(-1.16,.3),vec2(-1.16,-.3));
    void main(){
      float i=float(gl_InstanceID),speed=hash(i+1.);
      float a=TAU*hash(i*4.)+pathTime*(.32+.04*speed);
      float r=5.24+hash(i*113.)*2.2+song*2.3;
      float depth=sin(a);
      vec3 p=vec3(cos(a)*r,1.9*sin(2.*a+time*.34)+1.4*hash(i*15.)-1.3,depth*r*.83);
      vec2 q=shape[gl_VertexID]*(.03+.056*speed);
      vec3 v=vec3(-depth*q.x,q.y+.27*q.x*cos(2.*a+time*.34),cos(a)*q.x);
      v.z+=sin(i+time*16.)*min(q.x,0.)*.49;
      gl_Position=project(p+v);
      light=mix(jade,ice,speed)*(.48+level(i-64.*floor(i/64.))+.51*speed);
    }`,`in vec3 light;out vec4 rgba;void main(){rgba=vec4(light,1.);}`,{depthTest:true}))
}
export function buildWorld(ctx){
  const {u,sky,add,material,points,orbit,fog,scene}=ctx
  u.song={value:0};u.swim={value:0}
  sky(sea)
  const body=new T.Group()
  scene.add(body)
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,136,80))
  g.instanceCount=5
  add(g,material(whale,skin,surface),body)
  jellyfish(ctx);school(ctx)
  points(14900,skeleton+`
    void main(){
      float t=fract(aSeed.x+(.073+.021*aSeed.z)*pathTime);
      float side=sign(aSeed.y-.5);
      float a=TAU*aSeed.y+side*(t*4.-swim*.32);
      float scatter=.28+2.*sq(t)+.7*song;
      float r=scatter*sqrt(-log(max(.00001,aSeed.z)));
      float edge=1.01+sin(7.*t)*.35-.38*t;
      vec3 p=spine(vec3(-4.06+t*11.65,r*sin(a)*.77,side*edge+r*cos(a)));
      p.y+=.43*sin(7.*t-swim*.91)+sq(t)*(1.2+1.21*aSeed.w);
      p.z+=side*bell((t-.75)*5.)*(1.2+.68*song);
      tint=vec3(.19,.86,1.)*sin(PI*t)*(.28+air+.56*aSeed.z)*.71;
      gl_Position=project(p);gl_PointSize=pixels*(.87+2.5*pow(aSeed.w,5.));
    }`,{parent:body})
  fog('.11,.91,1.28',7600,.72)
  let swim=0
  return {frame(s){
    swim+=s.dt*(1.04+.66*s.bass+.28*s.kick)
    const leap=s.age<6.4?Math.sin(s.age*Math.PI/6.4)**2:0
    u.swim.value=swim;u.song.value=leap+s.surge*.47
    body.position.set(1.72*Math.sin(s.path*.32+.45),.63*Math.sin(.52*s.path)+leap*1.85,1.15*Math.sin(.29*s.path))
    body.rotation.set(.17*Math.sin(s.time*.37),.57*Math.sin(.44*s.path-.87)+.89*leap,.096*Math.sin(.68*s.path))
    orbit(s,11.42-1.82*leap,.12*Math.sin(.34*s.time),-.094+.084*Math.sin(s.time*.21),[body.position.x*.67,body.position.y*.54,0],.82,1.13)
  }}
}
