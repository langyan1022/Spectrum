import {T,TAU} from './stage.js'
import {pole,particles} from './spirit.js'
const pigment=`
  uniform float scroll;
  out float opacity;
  float channel(float z){return 2.17*sin(.11*(z-scroll))+.94*sin(.27*(z-scroll));}
  float reveal(float x,float z){
    float t=age-.047*(x+13.)+.019*z;
    return ramp(.0,.46,t)*ramp(1.77,.77,t);
  }
  void brush(vec3 p,float radius,vec3 c,float strength){
    gl_Position=project(p);
    gl_PointSize=clamp(radius*pixels*15./max(1.,gl_Position.w),1.,16.);
    tint=c;opacity=sat(strength)*ramp(1.,4.,gl_Position.w);
  }
  vec3 ink=vec3(.012,.043,.057),pine=vec3(.025,.148,.161),fog=vec3(.71,.78,.72);
`
const wash={
  props:{blending:T.NormalBlending,depthTest:false},
  fragment:`in vec3 tint;in float opacity;out vec4 rgba;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      if(r>1.)discard;
      rgba=vec4(tint,opacity*(1.-r*r)*(.84+.16*hash2(gl_FragCoord.xy)));
    }`
}
function junk(ctx){
  const {dot,rand,emit}=particles(321)
  for(let i=0;i<3700;i++){
    const t=2.*rand()-1,h=rand()
    dot(t*(.95+h*.19),.084+.19*h+.17*t*t,.14*rand(),0)
  }
  for(let i=0;i<690;i++){
    const a=rand()
    dot(-.09+.046*a,.17+2.14*a,rand()*.045,0)
  }
  for(let i=0;i<4160;i++){
    const t=rand(),h=rand()
    const width=.94-.49*t+.17*Math.sin(Math.PI*t)
    dot(.034+width*(h-.68),.61+1.48*t+.18*h,.23*Math.sin(h*Math.PI),1,h,t,rand())
  }
  emit(ctx,pigment+`
    void main(){
      vec3 p=place.xyz;
      float gust=sin(3.4*time+6.*p.y);
      if(place.w>.5)p.z+=.16*gust*aSeed.x;
      p.xy=rot(.044*sin(pathTime*1.7)+.06*kick)*p.xy;
      p.x+=channel(-4.)+.52*sin(.36*time);p.z+=-4.+.73*sin(.48*time);
      p.y+=-1.59+.061*sin(2.*time);
      vec3 dye=place.w<.5?ink:mix(vec3(.39,.009,.011),vec3(1.04,.093,.023),aSeed.x);
      if(place.w>.5&&fract(7.*aSeed.y)<.062)dye=vec3(.23,.034,.029);
      if(aSeed.w<.19){
        p.y=-3.11-p.y*.95;
        p.x+=.174*sin(66.*p.y+time*4.)+.094*sin(49.*aSeed.w);
        brush(p,1.28,dye,.28);return;
      }
      brush(p,1.72,dye,.72);
    }`,{...wash,order:14})
}
function pines(ctx){
  const {dot,rand,emit}=particles(714)
  for(let i=0;i<54;i++){
    const h=.55+rand()**2*2.,side=i%2?1:-1
    const z=rand()*58,x=side*(4.37+rand()*1.37)
    const bend=side*(-.21-rand()*.38)
    for(let j=0;j<860;j++){
      const a=TAU*rand(),r=rand()
      dot(.95*r*Math.cos(a),.16-.34*r+.17*rand(),.76*r*Math.sin(a),2,x,z,h)
    }
    for(let j=0;j<210;j++){
      const t=rand()
      dot(h*(bend*t+.039*Math.sin(7.*t)+.049*rand()),h*t,.039*rand(),0,x,z,h)
    }
    for(let j=0;j<10;j++){
      const t=.36+.059*j,s=j%2?1:-1,w=(.59-.34*t)*rand()+.08
      for(let k=0;k<138;k++){
        const f=rand(),a=rand()*TAU,r=rand()
        dot(h*(t*bend+s*w*f+.153*r*Math.cos(a)),h*(t+.12*f+.069*rand()),.19*h*Math.sin(a)*r,1,x,z,h)
      }
    }
  }
  emit(ctx,pigment+`
    void main(){
      float z=mod(aSeed.y+scroll,58.)-50.;
      vec3 p=place.xyz+vec3(channel(z)+aSeed.x,-1.46,z);
      p.x+=sin(1.86*time+aSeed.y)*.064*place.y;
      brush(p,2.57,mix(ink,fog,.67*ramp(-2.,-41.,z)),.84*ramp(-50.,-34.,z)*ramp(7.,1.,z)*(place.w==2.?.46:1.));
    }`,{...wash,order:11})
}
export function buildWorld(ctx){
  const {sky,u,points,orbit}=ctx
  u.scroll={value:0}
  sky(`
    uniform float scroll;
    void main(){
      vec2 p=screen(uv);
      float grainy=hash2(gl_FragCoord.xy);
      vec3 paper=vec3(1.243,1.122,.84)*(.94+.11*grainy+.115*fb(p*7.));
      vec3 c=paper;
      vec2 offset=p-vec2(.134,.218);
      float r=length(offset);
      c=mix(c,vec3(1.26,.087,.023)*(.75+.3*grainy),ramp(.072+.001*grainy,.069,r));
      for(int i=0;i<6;i++){
        float k=float(i);
        vec2 a=vec2(5.99*p.x+12.4*k+.01*scroll,k);
        float h=.143-.042*k+(.47*fb(a)+.041*fb(a*7.))*(.46+.44*abs(p.x))-.157;
        float d=h-p.y;
        float veil=ramp(.0,.005,d)*ramp(.16,.007,d);
        c=mix(c,vec3(.091,.218,.203),veil*(.24+.074*k)*(.87+.13*grainy));
      }
      if(p.y<-.078){
        float line=fb(p*vec2(12.,610.)+time*.22);
        c=mix(c,mix(vec3(.51,.66,.59),paper,line),ramp(-.078,-.23,p.y));
        c+=vec3(.51,.057,.02)*halo(p.x-.134,.069)*sq(line);
      }
      rgba=vec4(c,1.);
    }`)
  // 每座山的轮廓由岸边向峰顶收束，山脚的墨粒在水中化为横向倒影。
  pole(ctx,17600,26,pigment+`
    void main(){
      float i=float(gl_InstanceID);
      float side=mod(i,2.)<.5?1.:-1.;
      float d=mod(floor(i*.5)*5.65+scroll+hash(i*54.)*3.,73.45)-63.;
      float n=hash(41.*i+74.);
      float h=4.1+7.3*n;
      float w=3.4+3.6*hash(i+81.);
      float a=TAU*aSeed.x,t=aSeed.y;
      vec2 q=vec2(cos(a),sin(a));
      float k=fb(2.72*q+vec2(2.*t,11.*i));
      float vein=fb(q*9.7+t*3.+17.*i);
      float radius=(1.-pow(t,2.5))*(.42+.66*k+.18*vein)+.04*aSeed.z;
      float z=d+q.y*radius*4.;
      float x=channel(z)+side*(w+3.19+.51*sin(6.*t+i))+q.x*radius*w;
      float f=level(i*2.31);
      float elevation=(h+.95*f)*t*(.8+.33*k+.052*vein);
      float lift=reveal(x,z);
      elevation*=1.-.74*lift;
      float m=hash(aSeed.w*7.);
      float reflection=step(.83,m);
      float y=-1.51+elevation*(1.-1.54*reflection);
      x+=reflection*(.31+elevation*.09)*sin(74.*y+5.*time);
      float air=ramp(3.,-40.,z);
      vec3 pigment=mix(ink,pine,vein);
      float sideLight=sat(q.x*side*.52+sq(vein)*.92);
      pigment=mix(pigment,fog,.47*sideLight+.34*(1.-t));
      pigment=mix(pigment,fog,.72*air);
      float strength=(.62+.38*k)*ramp(-60.,-43.,d)*ramp(9.,4.,d)*(.71+.29*vein);
      strength*=1.-.67*reflection;
      strength*=1.-.67*lift;
      brush(vec3(x,y,z),3.43+1.94*vein,pigment,strength);
    }`,{...wash,order:7})
  pines(ctx);junk(ctx)
  points(22000,pigment+`
    void main(){
      float z=mod(48.*aSeed.x+scroll,48.)-38.,x=channel(z)+(aSeed.y-.5)*27.;
      float k=.025*sin(11.*x+time*3.+z*7.);
      vec3 p=vec3(x,-1.52+k+.06*level(63.*aSeed.x),z);
      brush(p,1.46,mix(ink,pine,aSeed.w),.61*aSeed.z*ramp(-35.,-3.,z));
    }`,{...wash,order:9})
  pole(ctx,177,17,pigment+`
    void main(){
      float i=float(gl_InstanceID);
      float x=mod(1.41*pathTime+i*1.19,34.)-17.;
      float y=4.6+.83*sin(.79*x+i*.39)+hash(i)*1.1;
      float f=aSeed.x*2.-1.;
      float angle=pathTime*4.8+i*2.31;
      vec3 p=vec3(x-.24*sq(f),y+.37*abs(f)*sin(angle)+.106*sin(PI*abs(f))+.029*aSeed.w,
        -9.+.71*f+4.*sin(4.2*i));
      brush(p,1.48,ink,.88);
    }`,{...wash,order:16})
  return {cue:2.12,frame(s){
    const l=T.MathUtils.smoothstep(s.age,.48,2.2)*(1-T.MathUtils.smoothstep(s.age,2.6,5.35))
    u.scroll.value+=s.dt*(.43+.6*s.bass+.42*s.mid+l*7.76)
    const z=-u.scroll.value
    const x=2.17*Math.sin(.11*z)+.94*Math.sin(.27*z)
    orbit(s,14.-3.41*l,.042*Math.sin(.32*s.time),.125-.129*l,[x*.73,1.29-1.27*l,-3.15],.42,.87)
  }}
}
