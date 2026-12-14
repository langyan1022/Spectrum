import {T,seeds} from './stage.js'
import {glow,pole,flickers} from './spirit.js'
import {opening} from './constellation.js'

const stars=glow+`
  uniform float scatter,heavens;
  uniform vec3 latest;
  vec3 sphere(float s){
    return vec3(s*3.65*cos(heavens),2.29+.59*s*sin(heavens*2.1),-3.5+s*4.07*sin(heavens));
  }
  vec3 universe(vec3 p,float n,float side){
    float h=hash(n*371.84),w=hash(n*853.);
    float r=.59+7.73*pow(h,1.32);
    float a=heavens*2.04+log(1.+r)*2.56+step(.0,side)*PI+(w-.5)*(.38+.71*sq(sin(53.*n)));
    vec3 q=vec3(cos(a)*r,.91*sin(a*2.+heavens)+1.64*(hash(n*12.)-.5),sin(a)*r);
    float t=ramp(.32*abs(sin(n*25.)),.79+.21*w,scatter);
    vec3 v=mix(p,q,t);
    v.xz=rot(2.57*scatter*(1.-scatter)*side)*v.xz;
    v.y+=4.41*scatter*(1.-scatter);
    return v;
  }
`
export function buildWorld(ctx){
  const {u,sky,points,orbit}=ctx
  const books=[opening(711),opening(3522),opening(4203)]
  u.scatter={value:0};u.heavens={value:0};u.latest={value:new T.Vector3(0,0,40)}
  sky(`
    void main(){
      vec2 p=screen(uv);
      vec2 q=rot(.43+.04*sin(time*.13))*p;
      float gas=fb(q*4.8+.014*time);
      float n=fb(q*21.+2.*gas);
      float stream=halo(q.y+.038-.25*q.x*q.x,.089+.041*gas);
      vec3 hue=mix(vec3(.068,.26,.62),vec3(.78,.263,.049),ramp(-.43,.35,p.x));
      vec3 c=vec3(.003,.006,.017)+hue*(.06+.67*stream)*pow(n*gas*1.52,3.);
      c+=star(p,128.,.43)*(.46+.91*stream)+star(p,53.,.72)*.72;
      rgba=vec4(c,1.);
    }`)
  pole(ctx,2390,38,stars+`
    void main(){
      float i=float(gl_InstanceID);
      float a=mod(i,19.)-9.,b=18.*aSeed.x-9.;
      vec2 xy=(i<19.?vec2(a,b):vec2(b,a))*.732;
      float f=level(i*1.67),k=spark(aSeed.w);
      float d=length(xy-latest.xy);
      float pulseWave=bell((d-latest.z*6.)/.31);
      vec3 p=vec3(xy.x,-1.64+.014*aSeed.z+.12*pulseWave,xy.y);
      vec3 target=universe(p,aSeed.w,sign(i-18.5));
      float node=bell((fract(b+.5)-.5)/.063);
      vec3 hue=mix(vec3(.066,.34,.67),vec3(.82,.45,.155),ramp(-6.5,6.5,p.x));
      shine(target,1.22+1.08*k,mix(hue,ivory,node)*(.176+.28*f+.16*k+.64*pulseWave));
    }`)
  const g=new T.InstancedBufferGeometry().copy(seeds(1710,46))
  const stones=new T.InstancedBufferAttribute(new Float32Array(361*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('play',stones)
  points(1710,stars+`
    in vec4 play;
    out float opacity;
    void main(){
      float a=aSeed.x*TAU,v=2.*aSeed.y-1.;
      float r=.337*sqrt(1.-v*v);
      vec3 offset=vec3(r*cos(a),.187*v,r*sin(a));
      vec3 p=vec3(play.x,-1.463,play.y)+offset;
      float f=level(mod(play.w,64.));
      float k=spark(aSeed.w);
      float newStone=1.-ramp(0.,.35,latest.z);
      if(distance(play.xy,latest.xy)<.05){
        p.y+=3.31*sq(newStone);
        p.x+=1.4*play.z*newStone;
      }
      float edge=pow(1.-abs(dot(normalize(offset),normalize(cameraPosition-p))),2.);
      vec3 hue=play.z<0.?vec3(.052,.57,1.33):vec3(1.12,.802,.423);
      vec3 center=play.z<0.?vec3(.001,.004,.017):vec3(.43,.42,.39);
      vec3 light=mix(center,hue,.84*edge+.16*k);
      vec3 target=universe(p,aSeed.w+play.w*.017,play.z);
      float fade=sat(scatter*5.);
      opacity=mix(.61,0.,fade);
      shine(target,1.4+.78*k,mix(light,hue*.43,fade)*(.57+.43*f+.73*k));
    }`,{geometry:g,order:13,props:{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor},
    fragment:`in vec3 tint;in float opacity;out vec4 rgba;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float power=max(.0,1.-r*r);
      rgba=vec4(tint*sq(power),opacity*power);
    }`})
  pole(ctx,38800,2,stars+`
    void main(){
      float side=2.*float(gl_InstanceID)-1.;
      float a=TAU*aSeed.x,k=spark(aSeed.w),v=2.*aSeed.y-1.;
      float r=sqrt(1.-v*v),f=level(63.*aSeed.x);
      vec3 axis=vec3(cos(a)*r,v,sin(a)*r);
      vec3 p=sphere(side)+(1.04+.081*kick)*axis;
      float rim=sq(1.-abs(dot(axis,normalize(cameraPosition-p))));
      vec3 hue=side<0.?vec3(.089,.54,1.46):vec3(1.27,.55,.071);
      float stream=smoothstep(.35,.97,aSeed.z);
      p+=axis*stream*(.047+.33*f+.21*sin(a*16.+time*2.));
      float light=.85*rim+.1*k+(side>0.?.091:.004);
      vec3 orbitStar=vec3(2.34*side*cos(2.04*heavens),.8,2.34*side*sin(2.04*heavens))+axis*.74;
      shine(mix(p,orbitStar,scatter),1.42+k,hue*light*(.64+.54*f));
    }`)
  pole(ctx,52900,2,stars+`
    void main(){
      float s=2.*float(gl_InstanceID)-1.,k=spark(aSeed.w);
      float t=fract(aSeed.x+.104*pathTime);
      float a=heavens-t*4.91;
      float r=3.71+t*3.7+.27*sin(9.*pathTime+aSeed.z*41.);
      vec3 p=vec3(s*r*cos(a),2.29+.59*s*sin(a*2.1)-t*4.1,-3.5+s*r*sin(a)+3.8*t);
      p+=vec3(cos(87.*aSeed.y),sin(87.*aSeed.y),cos(41.*aSeed.y))*(.08+.86*aSeed.z*t);
      vec3 c=s<0.?vec3(.051,.44,1.32):vec3(1.32,.53,.082);
      shine(universe(p,aSeed.w,s),1.31+1.22*k,c*(.108+.75*k)*sin(PI*t)*(.52+level(63.*aSeed.y)));
    }`)
  flickers(ctx,'mix(ice,amber,aSeed.x)')
  let turn=99,book=0,tempo=0,moving=false
  function draw(){
    const entry=books[book][turn]
    let j=0
    entry.board.forEach((side,i)=>{
      if(!side)return
      const x=(i%19-9)*.732,y=(Math.floor(i/19)-9)*.732
      stones.setXYZW(j++,x,y,side,i)
      if(i===entry.move)u.latest.value.set(x,y,0)
    })
    g.instanceCount=j
    stones.needsUpdate=true
  }
  draw()
  return {cue:1.84,frame(s){
    tempo+=s.dt
    const t=s.age
    const spread=T.MathUtils.smoothstep(t,.16,2.18)*(1-T.MathUtils.smoothstep(t,2.76,5.57))
    u.scatter.value=spread;u.heavens.value+=s.dt*(.119+.138*s.mid+.24*s.kick+.79*spread)
    u.latest.value.z+=s.dt
    if(spread>.999&&!moving){book=(book+1)%books.length;turn=82;moving=true;draw()}
    if(spread<.03){
      moving=false
      if(tempo>.44&&s.playing&&(s.beat||s.kick>.74||tempo>1.41)){
        tempo=0;turn=(turn+1)%books[book].length;draw()
      }
    }
    orbit(s,19.21-4.6*spread,.32*Math.sin(.164*s.path)+.66*spread,.605+.143*Math.sin(.184*s.time)+.29*spread,[0,-.38,0],.68,1.19)
  }}
}
