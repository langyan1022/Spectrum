import {group,point,place,TAU,uniforms} from './space.js'
import {draft} from './draft.js'
import {antenna} from './antenna.js'
import {earth} from './earth.js'
const {sin,cos}=Math

// 太阳翼一侧两排，以尾段横梁为轴追光。细分光伏单元与背面桁架共用支点。
function panels(){
  const wires=[]
  for(const sign of [-1,1]){
    const at=(x,z,y=0)=>[-14+x,y,z*sign]
    for(const side of [-1,1]){
      const path=(u,z,y)=>at(side*u,z,y)
      wires.push([path(.14,1),path(.14,15.6),-.12,1.52])
      for(let j=0;j<5;j++){
        const z=3.6+j*2.4
        for(let i=0;i<=9;i++){
          const u=.27+i*.219
          const rim=!i||i===9
          wires.push([path(u,z),path(u,z+2.3),rim?.48:-.91,rim?1.02:.6])
        }
        for(let i=0;i<=12;i++){
          const v=z+i*2.3/12
          const rim=!i||i===12
          wires.push([path(.27,v),path(2.24,v),rim?-.29:-.93,rim?1.09:.59])
        }
        wires.push([path(2.24,z),path(.14,z+1.15,-.33),-.6,.81],
          [path(.14,z+1.15,-.33),path(2.24,z+2.3),-.6,.81])
      }
    }
    for(let j=0;j<23;j++){
      const z=1.25+.612*j
      wires.push([at(.14,z),at(-.14,z+.612),-.29,.83],[at(-.14,z),at(.14,z+.612),-.54,.83])
    }
  }
  return wires
}

function docking(){
  const rim=[]
  const at=(n,r,x)=>[x,r*cos(n*TAU/40),r*sin(n*TAU/40)]
  for(let i=0;i<40;i++){
    for(const [x,r] of [[15.56,2.21],[16.57,2.42],[17.49,2.29],[18.26,2.02],[19.83,.83],[19.85,.61]]){
      rim.push([at(i,r,x),at(i+.87,r,x),x===16.57||x===19.85?.42:-.33,.87])
    }
    if(i%10>=2&&i%10<=8){
      rim.push([at(i,2.28,15.84),at(i,2.45,16.7),-.32,.91],[at(i,2.45,16.7),at(i,2.2,17.92),-.51,.85],
        [at(i,2.21,17.92),at(i+.62,2.21,17.92),.67,1.39])
    }
    if(i%2===0)rim.push([at(i,1.99,18.29),at(i,.84,19.83),-.37,.74])
  }
  return rim
}

// 64 个扇区的舷灯、泊位和粒子随环舱的局部坐标一起旋转。
function wheel(ctx,parent,id,x,r,rate,tone,track,extra){
  const braces=[]
  const lamp=(i,d,h,a=0)=>[x+h,d*cos(TAU*i/64+a),d*sin(TAU*i/64+a)]
  for(let j=0;j<64;j++){
    const w=j%8===0
    const a=lamp(j,r,.14),b=lamp(j+.66,r,.14)
    braces.push([a,b,w?.65:track,w?1.87:1.03])
    if(w)braces.push([a,lamp(j,r+.36,.14),.83,1.22])
    if(id==='habRing'){
      const plate=(t,d,z=1.098)=>lamp(j+t,d,z)
      const h=w?1.24:1.098
      const corners=[plate(.06,8.91,h),plate(.06,9.99,h),plate(.87,9.99,h),plate(.87,8.91,h)]
      for(let i=0;i<4;i++)braces.push([corners[i],corners[(i+1)%4],w?.49:-.54,.83])
      for(let i=0;i<3;i++){
        const d=9.18+i*.21
        braces.push([plate(.19,d,h),plate(i===2?.56:.74,d,h),i===0?.53:-.41,i===0?1.35:.72])
      }
      braces.push([plate(.11,10.13,1.04),plate(.11,10.54,.65),-.21,.95])
    }
  }
  const {root,gain}=draft(ctx,parent,'navigator',{[id]:[tone,1.04]},
    {detail:42,axis:[1,0,0,.041],ghost:.073,dust:3,extra:braces})
  const u={...extra,...uniforms({axle:x,radius:r})}
  ctx.points(64*116,point+`
    uniform float axle,radius,release,signal;
    void main(){
      float i=float(gl_VertexID/116);
      float t=fract(aSeed.y+jetSpeed*.63);
      float f=level(i),crest=wave(.43*i/64.);
      float flare=bell((fract(i/64.-travel*.21)-.5)*22.);
      float height=(.08+.56*f+.34*crest+.68*release)*aSeed.z;
      float a=TAU*(i+.07+.54*aSeed.x)/64.+t*t*.074*release;
      float r=radius+.051+height*t*(1.+1.14*release);
      float lateral=.14+.046*(aSeed.w-.5)+t*t*.4*release;
      vec3 p=vec3(axle+lateral,r*cos(a),r*sin(a));
      vec3 col=mix(vec3(.081,.54,1.24),vec3(1.62,.593,.119),step(.8,aSeed.w));
      float glow=signal*(.13+.29*f+.18*crest+.48*flare+.27*release);
      emit(p,col*glow*sq(1.-t),signal*(1.27+.78*f+flare));
    }`,{parent:root,extra:u,order:7,seed:499})
  return (turn,g)=>{
    root.rotation.x=turn*rate
    gain.value=(id==='habRing'?.72:.82)*g
  }
}

export function orbitalStation(ctx){
  const root=group(ctx.scene),u=uniforms({release:0,signal:1})
  const axis=[1,0,0,.043]
  const body=draft(ctx,root,'navigator',{spine:[-.14,1.26],bowHub:[-.09,1.24],arrays:[-.51,.92],
    sternDrive:[-.16,1.19]},{axis,dust:4,extra:docking()})
  const track=antenna(ctx,root)
  const banks=draft(ctx,root,'navigator',{},{axis,extra:panels(),gain:.83,ghost:0,dust:2})
  const wheels=[
    wheel(ctx,root,'habRing',2.5,10.64,1,-.24,.39,u),
    wheel(ctx,root,'secRing',-1.9,9.97,-1,-.38,-.11,u),
    wheel(ctx,root,'forwardModuleRing',-7,6.04,1.35,-.17,.45,u),
    wheel(ctx,root,'aftModuleRing',-10.4,6.04,-1.35,.36,-.37,u)
  ]
  ctx.points(32900,point+`
    uniform float release,signal;
    void main(){
      float a=aSeed.x*TAU,band=level(aSeed.x*63.);
      float t=fract(aSeed.y+jetSpeed*.62);
      float r=(1.46+.32*sin(t*21.)+t*.55)*sqrt(aSeed.z);
      float d=t*(2.4+3.6*band+3.65*kick+21.*release);
      vec3 p=vec3(-21.7-d,r*cos(a),r*sin(a));
      vec3 plasma=mix(vec3(.5,1.02,1.64),vec3(.046,.14,.97),ramp(0.,.45,t));
      emit(p,plasma*signal*(.13+.22*band+.36*release)*sq(1.-t),signal*(1.24+1.17*aSeed.w));
    }`,{parent:root,extra:u,seed:491,order:8})
  // 从两只主环的真实外缘沿切线抛出电离微粒，保留方向和初速度。
  ctx.points(42500,point+`
    uniform float release,signal;
    void main(){
      float dir=gl_VertexID%2==0?-1.:1.;
      float t=fract(aSeed.y+.46*travel);
      float a=aSeed.x*TAU;
      float band=level(aSeed.x*64.);
      vec2 unit=vec2(cos(a),sin(a));
      vec2 origin=unit*(dir>0.?10.63:9.99);
      vec2 drift=vec2(-unit.y,unit.x)*dir*t*(8.+6.*band+4.*release);
      vec3 p=vec3(.3+2.2*dir+t*t*dir*4.*aSeed.z,origin+drift+unit*t*(.37+1.61*band));
      vec3 color=mix(ice,ivory,step(.8,aSeed.w));
      emit(p,color*signal*(.08*rise+.61*release)*sq(1.-t)*(.31+.69*band),signal*(1.1+1.45*aSeed.w));
    }`,{parent:root,extra:u,seed:64,order:8})
  let turn=.16
  return {root,run(s,focus,power,appear=1){
    turn+=s.dt*(.097+.125*s.charge+.19*s.kick+.097*focus+.52*power)
    u.release.value=power
    u.signal.value=appear
    track(s,focus,power,appear)
    for(const rotate of wheels)rotate(turn,appear)
    banks.root.rotation.x=.61+.14*sin(s.path*.23)
    banks.gain.value=appear*.86
    body.gain.value=appear*.89
  }}
}

export function station(ctx){
  const planet=earth(ctx),ship=orbitalStation(ctx)
  ctx.u.sunpos.value.set(.52,.277)
  ctx.u.sunlight.value.set(.83,.51,.36).normalize()
  return ({s,focus,power,portrait:h})=>{
    const orbit=s.path*.193
    ship.run(s,focus,power)
    place(ship.root,-.55+.25*sin(orbit),-.18,-.13,.395+.009*focus-.014*power)
    ship.root.rotation.set(.15*cos(orbit*.72),-.674+.298*cos(orbit)-.23*focus,.231+.086*cos(.81*orbit)+h*.69,'ZXY')
    place(planet.root,-6,-23.6,-20,18.7)
    planet.root.rotation.set(-.54,-1.64+.045*s.path,-.49)
    ctx.u.flare.value=1.36+.37*power
    ctx.u.warp.value=.52
    return {d:14.98+.56*sin(orbit*.79)-.87*focus+.87*power,pitch:.056,yaw:.068*sin(orbit*.57),fit:1.17-.18*h}
  }
}
