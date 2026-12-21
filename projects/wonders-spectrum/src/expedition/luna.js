import atlasURL from './moon_1024.jpg?inline'
import {T,v,uniforms,attributes,surface,score,point,place,ease,windowed,mix} from './space.js'
import {earth} from './earth.js'
import {lunarBase} from './lunar-base.js'

// 一个三角单元有岩面、内侧和三条断面。解体之后沿各自的抛物线脱离月心，再切入有倾角的行星环。
function rocks(){
  const sphere=new T.IcosahedronGeometry(1,25)
  const raw=sphere.getAttribute('position')
  const outer=[],center=[],edge=[],index=[]
  for(let i=0;i<raw.count;i+=3){
    const pts=[0,1,2].map(j=>{
      const p=v().fromBufferAttribute(raw,i+j)
      const {x,y,z}=p
      return p.addScaledVector(v(Math.sin(y*327),Math.cos(z*453),Math.sin(x*390)),.009).normalize()
    })
    const mid=pts[0].clone().add(pts[1]).add(pts[2]).multiplyScalar(1/3)
    const offset=outer.length/3
    for(let j=0;j<4;j++){
      const p=j<3?pts[j]:mid
      outer.push(p.x,p.y,p.z);center.push(mid.x,mid.y,mid.z)
      edge.push(+(j===0),+(j===1),+(j===2))
    }
    index.push(offset,offset+1,offset+2)
    for(let j=0;j<3;j++)index.push(offset+j,offset+(j+1)%3,offset+3)
  }
  return attributes(new T.BufferGeometry(),{rock:[outer,3],center:[center,3],edge:[edge,3]}).setIndex(index)
}
const stone=`
  uniform vec3 moonPos,earthPos;
  uniform float moonR,earthR,fracture,eruption,ring,spin,flyBy,cycle;
  vec3 rotateMoon(vec3 p){
    p.xz=rot(spin)*p.xz;
    p.xy=rot(-.24)*p.xy;
    return p;
  }
  vec3 debris(vec3 anchor,vec3 offset,float key){
    float l=hash(key+.112),b=hash(key+4.7),c=hash(key+69.3);
    float explosion=ramp(.0,.54,eruption-.14*c);
    vec3 n=rotateMoon(normalize(anchor));
    vec3 source=moonPos+n*(moonR*(1.+explosion*(.14+.38*l)));
    vec3 kickDir=normalize(n+.59*vec3(b-.5,l-.5,c-.5));
    vec3 ballistic=kickDir*(3.+6.14*l);
    float pass=step(.82,l)*step(-.033,kickDir.z);
    ballistic+=pass*vec3(7.3*sign(kickDir.x),3.*(b-.5),22.5);
    source+=ballistic*explosion;
    float settle=ramp(.02,.93,ring+.07*l);
    float radius=earthR*(1.38+1.46*b+.17*sq(l)+.13*step(.38,b)+.08*step(.76,b));
    float a=atan(n.z,n.x)+cycle*(.24+.46*(1.-b))+.74*c;
    float h=.16*(c-.5)+.13*sin(5.*a+b*5.)*l;
    vec3 orbit=vec3(radius*cos(a),h,radius*sin(a));
    orbit.yz=rot(.39)*orbit.yz;orbit.xy=rot(.294)*orbit.xy;
    if(explosion>0.){
      offset.xy=rot((b-.46)*explosion*(time*1.87+2.1))*offset.xy;
      offset.xz=rot((l-.53)*explosion*(time*1.45+2.7))*offset.xz;
      offset*=mix(1.,.18+.72*sq(c),settle)*mix(1.,.39+.56*l,explosion);
    }
    return mix(source,earthPos+orbit,settle)+offset;
  }`

export function satellite(ctx){
  const tex=new T.TextureLoader().load(atlasURL)
  tex.wrapS=T.RepeatWrapping
  const u=uniforms({moonMap:tex,moonPos:v(),earthPos:v(),moonR:3,earthR:2,
    fracture:.2,eruption:0,ring:0,spin:0,flyBy:0,cycle:0,fade:1})
  const base=lunarBase(ctx,u)
  const mat=ctx.material(score+stone+`
    in vec3 rock,center,edge;
    out vec3 local,uvw,P;
    out float tag;
    void main(){
      float id=float(gl_VertexID/4);
      tag=hash(id+34.);
      local=rock;uvw=edge;
      float depth=(1.-dot(edge,vec3(1.)))*(.023+.063*tag);
      vec3 rel=rock-center-depth*center;
      vec3 p=debris(center,rotateMoon(rel)*moonR,id);
      gl_Position=project(p);P=p;
    }`,score+`
    uniform sampler2D moonMap;
    uniform vec3 sunlight;
    uniform float fracture,eruption,ring,fade,spin;
    in vec3 local,uvw,P;
    in float tag;
    out vec4 rgba;
    vec2 st(vec3 n){return vec2(atan(n.x,n.z)/TAU+.5,asin(clamp(n.y,-1.,1.))/PI+.5);}
    void main(){
      vec3 n=normalize(local);
      vec2 q=st(n);
      float r=texture(moonMap,q).r;
      vec3 N=n;N.xz=rot(spin)*N.xz;N.xy=rot(-.24)*N.xy;
      vec3 rock=normalize(cross(dFdx(P),dFdy(P)));
      vec3 eye=normalize(cameraPosition-P);
      float wall=1.-dot(uvw,vec3(1.));
      vec3 normal=normalize(mix(N,rock,.79*eruption+.196));
      float grit=fb(n.xy*62.+n.z*45.);
      float light=sat(dot(sunlight,normal)+.76*(r-.49)+.26*(grit-.46));
      float rim=pow(1.-abs(dot(eye,N)),3.);
      vec3 c=vec3(.81,.833,.93)*(.036+light*light*1.3)*(.17+.83*r)*(.61+.65*grit);
      c+=ice*.29*rim*(1.-ring);
      float power=level(tag*64.);
      // 断层用岩面坐标计算，与碎片一起转动，分离时露出琥珀色断面。
      float sampleA=fb(n.xy*4.2+n.z*3.);
      vec2 f=(n.xy+.57*n.z)*4.83+.77*sampleA+.18*grit;
      float a=7.,b=7.;
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 cell=vec2(i,j),id=floor(f)+cell;
        vec2 d=cell+vec2(hash2(id),hash2(id+4.21))-fract(f);
        float l=dot(d,d);
        b=min(b,max(l,a));a=min(a,l);
      }
      float fire=(1.-ramp(.0,.028+.073*fracture,b-a))*ramp(.28,.74,fracture+.5*sampleA+.14*power);
      float seam=min(uvw.x,min(uvw.y,uvw.z));
      float split=ramp(.58,.97,fracture)*(1.-ramp(.0,.063,seam))*pow(tag,3.);
      float edge=max(split,fire)+ramp(.0,.9,wall)*(.27+tag);
      c+=mix(copper,ivory,fire*fracture*.68)*edge*(.66+2.41*fracture+power)*(1.-ring*.98)*
        (1.-eruption*(.96-.49*tag));
      rgba=vec4(c*fade,1.);
    }`,surface,u)
  const moon=ctx.add(rocks(),mat,ctx.scene,T.Mesh,0)
  const dust=ctx.points(160000,point+stone+`
    uniform float fade;
    void main(){
      float theta=aSeed.x*TAU,h=aSeed.y*2.-1.,r=sqrt(1.-h*h);
      vec3 n=vec3(r*sin(theta),h,r*cos(theta));
      float key=float(gl_VertexID);
      vec3 p=debris(n,rotateMoon(n)*.19*aSeed.w,key);
      float glow=level(64.*aSeed.z);
      vec3 c=mix(vec3(.33,.51,.8),ivory,aSeed.w);
      c=mix(c,vec3(1.5,.31,.09),eruption*(1.-ring));
      float lit=.079+.51*pow(aSeed.w,4.)+.24*glow;
      emit(p,c*lit*(.29+eruption)*fade,1.04+1.37*sq(aSeed.w)+.56*glow);
    }`,{extra:u,order:8,seed:1513})
  return (planet,x,y,z,r,t,amount=1)=>{
    moon.visible=dust.visible=amount>.008
    u.earthPos.value.copy(planet.root.position);u.earthR.value=planet.root.scale.x
    u.moonPos.value.set(x,y,z)
    u.moonR.value=r
    u.fade.value=amount
    u.fracture.value=.065+.24*ctx.u.bass.value+.64*ease(-2.57,-.07,t)
    u.eruption.value=ease(-.015,1.08,t)
    u.ring.value=ease(.68,3.7,t)
    u.spin.value=-.07+.29*Math.sin(.28*ctx.u.travel.value)
    u.cycle.value=ctx.u.travel.value
    base()
  }
}
export function lunar(ctx){
  const planet=earth(ctx),moon=satellite(ctx)
  ctx.u.sunpos.value.set(-.45,.33)
  ctx.u.sunlight.value.set(-.81,.49,.245).normalize()
  return ({s,t,focus,portrait:h,power})=>{
    const orbit=windowed(.19,2.79,5.23,7.37,t)
    const x=mix(-5.1,-.43,h),y=mix(-1.16,-4.88,h)
    place(planet.root,x*(1-orbit),y*(1-orbit),-5+4.8*orbit,2.12+.31*orbit)
    planet.root.rotation.set(.16,-1.45+.069*s.path,-.31)
    const far=t>6.42
    const swell=1-windowed(5.04,6.38,6.44,7.74,t)
    const r=(3.33+.83*focus+.23*Math.sin(.48*s.path))*(far?swell:1)
    moon(planet,2.33-2.38*h+.49*Math.cos(.37*s.path),.29+2.16*h,.32+.81*focus,r,
      far?-6:t,swell)
    ctx.u.band.value=.23+.46*power
    return {d:14.31+1.6*orbit-.84*focus,pitch:.037,yaw:.07*Math.sin(s.path*.17),fit:1.37-.59*h}
  }
}
