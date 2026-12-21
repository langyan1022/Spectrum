import {TAU,point,ease,uniforms} from './space.js'
import {draft} from './draft.js'
import {structure} from './structure.js'

function climber(){
  const kit=structure()
  const {wire,box,hoop,drum,panels,rim}=kit
  // 开口朝镜头，横梁在缆索背面。翼片绕各自的横轴装在桁架的两个铰座上。
  for(const s of [-1,1]){
    const x=s*5.17
    box(x,0,.48,1.57,1.17,10.63,-.24)
    box(x,.61,.61,.87,.18,10.39,-.49)
    for(let j=0;j<12;j++){
      const z=-4.02+j*.825
      box(x,.03,z,1.68,1.29,.061,j%4===0?.66:-.53)
      wire([x-.69,.61,z],[x+.69,.61,z+.71],-.47)
      wire([x-.57,-.61,z],[x+.57,-.61,z+.71],-.47)
    }
    box(x,0,-5.05,2.42,1.97,1.96,.57)
    drum(x,.94,-5.05,.82,.63,-.32)
    drum(x,1.57,-5.05,.43,1.18,.5)
    for(const z of [-5.81,-4.91]){
      for(const y of [-.48,.48]){
        wire([0,y,z],[s*21.,y,z],-.22,1.6)
        for(let i=0;i<21;i++){
          wire([s*i,y,z],[s*(i+1),-y,z],-.46,.89)
          wire([s*i,y,z],[s*i,-y,z],-.26,.9)
        }
      }
    }
    for(let i=0;i<6;i++)box(s*(6.79+i*.63),.07,-5.34,.52,1.52,1.28,i===1?.68:-.4)
    for(const hub of [12.66,19.41]){
      box(s*hub,0,-5.37,1.26,1.57,1.53,.47)
      for(const half of [-1,1]){
        const p=(u,v)=>[s*(hub+u),half*v*.803,-5.37+half*v*.596]
        for(let k=-2;k<=1;k++)for(let row=0;row<12;row++){
          const u=k*1.06,v=1.14+row*.687
          const plate=[p(u,v),p(u+.976,v),p(u+.976,v+.657),p(u,v+.657)]
          panels.push(plate)
          rim(plate,row%4===0?-.32:-.82,row%4===0?1.06:.76)
          wire(p(u+.489,v),p(u+.489,v+.657),-.64,.59)
        }
        for(const a of [-2.21,0,2.17])wire(p(a,0),p(a,9.43),-.22,1.38)
        for(const a of [-1,1])wire(p(0,.11),p(a*2.09,1.14),.59,1.17)
      }
    }
    for(const i of [-1,1]){
      const z=i*1.73
      for(const y of [-.63,.63]){
        wire([x,y,z],[s*3.46,y,z*1.27],.54,1.47)
        wire([x,y,z+1],[s*3.46,y,z*1.27],-.23,1.15)
      }
    }
  }
  box(0,.05,-5.08,10.64,1.06,1.67,-.29)
  box(0,0,-6.29,4.9,1.77,1.59,-.38)
  for(const h of [-1.69,1.69]){
    hoop(0,h,0,4.38,.29,.545,.48,40)
    for(let j=0;j<8;j++){
      const a=j*TAU/8,x=Math.cos(a),z=Math.sin(a)
      wire([x*4.3,h,z*4.3],[x*4.59,0,z*4.59],-.31,1.36)
      box(x*4.09,h+.18,z*4.09,.59,.46,.86,-.21,a)
    }
  }
  return kit
}

// 倒锥形承力架、两级斜撑配重舱与下部缆索收束轴。镜头压缩了配重与方舟间的距离。
function ballast(){
  const kit=structure(),{wire,drum,box,ring,rim,shell,hoop}=kit
  const oct=(w,b,y)=>[[-w+b,w],[w-b,w],[w,w-b],[w,-w+b],[w-b,-w],[-w+b,-w],[-w,-w+b],[-w,w-b]]
    .map(([x,z])=>[x,y,z])
  drum(0,0,0,1.04,14.36,-.32,12,1.26)
  for(const [h,r,b] of [[0,1.62,.37],[.81,1.44,.22],[5.1,1.36,.38],[5.71,1.42,.14],
    [9.4,1.47,.29],[12.74,1.59,.47],[13.46,1.97,.67],[14.28,2.37,.71]]){
    drum(0,h,0,r,b,-.27,12)
    rim(ring(0,h+b*.46,0,r+.04,12),.6,1.38)
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const p=(r,h,w=0)=>[Math.cos(a)*r-Math.sin(a)*w,h,Math.sin(a)*r+Math.cos(a)*w]
    box(...p(1.36,6.61),.37,11.89,.53,-.49,a)
    for(const w of [-.22,.22])wire(p(1.63,.3,w),p(1.63,13.48,w),-.21,1.4)
    for(let j=0;j<7;j++)wire(p(1.62,1.1+j*1.51,-.22),p(1.62,2.61+j*1.51,.22),-.47,.81)
    if(i%2)wire(p(1.49,4.85),p(8.6,26.22),.48,1.05)
  }
  drum(0,14.85,0,1.87,11.33,-.41,12,3.12)
  for(let j=0;j<4;j++){
    const a=j*TAU/4,c=Math.cos(a),s=Math.sin(a)
    const p=(r,h,d=0)=>[c*r-s*d,h,s*r+c*d]
    // 每根主梁向上分叉，支撑上平台的两个外角。
    const pillar=(r,h,w,d)=>[p(r-w,h,d),p(r+w,h,d),p(r+w,h,-d),p(r-w,h,-d)]
    shell(pillar(1.86,14.03,.52,.59),pillar(4.68,25.82,.84,1.24),-.17,1.5)
    for(const q of [-1,1]){
      wire(p(2.41,14.21,.47*q),p(5.58,25.67,1.02*q),.45,1.36)
      wire(p(3.72,21.02,.94*q),p(5.67,25.68,4.74*q),-.22,2.1)
      wire(p(4.29,22.14,.96*q),p(5.84,25.68,4.74*q),-.37,1.37)
    }
    for(let i=0;i<2;i++){
      const y=15.26+i*4.52,r=2.58+i*1.24
      // 带铰座的外倾舱，舱端为切角盖板和散热片。
      const at=(u,b,d)=>p(r+.819*u-.574*b,y+.574*u+.819*b,d)
      const cap=(l,w,h)=>[[-w+.32,h],[w-.32,h],[w,h-.28],[w,-h+.28],
        [w-.32,-h],[-w+.32,-h],[-w,-h+.28],[-w,h-.28]].map(([d,b])=>at(l,b,d))
      shell(cap(.27,.91,.61),cap(3.74,1.23,.87),-.25,1.25)
      shell(cap(3.76,1.21,.89),cap(4.12,1.09,.71),.48,1.11)
      for(let k=0;k<6;k++)rim(cap(.83+.49*k,.99+.046*k,.67+.041*k),-.42,.93)
      for(const q of [-1,1]){
        wire(at(.24,-.31,.88*q),at(3.71,-.38,1.24*q),-.17,1.41)
        wire(at(3.64,.47,1.22*q),p(r+2,y+5.09,1.14*q),.55,1.46)
        wire(at(3.76,-.66,1.17*q),p(r-.42,y-1.12,.77*q),-.33,1.29)
      }
      for(let k=-3;k<=3;k++)wire(at(4.133,-.48,k*.25),at(4.133,.48,k*.25),-.34,.81)
    }
    box(...p(6.98,26.59),.39,.56,9.9,-.24,a)
    for(const side of [-1,1]){
      const d=5.68*side
      box(...p(6.94,26.67,d),1.04,.57,1.05,.43,a)
      wire(p(6.94,26.85,d),p(6.94,28.32,d),-.14,1.67)
    }
  }
  shell(oct(5.87,1.25,25.53),oct(7.17,1.54,26.16),-.26,1.51)
  shell(oct(7.,1.56,26.22),oct(6.62,1.37,26.85),-.19,1.2)
  rim(oct(6.07,1.26,26.89),.53,1.46)
  hoop(0,26.86,0,3.42,.18,.31,-.42,32)
  for(const x of [-1.69,1.69]){
    box(x,26.95,0,2.66,.38,3.82,-.29)
    drum(x,27.08,0,1.27,.62,-.22,16,.96)
    rim(ring(x,27.73,0,.61,16),.48,1.07)
  }
  return kit
}

// 上行信号沿天缆抵达收束轴，依次激活四面检修灯和顶部航标。
function beacon(ctx,root){
  ctx.points(12480,point+`
    void main(){
      float band=floor(64.*aSeed.x),l=level(band);
      float angle=TAU*floor(band/8.)/8.;
      float side=sign(aSeed.z-.5),index=mod(band,8.);
      float y=1.14+index*1.52+aSeed.y*(.11+1.21*l);
      vec2 q=vec2(1.578,.144*side);
      float signal=bell(10.*(fract(.063*y-travel*.51)-.5));
      vec3 c=mix(electric,ice,signal);
      if(aSeed.w>.69){
        angle=TAU*floor(band/16.)/4.;
        q=vec2(6.94,5.68*side);
        y=28.32;
        signal=pow(sat(cos(4.*time+angle)),21.);
        c=mix(copper,ivory,signal);
      }
      vec2 pos=rot(angle)*q;
      float fade=aSeed.w>.69?.014:.23;
      float r=aSeed.w>.69?mix(2.,12.,signal)*aSeed.y:1.57;
      emit(vec3(pos.x,y,pos.y),c*(.24+.86*l+1.22*signal)*fade,r);
    }`,{parent:root,order:7,seed:8723})
}
export function waystations(ctx,parent){
  const mid=draft(ctx,parent,{},{},{...climber(),detail:43,gain:1.13,shade:.49,dust:2.8,ghost:.045})
  const tip=draft(ctx,parent,{},{},{...ballast(),detail:62,gain:1.02,shade:.57,dust:2.2,ghost:.044})
  beacon(ctx,tip.root)
  const u=uniforms({passing:0})
  ctx.points(17400,point+`
    uniform float passing;
    void main(){
      float sector=floor(aSeed.x*64.),l=level(sector);
      float a=(sector+.86*aSeed.z)*TAU/64.;
      float r=3.91+.41*l*aSeed.w;
      vec3 p=vec3(r*cos(a),(aSeed.y<.5?-1.7:1.69)+.22*fract(aSeed.y*2.),r*sin(a));
      float sig=bell((fract(a/TAU-.54*travel)-.5)*17.);
      emit(p,mix(electric,ivory,sig)*(.07+.31*l+.54*passing+.4*sig),1.17+.65*sig+.31*passing);
    }`,{parent:mid.root,extra:u,seed:125,order:6})
  return ({f,gap})=>{
    const y=73*(1-ease(.337,.458,f))-84*ease(.458,.593,f)
    mid.root.position.y=y
    mid.root.visible=Math.abs(y)<72
    u.passing.value=ease(6,0,Math.abs(y))
    tip.root.position.y=gap+51.8
    tip.root.visible=f>.48
  }
}
