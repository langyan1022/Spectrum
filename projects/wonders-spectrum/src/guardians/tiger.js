import {T,TAU,clamp} from '../stage.js'
import {windMantle} from './wind.js'
import {profile,pawArc,extension} from './stride.js'
import {whiteTiger} from './baihu.js'

const {sin,cos,sqrt,exp,PI}=Math
const V=T.Vector3
const lerp=(a,b,t)=>a+(b-a)*t
const pulse=(d,w)=>exp(-((d/w)**2))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}

// 一次腾跃只有一个弹道。离地后收腿，落地前重新排好前爪的先后次序。
function jump(t){
  const q=clamp((t+.06)/1.08)
  return {
    q,air:smooth(q*4.2)*smooth((1-q)*5.2),
    height:7.5*q*(1-q),
    pitch:.53*sin(TAU*q),
    weight:.69*pulse(t+.18,.13)+.72*pulse(t-1.13,.137)
  }
}

export function tiger(ctx){
  const {bones,base,paint}=whiteTiger(ctx)
  const mantle=windMantle(ctx),wings=new T.Matrix4()
  const root=new T.Matrix4(),inverse=new T.Matrix4(),rotation=new T.Matrix4()
  const trace=new V(),long=new V(),lateral=new V(),cross=new V(),aim=new V(),joint=new V(),axis=new V(),elbow=new V(),wrist=new V(),toe=new V()
  const feet=Array.from({length:4},()=>({contact:false,hold:new V()}))
  const jointAxis=new V(),scale=new V(),center=new V(),start=new T.Matrix4()
  function anchor(m,id,p){
    center.copy(base[id]).applyMatrix4(m)
    m.setPosition(center.subVectors(p,center))
    return m
  }
  function pose(id,x,y,z,yaw,pitch,roll,sx=1,sy=1,sz=1){
    const m=bones[id].makeRotationY(yaw).multiply(rotation.makeRotationX(pitch)).multiply(rotation.makeRotationZ(roll))
    m.scale(scale.set(sx/24,sy/25,sz/23))
    return anchor(m,id,aim.set(x,y,z))
  }
  // 中立姿势的骨轴并不平行。将两套局部坐标系对齐，只沿关节连线改变长度。
  function basis(mat,a,b){
    long.subVectors(b,a)
    const len=long.length()
    long.normalize()
    lateral.set(1,0,0)
    cross.crossVectors(lateral,long).normalize()
    lateral.crossVectors(long,cross).normalize()
    mat.makeBasis(lateral,long,cross)
    return len
  }
  function link(id,a,b,width){
    const original=basis(start,base[id],base[id+1])
    const m=bones[id],len=basis(m,a,b)
    m.scale(scale.set(width/24,len/original,width/24)).multiply(start.transpose())
    anchor(m,id,a)
  }
  let cycle=.04,started=false,lastFlight=1,launch=0,landing=0,speed=4,bank=0
  return (cast,s)=>{
    const {cat,pace,curve,impact,origins}=cast
    const flight=jump(ctx.u.sincePeak.value)
    const delta=started?trace.distanceTo(cat):0
    trace.copy(cat)
    started=true
    const trackSpeed=s.dt>0?delta/s.dt:0
    speed+=(trackSpeed-speed)*-Math.expm1(-s.dt*5)
    const length=6.43+1.06*smooth((speed-3.)/8.)
    if(flight.q>0&&lastFlight===0){
      launch=cycle
      landing=Math.max(Math.ceil(launch+.49),Math.round(launch+speed/length))
    }
    if(lastFlight<1&&flight.q>0)cycle=lerp(launch,landing,flight.q)
    else cycle+=delta/length
    lastFlight=flight.q
    const phase=TAU*cycle,air=flight.air
    const shape=profile(cycle)
    const reach=lerp(.36*cos(2*phase+.84),1,air)
    const pitch=flight.pitch
    const bend=z=>-.455*curve*z*z
    bank+=(Math.min(.19,.016*speed*speed*curve)-bank)*-Math.expm1(-s.dt*6)
    root.makeRotationY(pace).setPosition(cat)
    inverse.copy(root).invert()
    const lift=flight.height-.55*flight.weight
    const rear=shape.hip+.095*cos(2*phase-.31)*(1-air)+lift-pitch
    const chest=shape.crest-.126*cos(2*phase-1.03)*(1-air)+lift+pitch
    const pelvis=-2.17-.28*reach,shoulder=2.16+.22*reach
    const twist=.112*sin(phase-1.08)*(1.-air)
    const hips=pose(1,bend(pelvis)+.117*sin(phase),rear,pelvis,twist-curve*pelvis,-.06+.085*reach,bank*.54-.12*cos(phase),1.05)
    bones[0].copy(hips)
    pose(2,bend(-1.52),rear-.11,-1.52-.13*reach,.58*twist+curve*1.52,-.04,bank,.92,.91)
    pose(3,.14*sin(phase-.6),shape.back+lift-.35-.28*reach,-.18,-twist*.68,-.043*sin(phase),bank,.91,.8+.1*shape.loin)
    const ribY=chest-.215
    pose(4,bend(1.22),ribY,1.22+.13*reach,-twist-curve*1.22,-.092*pitch,bank+.083*sin(phase+1.2),1.16,.93+.018*shape.chest)
    pose(5,bend(2.32),chest+.24,2.32+.19*reach,-curve*2.13,-.21*pitch,bank*.8,1.12,1.03)
    const headZ=shoulder+1.36+.07*cos(phase+.6)
    const headY=chest+.35+.09*cos(phase*2-1.26)*(1-air)+.24*cast.pull
    const yaw=-curve*headZ*.39+.126*sin(phase)+.23*sin(s.path*.71)-.19*sin(pace)
    const head=pose(6,bend(headZ),headY,headZ,yaw,-.066+.083*sin(phase-.48)-.21*pitch,bank*.41,1.31,1.16,1.03)
    for(let k=7;k<=17;k++)bones[k].copy(head)
    const jaw=base[11]
    bones[11].multiply(start.makeTranslation(jaw.x,jaw.y,jaw.z)).multiply(rotation.makeRotationX(-.33+.25*air+.18*cast.pull+.05*s.kick))
      .multiply(start.makeTranslation(-jaw.x,-jaw.y,-jaw.z))
    for(let k=14;k<17;k++)bones[k].copy(bones[11])
    origins[1].set(0,95,153).applyMatrix4(head).applyMatrix4(root)
    wings.makeRotationY(-curve*1.65-twist).multiply(rotation.makeRotationX(-.17*pitch))
      .multiply(rotation.makeRotationZ(bank)).setPosition(bend(1.42),chest+.22,.03).premultiply(root)
    // 两次支撑之间留出腾空期。足尖先固定在水面世界坐标，再反求腕、肘和肩。
    for(let i=0;i<4;i++){
      const rearLeg=i>1,side=i%2?-1:1,id=rearLeg?30+(i-2)*6:19+6*i
      const step=cycle-[0,.5,-.137,.363][i],u=step-Math.floor(step)
      const stance=rearLeg?.56:.55
      const a=clamp((u-stance)/(1.-stance)),swing=sin(PI*a)
      const [sweep,height,ankleAngle,toeAngle]=pawArc(rearLeg,a)
      const x0=rearLeg?pelvis:shoulder
      const socket=x0+(.44-.88*smooth(u/stance)+.88*smooth(a))*(rearLeg?.59:1)
      const heightBase=rearLeg?rear:ribY
      joint.set(side*(rearLeg?.665:.757)+bend(socket)-.24*bank,heightBase+.168*cos(TAU*(u+.18))-.075,socket)
      const plant=rearLeg?-.29:4.18
      let z=plant+length*(sweep-u)
      let y=.143+height/33.+swing*.084
      let sideStep=side*(rearLeg?.804:.618)+swing*.141*side
      // 飞行时前掌依次探向落点，后肢先蹬直再向腹部折回。
      const f=clamp(flight.q-.064*side)
      z=lerp(z,rearLeg?lerp(-5.8,-.83,smooth((f-.25)/.72)):1.92+3.65*extension(clamp(f*1.32)),air)
      y+=flight.height
      y=lerp(y,flight.height+(rearLeg?1.44:1.55-.68*f)+side*.16,air)
      sideStep+=side*.17*air
      toe.set(sideStep+bend(z),y,z)
      const foot=feet[i],touch=u<stance&&flight.height<.05
      if(touch&&!foot.contact){
        foot.hold.copy(toe).applyMatrix4(root)
        impact(foot.hold)
      }
      if(touch)toe.copy(foot.hold).applyMatrix4(inverse)
      else if(u>=stance&&u<stance+.115&&foot.hold.lengthSq()>.001&&flight.q%1===0){
        aim.copy(foot.hold).applyMatrix4(inverse)
        toe.x=lerp(aim.x,toe.x,smooth((u-stance)/.115))
        toe.z=lerp(aim.z,toe.z,smooth((u-stance)/.115))
      }
      foot.contact=touch
      const metacarp=u>=stance?ankleAngle:lerp(rearLeg?-.77:-.78,rearLeg?.12:-.16,smooth(u/stance))
      const ankle=lerp(metacarp,rearLeg?.71-1.38*f:-.82+.28*f,air)
      const span=rearLeg?1.14:.65
      wrist.set(toe.x-.07*side,toe.y+span*cos(ankle),toe.z+span*sin(ankle))
      // 后膝向前、前肘向后，腕骨独立转动。限制最大伸展时的折角突变。
      axis.subVectors(wrist,joint)
      const d=axis.length(),upper=rearLeg?1.37:1.49,lower=rearLeg?1.68:1.55
      const along=(upper*upper-lower*lower+d*d)/(2*d)
      const r=upper*upper-along*along
      const h=sqrt(.035+.5*(r+Math.sqrt(r*r+.025)))
      jointAxis.set(.11*side,axis.z,-axis.y).normalize()
      elbow.copy(joint).addScaledVector(axis,along/d).addScaledVector(jointAxis,rearLeg?h:-h)
      if(!rearLeg){
        aim.copy(base[id-1]).applyMatrix4(bones[4])
        link(id-1,aim,joint,1.12)
      }
      link(id,joint,elbow,1.12)
      link(id+1,elbow,wrist,1.06)
      const curl=lerp(toeAngle,rearLeg?.66:.46,air)
      const pad=id+(rearLeg?4:3)
      pose(pad,toe.x,toe.y,toe.z,-curve*toe.z+.024*side,curl,0,1.14,1.28,1.16)
      bones[pad+1].copy(bones[pad])
      if(rearLeg){
        aim.copy(base[id+3]).applyMatrix4(bones[pad])
        bones[id+3].copy(bones[pad])
        link(id+2,wrist,aim,1.08)
      }else link(id+2,wrist,toe,1.08)
    }
    aim.copy(base[42]).applyMatrix4(hips)
    for(let j=0;j<4;j++){
      const f=j/3,angle=-.35+1.06*f*f+.32*cos(phase-3.67*f)+.19*air
      const tailYaw=curve*(2.61+2.79*f)+.64*sin(s.path*2.23-3.28*f)
      const len=base[42+j].distanceTo(base[43+j])*.053
      toe.set(-sin(tailYaw)*cos(angle),sin(angle),-cos(tailYaw)*cos(angle)).multiplyScalar(len).add(aim)
      link(42+j,aim,toe,1.05)
      aim.copy(toe)
    }
    bones[46].copy(bones[45])
    for(const bone of bones)bone.premultiply(root)
    paint()
    mantle(wings,phase,cast,flight)
  }
}
