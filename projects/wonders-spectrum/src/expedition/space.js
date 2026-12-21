import {T,clamp} from '../stage.js'
export {T,TAU,random,attributes,clamp,surface,seeds} from '../stage.js'
export const mix=(a,b,f)=>a+(b-a)*f
export const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const windowed=(a,b,c,d,t)=>ease(a,b,t)*ease(d,c,t)
export const gauss=(x,w)=>Math.exp(-((x/w)**2))
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const group=parent=>{const g=new T.Group();parent.add(g);return g}
export const uniforms=values=>Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
export function place(obj,x,y,z,r){
  obj.visible=r>.001
  obj.position.set(x,y,z)
  obj.scale.setScalar(Math.max(.00001,r))
}

export const score=`
  uniform float rise,hit,burst,travel,portrait,jetSpeed;
  const vec3 electric=vec3(.068,.43,1.22),copper=vec3(1.25,.245,.041);
  vec3 safeAxis(vec3 n){return normalize(cross(n,abs(n.y)>.98?vec3(1.,0.,0.):vec3(0.,1.,0.)));}
`
export const point=score+`
  void emit(vec3 p,vec3 light,float size){
    gl_Position=project(p);
    float h=pixels*size;
    gl_PointSize=clamp(h,1.,26.);
    tint=light*min(1.,sq(h))*ramp(.14,1.8,gl_Position.w);
  }
`
export const bodyVertex=`
  in vec3 position,normal;
  out vec3 globe,norm,eye;
  void main(){
    globe=position;
    norm=normalize(mat3(modelMatrix)*normal);
    eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=project(position);
  }
`
export const bodyFragment=score+`
  in vec3 globe,norm,eye;
  out vec4 rgba;
  uniform vec3 sunlight;
  vec2 mapUV(vec3 n){return vec2(atan(n.x,n.z)/TAU+.5,asin(clamp(n.y,-1.,1.))/PI+.5);}
  float cloud(vec2 p){
    float a=0.,s=.59;
    for(int i=0;i<6;i++){
      a+=field(p)*s;p=mat2(1.73,-1.31,1.31,1.73)*p+11.7;s*=.493;
    }
    return a;
  }
`
// 在球面轮廓之外积分一层薄气辉，朝阳面的散射更强。
export function limb(ctx,parent,color,width=.12){
  const u=uniforms({gas:v(...color),thickness:width,glow:1})
  const mat=ctx.material(bodyVertex,bodyFragment+`
    uniform vec3 gas;
    uniform float thickness,glow;
    void main(){
      vec3 V=normalize(eye),N=normalize(norm);
      float rho=length(cross(V,N))*(1.+thickness);
      float h=(rho-1.)/thickness;
      float sun=sat(.53+.56*dot(normalize(N-V*dot(V,N)),sunlight));
      float density=exp(-max(0.,h)*5.6)*ramp(1.,.56,h);
      rgba=vec4(gas*glow*density*(.22+sun*sun*1.4+.15*hit),1.);
    }`,{side:T.BackSide,depthTest:true},u)
  ctx.add(new T.SphereGeometry(1+width,128,72),mat,parent,T.Mesh,3)
  return u.glow
}

export function universe(ctx,backdrop){
  const {u}=ctx
  Object.assign(u,uniforms({sunlight:v(-.72,.54,.38).normalize(),sunpos:new T.Vector2(-.58,.18),
    flare:.82,band:0.,dim:1.,drift:0.,travel:0.,rise:0.,burst:0.,hit:0.,portrait:0.,jetSpeed:0.,
    overcast:0.,warp:1.}))
  ctx.sky(backdrop||score+`
    uniform vec2 sunpos;
    uniform float flare,band,dim,drift,overcast;
    float stars(vec2 q,float k,float seed){
      vec2 p=q*k;vec2 id=floor(p);
      vec2 d=fract(p)-.17-.66*vec2(hash2(id+seed),hash2(id-21.55));
      float b=hash2(id+3.55);
      return pow(b,12.)*exp(-dot(d,d)*412.)*(.76+.21*sin(seed+time*2.+id.y)+.45*air);
    }
    void main(){
      vec2 q=screen(uv),p=q+vec2(look.x*.19,look.y*.19)+vec2(.023*sin(travel*.11),.006*drift);
      vec2 n=rot(-.38+.159*sin(drift*.47))*(p-vec2(.13,.045));
      n.y+=.052*sin(n.x*4.+2.);
      float a=fb(n*vec2(4.,11.)+23.2),b=fb(n*vec2(11.,24.)+a*2.36+17.);
      float dust=fb(n*vec2(45.,79.)+b*2.51);
      float ridge=bell((n.y+.16*(a-.52))*(4.1-1.42*band));
      float haze=ridge*sq(a+.18)*(.14+b)*(.38+dust)*(.7+1.48*band);
      vec3 hue=mix(vec3(.026,.089,.221),vec3(.31,.13,.071),ramp(.02,.82,a+.24*n.x-.094));
      vec3 c=vec3(.0017,.004,.012)+hue*haze*1.24+vec3(.007,.012,.034)*a;
      c*=1.-.67*ramp(.54,.83,b)*ridge;
      c+=vec3(.059,.117,.174)*pow(dust,2.)*ridge*band;
      c+=mix(vec3(.56,.771,1.),ivory,field(p*161.))*(stars(p,78.,5.)+.52*stars(p,212.,17.)+
         (.23+ridge*(.58+.86*band))*stars(p,311.,29.));
      vec2 d=q-sunpos;
      float r=length(d);
      if(overcast>.001){
        vec2 wind=p*vec2(3.3,7.3)+vec2(time*.069,0.);
        float depth=fb(wind+vec2(.4*b,.47*a));
        float storm=fb(wind*3.1+depth*2.86+.1*dust);
        vec3 fog=vec3(.177,.36,.552)*(.24+.78*depth+.61*storm);
        fog+=vec3(.61,.78,.85)*bell((p.y-.038-.14*depth)*3.4)*(.34+.81*a)*(.43+storm);
        c=mix(c,fog*mix(1.2,.21,ramp(-.14,.53,p.y)),overcast);
      }
      float corona=.026/(.024+r)+.36*exp(-r*12.)+1.92*exp(-r*66.);
      float beam=bell(d.y*420.)*exp(-abs(d.x)*8.1)+.23*bell(d.y*182.)*exp(-abs(d.x)*4.66);
      float blaze=pow(.5+.5*cos(18.*atan(d.y,d.x)),12.)*exp(-r*26.);
      c+=mix(vec3(1.,.487,.216),vec3(1.,.89,.66),exp(-r*23.))*
        (corona+beam+blaze+.89*exp(-r*216.))*flare;
      rgba=vec4(c*dim,1.);
    }`)
  // 导航星与穿越视场的近尘分别运动。速度提升时，拉长真实透视投影下的星迹。
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(5400*2*3),3))
  ctx.add(g,ctx.material(score+`
    out vec3 light;
    uniform float warp;
    void main(){
      float i=float(gl_VertexID/2),tip=float(gl_VertexID%2);
      float angle=hash(i+33.)*TAU;
      vec2 dir=vec2(cos(angle),sin(angle));
      float depth=fract(hash(i+5.)+jetSpeed*(.07+.17*hash(i+12.)));
      float z=.058+depth;
      vec2 p=dir*(.046+.57*hash(i+71.))/(z+tip*(.003+.093*burst*warp));
      p.x/=ratio;
      gl_Position=vec4(p*2.,.99987,1.);
      light=mix(ice,ivory,hash(i+2.))*(1.-.93*tip)*(.035+.96*burst)*pow(hash(i+22.),4.)*warp*
        ramp(.03,.23,depth)*ramp(1.,.82,depth);
    }`,`in vec3 light;out vec4 rgba;void main(){rgba=vec4(light,1.);}`,{depthTest:true}),ctx.scene,T.LineSegments,2)
}

// 主视场上下为现有播放器让位。隐藏控件后镜头慢慢靠近，拖动与缩放仍在同一轨道上。
export function cameraRig(ctx){
  let hud=1
  return (s,dt,{d=14,yaw=0,pitch=.045,target=[0,0,0],fit=1.48,drag=.66}={})=>{
    hud+=((document.body.matches('.clean,.idle')?0:1)-hud)*-Math.expm1(-5*dt)
    const w=innerWidth,h=innerHeight
    const top=h<521?40:w<=650?54:64,bottom=h<521?68:w<=650?136:122
    ctx.camera.setViewOffset(w,h,0,.47*hud*(bottom-top),w,h)
    const z=Math.max(1.,fit/Math.max(.34,s.aspect),1./Math.max(.63,1-hud*(top+bottom)*.82/h))
    ctx.orbit(s,d*z,yaw,pitch,target,drag,0)
  }
}
