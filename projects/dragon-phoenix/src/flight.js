import {vector as V,mix,smooth,limit} from './sculpt.js';
const {sin,cos,min,max,exp,floor}=Math;
export const focal=1.92;
const cycle=18.4;
const wrap=t=>(t%cycle+cycle)%cycle;

// 共用一条绕珠航线。金珠是原点，正 Z 方向指向镜头。
function course(keys){
  const points=keys.map(([t,x,y,z])=>({t,p:V(x,y,z)}));
  const n=points.length;
  for(let i=0;i<n;i++){
    const a=points[(i+n-1)%n],b=points[(i+1)%n];
    points[i].v=b.p.clone().sub(a.p).divideScalar(wrap(b.t-a.t));
  }
  return (time,out)=>{
    time=wrap(time);
    let i=0;
    while(i+1<n&&points[i+1].t<=time)i++;
    const a=points[i],b=points[(i+1)%n],dt=(b.t>a.t?b.t:cycle)-a.t;
    const t=(time-a.t)/dt;
    return out.copy(a.p).lerp(b.p,t*t*(3-2*t)).addScaledVector(a.v,dt*t*(1-t)**2)
      .addScaledVector(b.v,-dt*t*t*(1-t));
  };
}
const path=course([
  [0,.394,-.127,-.25],[.92,.134,-.186,-.475],[1.52,.014,-.115,-.251],
  [2.38,-.042,-.093,.694],[3.13,-.028,-.055,1.169],[3.58,.002,-.021,1.349],
  [3.92,.089,.024,1.493],[4.16,.285,.089,1.512],[4.62,.451,.153,1.084],
  [5.44,.413,.138,.323],[6.21,.173,.156,.237],[7.32,-.29,.127,.304],
  [8.24,-.51,-.016,-.019],[9.1,-.382,-.157,-.372],[10,-.078,-.197,-.483],
  [10.76,.041,-.051,-.314],[11.48,.015,.043,.678],[12.15,-.009,.07,1.137],
  [12.53,-.034,.069,1.346],[12.82,-.094,.036,1.541],[13.05,-.267,-.029,1.55],
  [13.56,-.423,-.115,1.018],[14.26,-.484,-.021,.23],
  [15.27,-.194,.137,.18],[16.18,.179,.166,.253],[17.18,.476,.04,.143],[17.89,.49,-.063,-.05]
]);
// 在金珠两边相向减速，金龙越过上方，凤凰从下方穿过。
const reunion=[
  course([[0,.024,-.101,.143],[.78,-.245,-.276,-.048],[1.21,-.482,-.272,-.137],
    [1.62,-.611,-.112,-.114],[2.11,-.524,.066,.006],[2.65,-.355,.016,.097],
    [3.03,-.291,-.043,.112],[3.38,-.242,-.078,.147],
    [3.93,.114,-.129,.193],[4.32,.314,-.183,-.052],[4.84,.264,-.199,-.366],
    [5.49,.073,-.145,-.421],[6.6,-.04,-.063,.63]]),
  course([[0,-.45,-.052,.401],[1.29,-.181,.145,.17],[1.8,.106,.188,.188],
    [2.24,.361,.143,.067],[2.58,.425,.091,-.053],[2.92,.349,.079,-.121],
    [3.32,.279,.097,-.135],[3.78,.209,.128,-.132],[4.44,-.024,.171,-.038],
    [5.18,-.313,.137,.083],[6.04,-.473,.013,.17],[6.97,-.481,-.129,.027],
    [7.83,-.392,-.196,-.246],[8.71,-.101,-.228,.035],[9.73,.242,-.137,.139]])
];
// 凤凰穿过近景时，金龙顺着外圈回旋，给长身留出连续的转弯半径。
const sweep=course([
  [0,.263,-.17,-.226],[6.21,.164,.154,.24],[7.19,-.244,.144,.29],
  [8.05,-.458,.007,.131],[8.86,-.502,-.116,-.084],[9.68,-.399,-.194,-.323],
  [10.67,-.153,-.215,-.461],[11.54,.189,-.218,-.297],
  [11.98,.407,-.161,-.127],[12.37,.549,-.034,-.058],[12.79,.498,.141,-.002],
  [13.21,.319,.183,.074],[13.97,.061,.009,.142],[14.77,-.235,-.262,-.059],[15.51,-.553,-.162,-.142],
  [16.19,-.479,.062,.039],[17.34,-.306,-.083,.127]
]);
const hz=90,capacity=hz*10;
function pilot(){
  const samples=Array.from({length:capacity},()=>V());
  const at=tick=>samples[(tick%capacity+capacity)%capacity];
  function read(time,out){
    const index=floor(time*hz);
    return out.copy(at(index)).lerp(at(index+1),time*hz-index);
  }
  return {at,read,track:V(),velocity:V(),chase:0,lag:1,effort:0,bank:0};
}
export function createFlight(){
  const pair=[pilot(),pilot()];
  const offset=V(),trail=V(),delta=V(),outside=V();
  let phase=16.18,tick=floor(phase*hz)-capacity,pace=.72,drive=0,impulse=0;
  function step(){
    const time=++tick/hz;
    const a=pair[0].at(tick-1),b=pair[1].at(tick-1);
    const gap=a.distanceTo(b);
    const t=wrap(time+2.13);
    const lead=smooth(t/2.94)*(1-smooth((t-9.18)/2.94));
    for(let i=0;i<2;i++){
      const p=pair[i],other=pair[1-i],prev=p.at(tick-1);
      const chase=i?lead:1-lead,side=i?1:-1;
      const exchange=4*chase*(1-chase);
      const effort=chase*smooth((gap-.29)/.67);
      p.chase=chase;
      p.effort=mix(p.effort,effort,5/hz);
      // 距离拉开时缩短跟随时间，追近后让出转弯空间。
      p.lag=mix(p.lag,1.18-.31*effort-.17*drive-.11*impulse,2.64/hz);
      const u=time-p.lag*chase+.149*(1-chase);
      path(u,p.track);
      other.read(time-p.lag,trail);
      const turn=wrap(u)<9.2?1:-1;
      const arc=wrap(u)-(turn>0?3.47:12.5);
      const near=smooth((arc+2.41)/1.32)*(1-smooth((arc-1.12)/1.36));
      // 领飞者掠过镜头，追逐者沿其身后绕到侧翼，随后再次汇合。
      outside.set(turn*(.424*sin(.97*arc)-.041),-.161-.062*cos(1.36*arc),-.112+.276*sin(1.53*arc+.49));
      const settle=smooth((chase-.69)/.31);
      const ahead=wrap(time-(i?.81:9.99));
      const follow=settle*smooth((ahead-.22)/1.56)*(1-smooth((ahead-6.9)/1.05));
      p.track.lerp(trail,follow*.92);
      p.track.x*=1+side*.154*exchange;
      p.track.y+=side*(.088*exchange+chase*(.112+.044*cos(2.4*u)));
      p.track.z+=side*.103*exchange+chase*(.086+.064*sin(1.87*u));
      p.track.lerp(outside,settle*near);
      if(i===0){
        const local=wrap(time);
        const wide=smooth((local-7.05)/1.57)*(1-smooth((local-15.01)/.64));
        sweep(local+.24*(1-p.lag),offset);
        p.track.lerp(offset,wide*(.87+.08*near));
      }
      const meet=wrap(time-14);
      const converge=smooth((meet-.65)/.92)*(1-smooth((meet-(i?7.69:4.54))/1.13));
      if(converge){
        reunion[i](meet,offset);
        const face=converge*smooth((meet-2.23)/.74)*(1-smooth((meet-3.27)/.66));
        offset.x+=side*.039*face*(.46-drive);
        const balance=delta.copy(other.at(tick-1)).negate().sub(offset);
        offset.addScaledVector(balance,.23*face);
        p.track.lerp(offset,converge);
      }
      delta.subVectors(prev,other.at(tick-1));
      const close=1-smooth((gap-.136)/.32);
      p.track.addScaledVector(delta.normalize(),.089*close);
      p.bank=mix(p.bank,side*(.65*exchange+.44*close)+.27*chase*delta.x,6/hz);
      const response=mix(13.5,7.2,chase*(1-converge));
      p.velocity.addScaledVector(offset.subVectors(p.track,prev),response*response/hz)
        .multiplyScalar(1/(1+2*response/hz));
      p.at(tick).copy(prev).addScaledVector(p.velocity,1/hz);
    }
  }
  while(tick<phase*hz)step();
  function advance(dt,s){
    drive=mix(drive,.64*s.bass+.36*s.mid,1-exp(-dt*3.9));
    impulse=mix(impulse,s.kick+.22*s.air,1-exp(-dt*9.4));
    const pause=smooth((wrap(phase)-16.26)/.75)*(1-smooth((wrap(phase)-17.51)/.58));
    pace=mix(pace,(.72+.49*drive+.55*impulse+.48*s.burst)*(1-.39*pause),1-exp(-dt*6.2));
    phase+=pace*dt;
    while(tick<phase*hz)step();
  }
  function frame(w,h,s,t,zoom,mode,mouse,spin){
    const unit=min(w,h),aspect=w/h,portrait=1-smooth((aspect-.57)/.73),orbit=mode[1];
    const width=min(1.12,max(.55,aspect*.625)),height=min(1.73,1/aspect);
    const size=mix(1,.763,portrait),motion=limit((pace-.7)*1.24);
    const solo=min(w*.86,h*.683)/unit;
    function position(i,time,out){
      pair[i].read(time,out);
      const approach=smooth((out.z-.42)/.87);
      out.x=out.x*mix(width,1,approach)-mouse[0]*.032*out.z;
      out.y=out.y*mix(max(1,height),1,approach)+mouse[1]*.026*out.z;
      out.y+=(i?.029:-.019)*portrait*(1-approach);
      return out;
    }
    const pos=pair.map((pilot,i)=>{
      const point=position(i,phase,V());
      const approach=smooth((point.z-.48)/.88);
      const interval=i?.113:mix(.247,.105,approach);
      const dir=point.clone().sub(position(i,phase-interval,V())).normalize();
      const solo=mode[2*i],hide=mode[2-2*i];
      const {chase,effort,bank}=pilot;
      return {point,dir,approach,phase,solo,fade:1-hide,cry:0,chase,effort,bank,
        scale:size*(1+.012*motion+.018*s.burst),motion};
    });
    const meet=wrap(phase-14);
    const answer=orbit*smooth((meet-2.49)/.48)*(1-smooth((meet-3.53)/.51));
    for(let i=0;i<2;i++){
      const p=pos[i],partner=pos[1-i];
      const look=partner.point.clone().sub(p.point).normalize();
      const turn=smooth((look.dot(p.dir)+.64)/.86);
      const gaze=mix((.08+.55*p.chase)*turn*(1-p.approach)*orbit,.94,answer);
      p.answer=answer;
      p.gaze=look.clone().cross(p.dir).y*gaze;
      p.dir.lerp(look,gaze).normalize();
    }
    const px=(mode[0]-mode[2])*min(w*.433,solo*unit*.589);
    const py=h*(-.039+.026*portrait)*(1-orbit)-solo*unit*(mode[0]*.039+mode[2]*.177);
    const pearl=[w*.5+px*zoom,h*.5+py*zoom];
    return {pos,position,pearl,scale:unit*zoom*mix(solo,.65,orbit),unit:unit*zoom,orbit,pace,aspect,portrait,
      mouse,spin,cycle,phase:wrap(phase),answer};
  }
  return {advance,frame};
}
