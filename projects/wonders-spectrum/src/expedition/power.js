import {T,group,uniforms,point,place,TAU,windowed,mix} from './space.js'
import {earth,engines} from './earth.js'
import {draft,outlets} from './draft.js'

// 外瓣各绕自己的切线铰轴偏转。深度面、光丝和附着的微粒必须走同一套变换。
const swivel=`
  uniform float aperture;
  vec3 hinge(vec3 p){
    float sector=floor(atan(p.z,p.x)*21./TAU+.5);
    vec2 dir=vec2(cos(sector*TAU/21.),sin(sector*TAU/21.));
    vec2 offset=vec2(dot(dir,p.xz)-3.53,p.y-8.23);
    float flex=.036-.41*aperture-.14*level(mod(sector*3.+64.,64.));
    vec2 shift=rot(flex)*offset-offset;
    p.xz+=dir*shift.x;p.y+=shift.y;
    return p;
  }`

export function reactor(ctx){
  const root=group(ctx.scene)
  const u=uniforms({throttle:0,coupling:1,ports:outlets().map(t=>new T.Vector3(...t))})
  Object.assign(ctx.u,uniforms({aperture:0}))
  const ribs=[]
  for(let j=0;j<7;j++){
    const a=j*TAU/7
    for(const sign of [-1,1]){
      const xyz=(r,y,w)=>[r*Math.cos(a)-sign*w*Math.sin(a),y,r*Math.sin(a)+sign*w*Math.cos(a)]
      const pipe=[xyz(12.5,.63,.87),xyz(10.73,1.03,.84),xyz(8.82,3.05,.71),
        xyz(5.19,6.92,.57),xyz(4.02,7.54,.48),xyz(3.98,8.46,.48)]
      for(let i=1;i<pipe.length;i++)ribs.push([pipe[i-1],pipe[i],i%2?.43:-.12,1.27])
    }
  }
  const foot=draft(ctx,root,'engine',{base:[-.68,.95],tower:[-.43,.92],buttress:[-.14,1.14]},
    {gain:.75,dust:3,extra:ribs})
  const head=draft(ctx,root,'engine',{chamber:[-.52,1.08],nozzle:[-.36,.92],beam:[.8,1.3]},
    {gain:.69,dust:2,ghost:.041})
  const fins=draft(ctx,root,'engine',{vanes:[.47,1.01]},{gain:.63,move:swivel,ghost:.034})
  // 24 个副孔与中心孔使用真实孔心。各束先独立跳动，随低频收束成一股等离子体。
  ctx.points(111000,point+`
    uniform vec3 ports[24];
    uniform float throttle,coupling;
    void main(){
      int id=gl_VertexID%30;
      bool axis=id>=24;
      vec3 src=axis?vec3(0.,0.,.54):ports[id%24];
      float band=level(axis?2.:float(id)*2.62);
      float t=fract(aSeed.x+jetSpeed*(.39+.21*aSeed.z));
      float heat=throttle+.28*band;
      float h=t*(axis?9.+36.*heat:2.62+4.94*band+17.*heat);
      float merge=ramp(.48,8.2,h)*(.21+.77*ramp(.15,1.,heat));
      float ang=TAU*aSeed.y;
      float knot=.68+.32*sin(h*2.67-jetSpeed*6.);
      float size=src.z*(.61+.74*merge)+.15*h*(.4+.64*knot);
      vec2 base=src.xy*(1.-.89*merge);
      vec2 offset=size*sqrt(aSeed.z)*vec2(cos(ang),sin(ang));
      offset+=.12*sin(h*2.02-2.3*travel+src.xy*7.)*ramp(0.,4.,h);
      vec2 xz=rot(h*.067)*(base+offset);
      vec3 p=vec3(xz.x,8.51+h,xz.y);
      vec3 plasma=mix(vec3(.024,.24,1.31),vec3(.38,.94,1.44),1.-aSeed.z);
      plasma+=ivory*.82*bell((h-1.21)*1.25);
      float gain=(.24+.34*band+.53*heat)*(.59+.65*knot)*sq(1.-t);
      emit(p,plasma*gain*coupling,(1.47+.96*aSeed.w+.71*heat)*coupling);
    }`,{parent:root,extra:u,seed:168,order:8})
  ctx.points(33600,point+`
    uniform float throttle,coupling;
    void main(){
      float a=aSeed.y*TAU;
      float t=fract(aSeed.x+jetSpeed*.37);
      float h=t*(7.+33.*throttle);
      float r=(.22+.33*bell((h-4.)*.51)+.06*h)*sqrt(aSeed.z);
      vec3 p=vec3(r*cos(a),8.49+h,r*sin(a));
      vec3 plasma=mix(vec3(.31,1.13,1.91),electric,aSeed.z);
      float n=(.42+.58*sq(sin(h*1.3-travel*2.)))*(.11+.67*throttle);
      emit(p,plasma*n*sq(1.-t)*coupling,2.37*coupling);
    }`,{parent:root,extra:u,seed:475,order:8})
  ctx.points(23800,point+`
    uniform float coupling,throttle;
    void main(){
      float leg=floor(aSeed.x*7.);
      float flow=fract(aSeed.y+jetSpeed*.313);
      float a=TAU*(leg+.012*(aSeed.w-.5))/7.;
      float r=mix(12.55,3.87,flow);
      float y=.73+7.62*pow(flow,1.26);
      vec2 dir=vec2(cos(a),sin(a));
      vec2 p=r*dir+vec2(-dir.y,dir.x)*(aSeed.z>.5?1.:-1.)*(.82-.33*flow+.21*(aSeed.w-.5));
      float local=level(leg*9.);
      float glow=.14+bell((fract(flow-.61*travel+leg*.24)-.5)*13.)*(.45+local);
      emit(vec3(p.x,y+.17*aSeed.z,p.y),mix(copper,ivory,aSeed.w)*glow*coupling,
        coupling*(1.23+1.31*sq(aSeed.w)+throttle*.3));
    }`,{parent:root,extra:u,seed:289})
  return {root,run(s,focus,power,appear=1){
    const thrust=.11+.21*s.bass+.12*s.kick+.26*focus+.67*power
    u.coupling.value=appear
    ctx.u.aperture.value=.19*s.bass+.13*s.kick+.16*focus+.74*power
    u.throttle.value=thrust
    foot.gain.value=(.75+.21*thrust)*appear
    head.gain.value=(.65+.19*thrust)*appear
    fins.gain.value=(.59+.42*thrust)*appear
  }}
}

export function ignition(ctx){
  const planet=earth(ctx),fire=engines(ctx,planet),unit=reactor(ctx)
  ctx.u.sunpos.value.set(-.396,.29)
  // 地表路网从机座向远方延伸，远景由万座引擎接替。
  const u=uniforms({nearby:1})
  ctx.points(48800,point+`
    uniform float nearby;
    void main(){
      float strip=floor(aSeed.x*56.);
      float a=TAU*strip/56.;
      float t=fract(aSeed.y-.089*jetSpeed);
      float r=13.+46.*t;
      float w=sign(aSeed.z-.5)*(.29+2.31*sq(aSeed.z)*t)+.17*aSeed.w;
      vec3 p=vec3(cos(a)*r-sin(a)*w,.12-29.*t*t,sin(a)*r+cos(a)*w);
      float brightness=pow(aSeed.w,4.)*sq(1.-t)*(.61+1.17*level(strip));
      emit(p,mix(ice,amber,step(.63,aSeed.z))*brightness*nearby,1.14+1.46*aSeed.z);
    }`,{parent:unit.root,extra:u,seed:871})
  return ({s,focus,power,portrait,t})=>{
    const far=windowed(.37,2.03,3.42,6.17,t)
    const close=1-far
    u.nearby.value=close
    const r=mix(24.,3.42,far)
    place(planet.root,-.36*far,.42*far-32.8*close,-17.3*close,r)
    planet.root.rotation.set(.39+.052*Math.sin(s.path*.34),-1.67+.074*s.path,-.33)
    planet.u.shadow.value=.56+.16*far
    ctx.u.band.value=.29+.48*far
    ctx.u.flare.value=1.11+.54*s.air
    ctx.u.warp.value=.28+.72*far
    fire(far*(.81+.14*s.charge+.18*power),.54*power+.39*far,.31*far)
    place(unit.root,0,-2.09-.32*focus-2.78*far,0,(.412+.039*focus)*close)
    unit.root.rotation.y=-.34+.129*s.path
    unit.run(s,focus,power,close)
    return {d:13.52+1.47*far,yaw:.138*Math.sin(.22*s.path),pitch:.11+.28*close+.134*Math.sin(s.path*.29)*close,
      fit:1.12+.12*portrait}
  }
}
