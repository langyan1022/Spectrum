import {T,point,ease,windowed} from './space.js'
import {lanes,bundles} from './grips.js'

// 64 个频段绕四个抱索器排布。副车各取连续八段，每束索一对。
// 亮段从走行箱向上攀升，脉冲经过亮段的顶端后沿实体缆绳继续传播。
function filament(ctx,parent,u){
  // 后排走行箱下方的等离子流也依附于车身，亮度和长度来自该车的八段频率。
  ctx.points(8*4*820,point+`
    uniform vec2 guides[${bundles.length}],cars[${lanes.length}];
    uniform float assist;
    void main(){
      int index=4+gl_VertexID%32,car=index/4;
      vec2 axis=guides[index];
      vec2 dir=sign(axis-guides[4*car]+vec2(-1.9,-1.44));
      float t=fract(aSeed.y+jetSpeed*.94),e=cars[car].y;
      float radius=(.136+.24*t*t)*sqrt(aSeed.z);
      vec2 nozzle=axis+dir*vec2(.566,.521)+radius*vec2(cos(aSeed.w*TAU),sin(aSeed.w*TAU));
      float y=cars[car].x-.54-t*(.83+1.42*e+2.57*assist);
      vec3 c=mix(vec3(.14,.49,1.35),ivory,aSeed.x*.74);
      vec3 pos=vec3(nozzle.x,y,nozzle.y);
      float span=clamp(22./max(1.,project(pos).w),.23,1.);
      emit(pos,c*sq(1.-t)*(.63+.79*e)*ramp(0.,.17,assist)*ramp(32.,22.,abs(y))*span,1.47);
    }`,{parent,order:7,extra:u,seed:267})
  ctx.points(128*56,point+`
    uniform vec2 guides[${bundles.length}],cars[${lanes.length}];
    uniform float assist,brake;
    void main(){
      int id=gl_VertexID/56,bin=id%64;
      int car=id<64?0:1+bin/8;
      int post=id<64?bin/16:bin%8/2;
      int index=car*4+post;
      float h=float(gl_VertexID%56)/55.,energy=level(float(bin));
      float drive=cars[car].y;
      float theta=id<64?float(bin%16)*TAU/16.:float(bin%2)*PI;
      vec2 base=guides[index]+(.147+.056*h)*vec2(cos(theta),sin(theta));
      float length=(.15+2.38*energy+.71*drive+.49*assist)*(1.-.91*brake);
      float y=cars[car].x+.83+h*length;
      float cap=ramp(.93,.99,h);
      float pulse=bell(11.*(fract((y-cars[car].x)*.26-travel*.94)-.5));
      vec3 tint=mix(vec3(.055,.43,1.45),vec3(.54,1.68,1.97),h);
      if(car>0&&car%2==1)tint=mix(copper,ivory,h);
      tint=mix(tint,vec3(2.,1.12,.27),cap);
      float strength=(.11+.36*energy+.31*drive+.25*pulse+.89*cap);
      strength*=ramp(28.,16.,abs(cars[car].x))*(1.-.84*brake);
      vec3 pos=vec3(base.x,y,base.y);
      strength*=clamp(21./max(1.,project(pos).w),.23,1.);
      emit(pos,tint*strength*(car==0?.71:1.47),1.56+1.44*cap+.72*drive);
    }`,{parent,order:7,extra:u,seed:369})
}

// 同向超越与反向交会错开。高度由曲目进度求值，音频只在局部影响加速度，
// 因此拖动进度、换歌或连续重拍都不会让相邻轿厢越过站台。
const crossing=[
  [.264,.144,1],[.403,.136,-1],[.353,.16,1],[.517,.125,-1],
  [.479,.194,1],[.578,.094,1],[.325,.133,-1],[.391,.169,1]
]
export function convoy(ctx,parent,car,u){
  const cars=lanes.map(()=>new T.Vector2())
  u.cars={value:cars}
  const fleet=lanes.slice(1).map(([x,z])=>{
    const other=car.clone()
    other.position.set(x,0,z)
    parent.add(other)
    return other
  })
  filament(ctx,parent,u)
  return (s,height,phase)=>{
    const f=phase?.f??0
    const follow=-Math.expm1(-s.dt*5)
    cars[0].y=s.charge
    for(let j=0;j<fleet.length;j++){
      const other=fleet[j],state=cars[j+1]
      const [when,duration,dir]=crossing[j]
      let energy=0
      for(let k=0;k<8;k++)energy+=ctx.u.levels.value[8*j+k]
      state.y+=(energy/8-state.y)*follow
      if(!phase){
        state.x=dir*((height*(.61+.17*(j%5))+j*21+17)%74-37)
      }else{
        const enter=ease(.096+.003*(j%3),.192+.005*(j%3),f)
        const pass=ease(when-duration,when+duration,f)
        const motion=windowed(.13,.185,.56,.72,f)
        const wait=(j%3)*.47
        const above=dir<0?1:0
        state.x=above*36*(1-enter)+enter*((pass-.5)*dir*58-wait)
          +dir*3.2*(state.y-.32)*motion-67*ease(.572,.733,f)
      }
      other.position.y=state.x
      other.visible=Math.abs(state.x)<32
    }
  }
}
