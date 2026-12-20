// 舞台坐标向上为正，深度朝向观众。长度单位为身高的千分之一。
import {beatWindow} from './phrases.js'
const {sin,cos,sqrt,abs,min,max,PI}=Math
const rad=PI/180
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(x,y,u)=>x+(y-x)*u
const v=(x=0,y=0,z=0)=>({x,y,z})
const add=(a,b,k=1)=>v(a.x+k*b.x,a.y+k*b.y,a.z+k*b.z)
const sub=(a,b)=>add(a,b,-1)
const mul=(a,k)=>v(a.x*k,a.y*k,a.z*k)
const blend=(a,b,t)=>add(a,sub(b,a),t)
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
const unit=a=>mul(a,1/max(1e-7,sqrt(dot(a,a))))
const horizontal=(yaw,x,z)=>v(x*cos(yaw)+z*sin(yaw),0,z*cos(yaw)-x*sin(yaw))

function basis(yaw,lean,pitch){
  const x=horizontal(yaw,1,0),front=horizontal(yaw,0,1)
  const spine=add(mul(front,sin(pitch)),v(0,cos(pitch)))
  return {
    right:add(mul(x,cos(lean)),spine,-sin(lean)),
    up:add(mul(spine,cos(lean)),x,sin(lean)),
    front:add(mul(front,cos(pitch)),v(0,-sin(pitch)))
  }
}

// 两段骨骼长度不变。肘膝沿各自的弯曲方向运动，临近伸直时保留弧度。
function bend(base,goal,upper,lower,pole){
  const reach=sub(goal,base),axis=unit(reach)
  const distance=clamp(sqrt(dot(reach,reach)),abs(upper-lower)+4,upper+lower-1.8)
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance)
  const normal=unit(add(pole,axis,-dot(axis,pole)))
  return [add(add(base,axis,along),normal,sqrt(max(0,upper*upper-along*along))),add(base,axis,distance)]
}

// 每步的高度、横向幅度、后掠距离和绷脚角度。鞋尖延续腿部的弧线。
// 先抬脚跟、再移脚，落地后重心才从另一只脚移过来。
const figures={
  brush:[23,33,22,32], close:[14,8,15,28], glide:[9,42,24,24],
  cross:[29,-45,-37,43], line:[68,276,91,47], trail:[127,180,226,53], pivot:[32,22,23,38]
}
const toeRadius=86
const ankleAngle=.435
const footDir=a=>horizontal(a,0,1)

function travel(window,t,slot,style){
  const {sample,step}=window
  const group=style===1
  const base=step(0),earlier=step(-1),later=step(1)
  const span=later.time-base.time
  const u=(t-base.time)/span
  const action=span<1.53&&['trail','line'].includes(base.action)?'brush':base.action
  const [height,out,drag,arch]=figures[action]
  const mirror=slot===1?-1:1
  const support=base.side*mirror
  const facing=group?-.25*slot:0
  // 站位必须按落脚时刻求，不能把队形的移动直接叠到脚上。
  function place(e){
    const {time}=e,side=e.side*mirror
    const yaw=facing+mirror*sample(time+.31)(0)
    const spread=group?slot*(539+66*sin(time*.19)):0
    const x=spread+mirror*e.x*(group?(slot?.54:.7):1.13)
    const z=(group?(slot?-178:26):0)+e.z*(group?.74:1.05)
    const axis=yaw+side*.39
    const toe=add(v(x,0,z),footDir(axis),toeRadius*cos(ankleAngle))
    const core=add(v(x,0,z),horizontal(yaw,-side*25,9))
    return {axis,toe,core}
  }
  const a=place(earlier),b=place(base),c=place(later)
  const heel=ease((u-.025)/.24)*(1-ease((u-.73)/.25))
  const phase=ease((u-.14)/.72)
  const lift=sin(phase*PI)
  const vertical=lift*lift
  const archAngle=ankleAngle+arch*rad*heel
  const axis=mix(a.axis,c.axis,phase)
  const flying=blend(a.toe,c.toe,phase)
  const heading=facing+mirror*sample(t)(0)
  const sweep=horizontal(heading,-support*out,-drag)
  const toe=add(flying,sweep,vertical*(group?.73:1))
  toe.y=height*vertical
  function shoe(tip,bearing,angle,pointed){
    const dir=footDir(bearing)
    const ankle=add(tip,dir,-toeRadius*cos(angle))
    ankle.y=tip.y+toeRadius*sin(angle)
    const heel=add(ankle,dir,-23*cos(angle-ankleAngle))
    heel.y=tip.y+118*sin(angle-ankleAngle)
    const ball=add(tip,dir,-36*cos(angle-ankleAngle))
    ball.y=tip.y+23*sin(angle-ankleAngle)
    return {ankle,toe:tip,heel,ball,pointed}
  }
  const planted=shoe(b.toe,b.axis,ankleAngle,0)
  const swinging=shoe(toe,axis,archAngle,heel)
  const feet=support<0?[planted,swinging]:[swinging,planted]
  // 双脚接触的窗口按真实拍长衔接。骨盆先向支撑侧转移，之后脚才能离地。
  const entry=min(.88,.47*span,.47*(base.time-earlier.time))
  const exit=min(.88,.47*span,.47*(step(2).time-later.time))
  const into=ease(.5+(t-base.time)/(2*entry))
  const away=ease(.5+(t-later.time)/(2*exit))
  const center=blend(blend(a.core,b.core,into),c.core,away)
  const load=mix(mix(-support,support,into),-support,away)
  return {feet,center,support,load,facing,mirror,vertical,action}
}

// 从肩带出上臂，沿肘部屈伸平面传到手腕。手腕和指尖略晚于肘部抵达。
// 整条链使用关节旋转，每段骨长固定，不用逐个拉动屏幕上的关节位置。
function arm(side,{shoulders,ribs,mirror},sample,time){
  const off=side*mirror<0?6:12
  // 让两手按不同的先后顺序开合。相邻拍位分担急转处的加速度。
  const start=sample(time+.18),lead=sample(time),elbowTime=sample(time-.155)
  const wristTime=sample(time-.31),fingers=sample(time-.43)
  const at=(i,x,y,z)=>rad*(x(off+i)+2*y(off+i)+z(off+i))*.25
  const a=at(0,start,lead,elbowTime),az=at(1,start,lead,elbowTime)
  const flex=at(2,lead,elbowTime,wristTime),twist=at(3,lead,elbowTime,wristTime)
  const radial=add(mul(ribs.right,side*cos(az)),ribs.front,sin(az))
  const inward=add(mul(ribs.front,cos(az)),ribs.right,-side*sin(az))
  const upper=add(mul(radial,cos(a)),ribs.up,sin(a))
  const vertical=add(mul(ribs.up,cos(a)),radial,-sin(a))
  const hinge=add(mul(vertical,cos(twist)),inward,sin(twist))
  const bendBy=angle=>add(mul(upper,cos(angle)),hinge,sin(angle))
  const shrug=15*sin(a)+9*max(0,sin(a))
  const root=add(add(add(shoulders,ribs.right,side*(94-7*sin(az))),ribs.up,shrug-5),ribs.front,16*sin(az))
  const elbow=add(root,upper,172)
  const fore=bendBy(flex)
  const wrist=add(elbow,fore,154)
  const bend=at(4,elbowTime,wristTime,fingers)
  const direction=bendBy(flex+bend)
  const curl=fingers(off+5)
  const palm=add(wrist,direction,43)
  const point=add(palm,bendBy(flex+fingers(off+4)*rad-.28*curl),47)
  return {root,elbow,wrist,palm,point,side,rise:a,curl,bend,open:wristTime(5)}
}

export function poseAt(style,slot,beat){
  const group=style===1,fan=style===2
  const echo=group?slot*(.45+.265*sin(beat*.21))+.055*abs(slot):0
  const t=beat-echo,window=beatWindow(style,t)
  const {sample}=window
  const {feet,center,support,load,facing,mirror,vertical,action}=travel(window,t,slot,style)
  const ribsAt=sample(t+.085),hipsAt=sample(t-.13),faceAt=sample(t+.31)
  const lead=sample(t)
  const yaw=facing+mirror*lead(0)
  const spin=mirror*(sample(t+.18)(0)-sample(t-.18)(0))/.36
  const turnRate=2.3*Math.tanh(spin/2.3)
  const breath=sin(t*.78+style)
  const tilt=mirror*ribsAt(1)+.055*load
  const bow=ribsAt(2)+.023*breath
  const hipYaw=facing+mirror*hipsAt(0)-.085*load
  const pelvis=basis(hipYaw,-.078*load+.052*tilt,.032+.13*bow)
  const line=action==='trail'||action==='line'
  const reach=line?vertical:0
  center.x-=34*tilt+10*load
  center.z-=23*bow
  const caps=feet.map(({ankle},j)=>{
    const goal=add(ankle,pelvis.right,-(j*2-1)*51)
    return goal.y+sqrt(max(0,504**2-(goal.x-center.x)**2-(goal.z-center.z)**2))
  })
  // 用圆滑的最低值保留膝部余量。落地屈膝吸收惯性，长步才上提。
  const softer=(a,b)=>(a+b-sqrt((a-b)**2+64))*.5
  const height=513+8*vertical+16*reach+3*breath-hipsAt(3)-7*(1-load*load)
  center.y=softer(height,softer(...caps))
  const legs=feet.map((foot,j)=>{
    const side=j*2-1
    const hip=add(center,pelvis.right,side*51)
    const pole=horizontal(hipYaw,side*.47,1)
    const [knee,ankle]=bend(hip,foot.ankle,256,250,pole)
    return {...foot,hip,knee,ankle}
  })
  const lumbar=basis(hipYaw,.45*tilt-.095*load,.42*bow)
  const waist=add(center,lumbar.up,88)
  const ribs=basis(facing+mirror*ribsAt(0)+.105*load,tilt,bow)
  const chest=add(waist,basis(yaw,.77*tilt,.74*bow).up,126)
  const shoulders=add(chest,ribs.up,65)
  const neck=add(shoulders,ribs.up,38)
  const gaze=facing+mirror*(faceAt(0)+faceAt(4))
  const headFrame=basis(gaze,tilt*.57+mirror*faceAt(4)*.27,.69*faceAt(2)-.079+.06*breath)
  const head=add(neck,headFrame.up,73)
  const echoHands=fan?.106:.124*sin(.4*t+.6*style)
  const arms=[-1,1].map(side=>arm(side,{shoulders,ribs,mirror},sample,t+side*mirror*echoHands))
  return {style,slot,t,turnRate,yaw,gaze,tilt,center,waist,chest,shoulders,neck,head,headFrame,ribs,
    pelvis,legs,arms,support,step:window.current,load,fanOpen:arms[1].open,
    scale:group?(slot?.864:.986):fan?.956:1.002}
}


// 远脚略高于近脚，靠近观众的肩、手和扇面按视距自然放大。
export function project(pose,point){
  const scale=pose.scale*3480/(3480-point.z)
  return {x:point.x*scale,y:(point.y-.142*point.z)*scale,z:point.z,scale}
}

export function silhouette(pose){
  const pt=p=>project(pose,p)
  const projectPart=part=>Object.fromEntries(Object.entries(part).map(([k,value])=>
    [k,typeof value==='number'?value:pt(value)]))
  const body={...pose}
  for(const key of ['center','waist','chest','shoulders','neck','head'])body[key]=pt(pose[key])
  body.legs=pose.legs.map(projectPart)
  body.arms=pose.arms.map(projectPart)
  return body
}
