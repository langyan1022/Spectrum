import {T,random,TAU} from './stage.js'
import {weather} from './tempest.js'

// 每条闪电将主干分段，再从折点长出两级分支。路径坐标和传播距离在同一个缓冲区内。
function network(seed){
  const rand=random(seed),start=[],end=[],stroke=[]
  function fork(from,to,steps,radius,order,mode,seed,advance,span){
    let path=[from,to]
    const axis=to.clone().sub(from)
    const side=new T.Vector3(-axis.y,axis.x,0).normalize()
    const along=axis.clone().normalize()
    for(let level=0;level<steps;level++){
      const next=[path[0]]
      for(let i=1;i<path.length;i++){
        const p=path[i-1],q=path[i],size=p.distanceTo(q)
        const k=level===0&&order===0?.36:mode===2?.47:.64
        const m=p.clone().lerp(q,.42+.16*rand())
        m.addScaledVector(side,(rand()-.5)*k*size)
        m.addScaledVector(along,(rand()-.5)*.19*size)
        m.z+=(rand()-.5)*size*.39
        next.push(m,q)
      }
      path=next
    }
    const length=axis.length()
    for(let i=1;i<path.length;i++){
      const p=path[i-1],q=path[i],t=i/(path.length-1)
      const width=radius*(order?1.-.73*t:1.-.16*t)*(.83+.33*rand())
      start.push(p.x,p.y,p.z,advance+span*t)
      end.push(q.x,q.y,q.z,width)
      stroke.push(mode,seed,order,rand())
      const odds=order===0?.109:.13
      if(order>=2||length<.037||t>.94||rand()>odds)continue
      const d=length*(.049+.31*rand())*(1.-.51*t)
      const dest=q.clone().addScaledVector(side,(rand()<.5?-1:1)*(.33+.67*rand())*d)
      dest.addScaledVector(along,(1.41*rand()-.26)*d)
      dest.z+=d*(rand()-.5)*.53
      fork(q,dest,order?3:4,radius*(.21+.28*rand()),order+1,mode,seed,advance+span*t,span*d/length)
    }
  }
  const point=(x,y,z=0)=>new T.Vector3(x,y,z)
  // 中央主雷、云内游丝和三层不同距离的雷幕。
  for(let i=0;i<4;i++){
    fork(point((rand()-.5)*.073,.158),point((rand()-.5)*.033,-.243),8,i?1.12:3.1,0,0,i*.257,0,.132)
  }
  for(let i=0;i<19;i++){
    const dx=(i%2?1:-1)*(.34+.73*rand()),dy=.43*rand()+.025
    fork(point(0,.16),point(dx,dy,rand()*.07),7,.89,0,1,rand(),0,.26)
  }
  for(let i=0;i<26;i++){
    const x=(i%2?1:-1)*(.106+.87*(Math.floor(i/2)+rand()*.72)/13)
    const top=point(x*.81+(rand()-.5)*.128,.207+.31*rand(),.064*rand())
    const foot=point(x,-.274+Math.abs(x)*(.124+.106*rand())+.053*rand())
    fork(top,foot,7,.87+1.56*rand(),0,2,rand(),.132*rand(),.129)
  }
  for(let i=0;i<77;i++){
    const x=(i%2?1:-1)*(.127+.91*rand())
    const p=point(x,.094+.227*rand(),-.097)
    const q=point(x+(rand()-.5)*.24,-.221+.12*Math.abs(x)+.124*rand(),-.08)
    fork(p,q,5,.57+rand()*.58,0,3,rand(),.33*rand(),.11)
  }
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    fork(point(0,-.242),point(.65*Math.cos(a),-.243+.17*Math.sin(a),.096*rand()),6,1.28,0,4,rand(),.13,.42)
  }
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  for(const [name,arr] of Object.entries({source:start,target:end,traits:stroke})){
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(arr),4))
  }
  g.instanceCount=start.length/4
  return g
}

const vert=weather+`
  in vec3 position;
  in vec4 source,target,traits;
    uniform float dart,leader,leaderTime;
  out vec2 coord;
  flat out float width,segment,amplitude;
  flat out vec3 hue;
  vec3 warp(vec3 p,float mode,float id){
    float progress=sat((p.y+.243)/.403);
    float phase=epoch*16.8+id*32.74;
    if(mode<.5){
      p.y+=(iris()-.16)*progress;
      p.x+=sin(progress*PI)*(.036*sin(5.*p.y+phase)+.005*cos(35.*p.y+pathTime*1.5));
    }else if(mode<1.5){
      p.y+=iris()-.16+.061*sin(spiral*1.62+p.x*3.+id*30.)*sin(p.x*3.1);
      p.x*=1.-.174*pressure+.052*sin(id+spiral);
    }else if(mode<3.5){
      p.x+=.037*sin(phase*.84)+sin(progress*PI)*.031*sin(phase+progress*3.);
      p.x+=sign(p.x)*.047*relief;
      p.y-=(1.-progress)*.01*pressure;
    }
    return p;
  }
  void main(){
    float mode=traits.x,id=traits.y,order=traits.z;
    float tick=stroke-source.w;
    float envelope=ramp(-.021,.022,tick)*exp(-max(0.,tick)*(.82+.91*id));
    float wavefront=bell((tick-.075)/.086);
    float attackPower=envelope*(.8+.94*wavefront+.38*bell((tick-.72-id*.24)/.22));
    float signal=level(id*63.);
    float sidelight=bell((fract(id-dart+.5)-.5)/.048);
    float flicker=.85+.15*sin(id*66.+clockwise*6.3);
    float power;
    if(mode<.5){
      power=attackPower*(id<.1?.87:.51)*(.81+.39*signal);
      float chosen=bell((fract(id-dart+.5)-.5)/.138);
      float spark=bell((leaderTime-source.w)/.071);
      power+=chosen*(.34+.24*pressure+leader*.29+spark*.56);
      power+=id<.1?.17+.118*pressure+.09*signal:.027+.08*pressure*leader;
    }else if(mode<1.5){
      power=.024+.042*signal+.076*pressure+.41*attackPower+sidelight*(.37+leader);
    }else if(mode<2.5){
      power=attackPower*(.51+.53*id+.24*signal)+sidelight*leader*pressure*.44;
    }else if(mode<3.5){
      power=.36*attackPower*(.41+signal)+.29*sidelight*leader*pressure;
    }else{
      power=attackPower*.51*burst;
    }
    vec4 a=viewStorm(warp(source.xyz,mode,id)),b=viewStorm(warp(target.xyz,mode,id));
    vec2 span=(b.xy-a.xy)*viewport*.5;
    segment=max(.0001,length(span));
    vec2 d=span/segment;
    width=max(.28,target.w*pixels*(.43+.67*min(1.,power)));
    float extent=1.24+width*2.96;
    coord=vec2((position.x+.5)*(segment+extent*2.)-extent,position.y*extent*2.);
    vec2 dist=d*coord.x+vec2(-d.y,d.x)*coord.y;
    gl_Position=vec4(a.xy+dist*2./viewport,0.,1.);
    if(power<.017)gl_Position=vec4(2.,0.,0.,1.);
    amplitude=power*flicker*pow(.58,order)*(.75+.38*traits.w)*ramp(.0,.69,segment);
    hue=mix(vec3(.21,.43,1.34),vec3(.66,.22,1.34),id);
    if(mode<.5)hue=vec3(.15,.56,1.45);
    if(mode>3.5)hue=mix(hue,vec3(1.21,.45,.09),.56);
  }`
const frag=`
  in vec2 coord;
  flat in float width,segment,amplitude;
  flat in vec3 hue;
  out vec4 rgba;
  void main(){
    float end=coord.x-clamp(coord.x,0.,segment);
    float d=length(vec2(end,coord.y));
    float core=ramp(width*.46+.61,width*.46-.45,d);
    float side=exp(-d/(width*.84+.26));
    float energy=amplitude*(1.-.81*sat(abs(end)/(width+.01)));
    rgba=vec4((vec3(.93,1.07,1.31)*core+hue*side*1.31)*energy,1.);
  }`

export function lightning({add,material},power){
  const dart={value:0},leader={value:.72},leaderTime={value:0}
  const paths=[607,978,1649].map(network)
  const bolts=add(paths[0],material(vert,frag,{}, {...power,dart,leader,leaderTime}))
  let excited=0,last=0
  function discharge(epoch){
    bolts.geometry=paths[epoch%paths.length]
  }
  discharge.update=(s,accent,clock,volume,prelude)=>{
    if((accent&&clock-last>.26)||clock-last>1.66){
      last=clock
      dart.value=(dart.value+.382)%1
      excited=accent?.83:.45
    }
    leaderTime.value=clock-last
    leader.value=.08+excited*Math.exp(-(clock-last)*5.3)+.22*volume+.36*prelude
  }
  return discharge
}
