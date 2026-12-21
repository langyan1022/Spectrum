import {TAU,group,v,point,uniforms,place} from './space.js'
import {draft} from './draft.js'

// 海底中继站。64 个接头、散热片和光缆共享角坐标，分三层连接到中心轴。
export function exchange(ctx){
  const root=group(ctx.scene)
  const extra=[],panels=[]
  const u=uniforms({ocean:1,uplink:v()})
  function polar(i,r,y){return [Math.cos(i*TAU/64)*r,y,Math.sin(i*TAU/64)*r]}
  function band(r,y,b,h,tone,width,wall=false){
    for(let i=0;i<64;i++){
      const p=polar(i,r,y),q=polar(i+1,r,y),m=polar(i+1,b,h),n=polar(i,b,h)
      extra.push([p,q,tone,width],[n,m,tone,.81*width])
      if(wall)panels.push([p,q,m,n])
      if(i%2===0)extra.push([p,n,tone,width])
    }
  }
  band(3.72,-.15,3.72,.18,-.53,.95,true)
  band(3.72,.18,2.5,.34,-.71,.87,true)
  band(2.54,.34,2.33,.61,.28,.87)
  band(2.3,.66,1.41,.93,-.31,1.22,true)
  band(1.42,1.,1.42,1.31,-.61,1.29)
  band(.78,1.18,.78,3.31,-.81,.81,true)
  band(1.41,3.35,1.38,3.57,-.49,1.27,true)
  band(1.32,3.62,.74,3.77,.53,1.06,true)
  band(.66,3.78,.57,4.07,-.28,1.41)
  for(let i=0;i<64;i++){
    const port=polar(i,3.1,.31)
    for(const side of [-.21,.21]){
      const base=polar(i+side,3.43,.44),head=polar(i+side,3.02,.45)
      extra.push([port,base,.66,1.44],[base,head,-.17,.83],[head,polar(i+side,2.41,.49),-.56,.84])
    }
    if(i%2)continue
    const r=i%8?1.3:1.64
    for(const side of [-.35,.35]){
      const bottom=polar(i+side,r,.91),top=polar(i+side,r,3.33)
      const cap=polar(i+side,.91,3.33),foot=polar(i+side,.91,.91)
      panels.push([bottom,top,cap,foot])
      extra.push([bottom,top,-.27,1.08],[cap,top,-.3,1.12],[foot,bottom,.42,.95],[foot,cap,-.85,.84])
      for(let j=0;j<8;j++){
        const y=1.18+j*.264
        extra.push([polar(i+side,r,y),polar(i+side,.97,y),-.71,.84])
      }
    }
  }
  const rack=draft(ctx,root,{},{},{extra,panels,axis:[0,1,0,.31],detail:35,shade:.64,dust:3,ghost:.045})
  ctx.points(122000,point+`
    uniform float ocean;
    void main(){
      float lane=floor(aSeed.x*64.),l=level(lane);
      float t=fract(aSeed.y-.064*jetSpeed);
      float a=lane*TAU/64.+.054*t*sin(6.*t+lane*.42);
      float r=3.28+23.*t;
      float y=.44-.86*ramp(.0,.045,t)+.39*t*sin(15.*t+lane*.34);
      float pulse=pow(.5+.5*cos(22.*t+jetSpeed*6.+lane*.36),22.);
      vec3 p=vec3(r*cos(a),y,r*sin(a))+.037*(aSeed.zwx-.5);
      vec3 c=mix(vec3(.019,.21,.64),vec3(.073,1.03,.86),l*.42+.54*pulse);
      c=mix(c,ivory,pulse*ramp(.19,.01,t));
      float amp=(.19+.6*l+.78*pulse)*ramp(1.,.64,t);
      if(aSeed.w>.74){
        p.xz+=4.1*(aSeed.zw-.5);
        p.y-=.09+.61*field(p.xz*1.55);
        amp*=.24;
      }
      emit(p,c*amp*ocean,1.41+1.34*pulse+.44*l);
    }`,{extra:u,parent:root,seed:73})
  ctx.points(34700,point+`
    uniform float ocean;
    void main(){
      float lane=floor(aSeed.x*64.);
      float l=level(lane);
      float a=lane*TAU/64.;
      float t=aSeed.y;
      float r=mix(1.39,1.48,step(.5,aSeed.w));
      float h=1.05+floor(t*26.)*.083;
      float on=ramp(t-.032,t+.032,.19+.89*l+.17*kick);
      vec3 c=mix(jade,ivory,smoothstep(.31,.91,t));
      vec3 p=vec3(r*cos(a),h,r*sin(a))+.038*(aSeed.zwx-.5);
      emit(p,c*ocean*(.056+.88*on),1.11+1.41*on);
    }`,{extra:u,parent:root,seed:51})
  ctx.points(35400,point+`
    uniform float ocean;
    uniform vec3 uplink;
    void main(){
      float lane=floor(aSeed.x*64.);
      float l=level(lane),t=fract(aSeed.y+jetSpeed*.43);
      float a=lane*TAU/64.+4.2*t+travel;
      vec3 axis=mix(vec3(0.,3.87,0.),uplink,t);
      float r=(.29+.127*sq(aSeed.z)+t*.62*l)*(.74+.35*cos(10.*t-travel));
      axis.xz+=vec2(cos(a),sin(a))*r;
      axis.y+=1.67*sin(PI*t);
      float pulse=pow(.5+.5*cos(11.*t-jetSpeed*4.),6.);
      vec3 c=mix(ice,ivory,pulse);
      emit(axis,c*(.067+.144*pulse)*ocean*(.51+l+rise),1.18+1.49*pulse);
    }`,{extra:u,parent:root,seed:678})
  ctx.points(12800,point+`
    uniform float ocean;
    void main(){
      float y=fract(aSeed.y+.045*travel*(.29+.47*aSeed.z));
      vec3 p=vec3(36.*(aSeed.x-.5)+.46*sin(y*9.+aSeed.w*45.),15.*y-6.,aSeed.z*22.-10.);
      emit(p,mix(ice,jade,aSeed.z)*pow(aSeed.w,4.)*sin(PI*y)*ocean*.43,1.+2.6*aSeed.z);
    }`,{extra:u,seed:707})
  return (planet,ocean)=>{
    place(root,0,-2.93-(1-ocean)*6.28,1.06,1)
    root.visible=ocean>.005
    root.rotation.y=.118*ctx.u.travel.value
    rack.gain.value=.87*ocean
    u.ocean.value=ocean
    const r=planet.root.scale.x
    const end=u.uplink.value.set(.11,-.54,.86).setLength(.97*r).add(planet.root.position)
    root.worldToLocal(end)
  }
}
