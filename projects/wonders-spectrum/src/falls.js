import {T} from './stage.js'
import {glow,filaments,flickers} from './spirit.js'

const river=glow+`
  uniform float current,tidal;
  vec3 water(float t,float id,float h){
    float q=hash(id*7.);
    float band=level(63.*q);
    float a=id*.876+t*4.83+current*.87+.37*sin(7.*t+id*.58+current*.4);
    float base=sin(PI*t);
    float r=1.45+2.63*sq(2.*t-1.)+1.35*t*t+.57*band+.55*sin(id*3.39+4.*t);
    float x=-1.48*sin(t*TAU+.18)+2.26*t*t;
    float y=-3.56+t*10.78+1.63*base;
    float z=-1.47-6.7*t;
    r*=.82+.21*h+.71*tidal*base;
    return vec3(x+r*cos(a),y+.59*t*sin(a),z+r*sin(a));
  }
  vec3 sea(float x,float z,out float crestHeight,out float foam){
    float wave=sin(z*1.68-current*3.2+.49*cos(x*1.75))*.095+
      .126*sin(x*.72+z*1.17-current*1.77)+.063*cos(2.23*x+3.9*z-4.5*current);
    float f=level(31.5+1.95*x);
    float h=fb(vec2(x*.41,z*.53-current*.83));
    float distance=z-(-10.+(age-.89)*10.94)+.072*sq(x)+.56*sin(x*1.3);
    float fold=bell(distance/3.09);
    float front=tidal*fold;
    crestHeight=front;
    float lip=ramp(1.35,-1.44,distance);
    foam=sat((h-.49)*4.61+.44*f+.65*front);
    float y=-3.53+wave+(h-.5)*1.16+f*.22+front*(6.45+1.9*f+1.25*h);
    z+=front*(4.16*lip+1.57+wave);
    y-=2.04*sq(front)*lip;
    return vec3(x,y,z);
  }
`
export function buildWorld(ctx){
  const {u,points,sky,orbit}=ctx
  u.tidal={value:0};u.current={value:0}
  sky(`
    void main(){
      vec2 p=screen(uv);
      float h=p.y+.085-.15*p.x+.18*sin(3.45*p.x-time*.058);
      float n=fb(5.6*p+.14*h+time*.011);
      float k=fb(19.*p+n);
      vec3 bg=vec3(.003,.007,.038)+vec3(.052,.13,.41)*sq(n)*halo(p.y,.39);
      bg+=mix(vec3(.161,.1,.54),vec3(.094,.52,.98),n)*halo(h-.33,.058)*sq(k+.35*n);
      bg+=star(p,107.,1.)*(.57+.63*halo(h-.33,.08));
      bg+=vec3(.083,.37,.57)*halo(p.y+.139,.061)*(.46+n);
      for(int i=0;i<3;i++){
        float j=float(i);
        float y=fb(vec2(6.42*p.x+7.*j,j))*(.09+.29*abs(p.x))-.159-.056*j;
        if(p.y<y)bg=mix(bg,vec3(.014,.056,.147)+.093*ice*halo(p.y-y,.019),.82);
      }
      if(p.y<-.154)bg*=ramp(-.51,-.11,p.y);
      rgba=vec4(bg,1.);
    }`)
  points(260000,river+`
    void main(){
      float id=floor(aSeed.y*173.),q=aSeed.w;
      float t=fract(aSeed.x+current*(.112+.03*hash(id)));
      float k=spark(q),f=level(63.*hash(id*7.));
      vec3 p=water(t,id,aSeed.z);
      float spill=.017+.23*pow(q,4.)+.21*tidal;
      p+=vec3(sin(q*864.),sin(q*1133.),cos(q*563.))*spill;
      float jump=crest(age-.52,3.4,.75);
      p.y-=jump*t*2.71;
      p.z+=3.5*jump*sq(t);
      vec3 c=mix(vec3(.09,.46,.96),vec3(.36,.083,.95),hash(id));
      c=mix(c,vec3(.28,1.,.94),pow(hash(id*3.74),3.));
      float light=pow(.5+.5*sin(26.*t+id*.39-5.*current),5.);
      shine(p,1.36+1.25*k,mix(c,ivory,.4*k)*(.103+.56*k+.31*light)*(.54+f)*(.34+.66*sin(PI*t)));
    }`)
  filaments(ctx,168*86,river+`
    void main(){
      float id=floor(float(gl_VertexID)/172.);
      float t=floor(mod(float(gl_VertexID),172.)*.5)+mod(float(gl_VertexID),2.);
      t/=86.;
      vec3 p=water(t,id,.5);
      float jump=crest(age-.52,3.4,.75);
      p.y-=jump*t*2.71;p.z+=3.5*jump*sq(t);
      gl_Position=project(p);
      tint=mix(ice,jade,hash(id))*(.05+.11*level(hash(id)*63.))*sin(t*PI);
    }`)
  // 星河上端的环流，流线向着水柱的源头卷入。
  points(93500,river+`
    void main(){
      float q=aSeed.w,r=.8+10.*aSeed.x,a=TAU*aSeed.y+current*.49;
      float arm=pow(.5+.5*cos(5.*a-2.95*r-current*2.8),4.);
      vec3 p=vec3(1.96+r*cos(a),6.34+.06*r+.83*sin(a)*aSeed.x+.54*aSeed.z,-8.+r*sin(a));
      float k=spark(q);
      shine(p,1.66+1.56*k,mix(ice,vec3(.63,.24,1.13),aSeed.y)*(.08+.7*k+arm*.52)*sin(aSeed.x*PI)*(.57+air));
    }`)
  points(295000,river+`
    void main(){
      float x=38.*(aSeed.x-.5),z=26.*aSeed.y-14.,q=aSeed.w;
      float edge,f;
      vec3 p=sea(x,z,edge,f);
      float k=spark(q);
      float spray=pow(aSeed.z,9.)*(.25+1.81*edge+.39*kick);
      p.y+=spray;p.z+=spray*.61;
      float shimmer=halo(x+.29*sin(7.*z+time),2.24);
      vec3 hue=mix(vec3(.024,.28,.74),vec3(.121,.79,1.22),shimmer+.4*edge);
      float light=.065+.36*k+.23*sq(f)+.065*air;
      shine(p,1.45+1.13*k,mix(hue,vec3(.84,.97,1.25),edge*f)*light*(.68+edge)*ramp(-14.,-5.,z));
    }`,{seed:728})
  points(129000,river+`
    void main(){
      if(tidal<.01){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;tint=vec3(0.);return;}
      float x=(aSeed.x-.5)*28.,a=TAU*aSeed.y,k=spark(aSeed.w);
      float z=-10.+(age-.89)*10.94-.072*sq(x)-.56*sin(x*1.3);
      float f=level(31.+x*2.1),h=fb(vec2(x*.41,z*.53-current*.83));
      float scatter=pow(aSeed.z,3.);
      float y=-3.48+tidal*(5.51+1.63*f+1.23*h+.56*sin(2.*x+current));
      vec3 p=vec3(x,y+scatter*sin(a)*2.,z+3.32+scatter*cos(a)*1.54+.76*h);
      p.y+=pow(aSeed.w,6.)*1.94;
      shine(p,1.38+1.22*k,mix(vec3(.034,.45,1.21),vec3(.73,1.1,1.4),aSeed.z)*(.24+.52*k)*tidal*ramp(6.,-.3,z));
    }`,{seed:675})
  points(37500,river+`
    void main(){
      float k=spark(aSeed.w),t=fract(aSeed.x+current*.57);
      float a=TAU*aSeed.y,r=2.3+3.7*t+.4*aSeed.z;
      vec3 p=vec3(cos(a)*r,-3.46+4.*t*(1.-t)*(.58+1.39*aSeed.z+.87*kick),r*sin(a)-1.);
      p.z+=tidal*12.*t;
      shine(p,1.67+k*2.14,mix(ice,jade,aSeed.z)*(.17+.54*k)*sin(t*PI));
    }`)
  flickers(ctx,'ice',6300)
  return {cue:2.5,frame(s){
    const t=s.age,jump=T.MathUtils.smoothstep(t,.23,1.51)*(1-T.MathUtils.smoothstep(t,3.12,4.38))
    u.tidal.value=jump
    u.current.value+=s.dt*(.86+.45*s.mid+.55*s.kick+1.03*jump)*(1-2.56*jump)
    orbit(s,14.26-1.9*jump,.24*Math.sin(s.time*.26),.13-.186*jump,[0,1.16-.81*jump,-1.67],.71,1.05)
  }}
}
