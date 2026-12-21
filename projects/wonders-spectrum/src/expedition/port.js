import {TAU,point,uniforms} from './space.js'
import {draft} from './draft.js'
import {structure} from './structure.js'

// 甲板分三段接入主塔。上行光带从栈桥越过外环，经主梁进入塔顶。
function breakwater(){
  const kit=structure(),{hoop,drum,box,wire}=kit
  hoop(0,1.53,0,10.98,.46,.72,-.26,72)
  hoop(0,2.04,0,9.35,.21,.27,.49,84)
  for(let i=0;i<36;i++){
    const a=i*TAU/36,p=(r,y,d=0)=>[r*Math.cos(a)-d*Math.sin(a),y,r*Math.sin(a)+d*Math.cos(a)]
    if(i%3)box(...p(9.85,2.23),1.71,.48,.87,i%4===0?.46:-.49,a)
    wire(p(10.08,2.29,-.19),p(10.96,.67,-.19),-.47)
    if(i%3===1){
      box(...p(10.3,.47),1.38,.92,1.34,-.28,a)
      wire(p(9.72,2.47),p(9.72,3.17),.69,1.52)
    }
  }
  for(let i=0;i<3;i++){
    const a=TAU*(i/3+.25)
    const p=(r,y,d=0)=>[r*Math.cos(a)-d*Math.sin(a),y,r*Math.sin(a)+d*Math.cos(a)]
    for(const d of [-1,1]){
      for(let j=0;j<10;j++){
        const y=3.27+j*1.038
        wire(p(6.01,y,d*.83),p(6.81,y+1.038,d*.83),-.3,.83)
        wire(p(6.01,y,d*.83),p(6.88,y,d*.83),-.38,.86)
        wire(p(6.89,y,d*.56),p(6.89,y+.91,d*.56),j%3?.53:-.41,1.22)
      }
      wire(p(6.68,12.39,d*.56),p(10.51,1.83,d*.79),-.25,1.49)
      wire(p(6.61,9.18,d*.41),p(10.81,1.86,d*.68),-.27,1.36)
      wire(p(6.51,7.21,d*.48),p(10.36,1.84,d*.83),-.18,1.12)
      wire(p(6.21,13.48,d*.81),p(6.21,15.82,d*.81),-.24,1.24)
      // 下层检修廊与外侧储罐
      for(let j=0;j<4;j++){
        drum(...p(7.91,2.27,d*(2.63+.57*j)),.241,1.1,-.29,8)
        box(...p(7.91,3.43,d*(2.63+.57*j)),.39,.09,.44,.57,a)
      }
    }
    for(let j=0;j<10;j++){
      const r=10.45+j*1.28
      box(...p(r,1.29),1.24,.44,2.03,-.28,a)
      for(const d of [-1,1]){
        wire(p(r-.64,1.66,d),p(r+.59,1.66,d),j%3===1?.59:-.24,1.27)
        wire(p(r-.64,1.03,d),p(r+.59,.39,d),-.37,.91)
        if(j%2)box(...p(r,.72,d*.85),.35,1.11,.31,-.23,a)
      }
    }
    drum(...p(23.82,0),2.64,1.43,-.22,16,2.95)
    for(const r of [1.42,2.74])hoop(...p(23.82,1.46),r,.06,.091,.56,24)
    for(const k of [-.53,.53])wire(p(23.82+k,1.49,-.83),p(23.82+k,1.49,.83),-.11,2.2)
    wire(p(23.29,1.49),p(24.35,1.49),-.11,2.27)
  }
  return kit
}

export function pier(ctx,pad){
  draft(ctx,pad,{},{},{...breakwater(),gain:.88,dust:1.42,shade:.5,detail:38,ghost:.049})
  ctx.points(12480,point+`
    void main(){
      float segment=floor(64.*aSeed.x),l=level(segment);
      float angle=TAU*(floor(3.*aSeed.z)/3.+.25);
      float s=sign(aSeed.w-.5);
      float t=fract(aSeed.y+travel*.29);
      vec3 p;
      float wave=bell(11.*(t-.66));
      if(aSeed.y<.6){
        float phi=TAU*(segment+.81*aSeed.z)/64.;
        float r=10.89+.12*aSeed.w;
        p=vec3(cos(phi)*r,2.07,r*sin(phi));
        wave=bell(13.*(fract(phi/TAU-travel*.21)-.5));
      }else{
        float h=fract(aSeed.y*21.);
        float r=22.92-11.87*h;
        p=vec3(r*cos(angle)-s*1.01*sin(angle),1.69,r*sin(angle)+s*1.01*cos(angle));
        wave=bell(9.*(fract(h*.78-travel*.68)-.5));
      }
      vec3 c=mix(electric,ivory,wave);
      emit(p,c*(.067+.136*l+.67*wave),1.21+1.02*wave);
    }`,{parent:pad,seed:12,order:7})
}

// 仅在推力建立时从发射井向外排出水汽。粒子逐渐减速、抬升并分解。
export function ignitionCloud(ctx,deck){
  const u=uniforms({plume:0})
  ctx.points(5600,point+`
    uniform float plume;
    void main(){
      float angle=TAU*aSeed.x;
      float t=fract(aSeed.y+jetSpeed*.42);
      float r=1.81+(1.-sq(1.-t))*(3.12+9.26*aSeed.z)*plume;
      vec3 p=vec3(cos(angle)*r,5.27-1.51*sin(t*PI)+t*t*5.6*aSeed.w,sin(angle)*r);
      float ash=sin(PI*t)*(.025+.037*aSeed.w)*plume;
      vec3 light=mix(vec3(.99,.54,.24),vec3(.35,.63,.81),ramp(1.41,6.41,r));
      vec4 pos=project(p);
      gl_Position=pos;
      gl_PointSize=clamp(pixels*(21.+141.*t)*11./max(1.,pos.w),1.,191.);
      tint=light*ash*ramp(1.,7.,pos.w);
    }`,{parent:deck,extra:u,seed:410,order:6,fragment:`
      in vec3 tint;out vec4 rgba;
      void main(){
        vec2 d=gl_PointCoord-.5;
        if(dot(d,d)>.247)discard;
        float curl=field(d*7.+time*.36);
        float mass=field(gl_FragCoord.xy*.052+curl*2.);
        rgba=vec4(tint*(.41+mass)*exp(-dot(d,d)*16.),1.);
      }`})
  return u.plume
}
