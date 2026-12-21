import {T,TAU,mix,v,windowed,ease,gauss,point,uniforms} from './space.js'
import {maneuvers} from '../catalog.js'

// 保留两个翼尖在飞行空间的轨迹。流迹按自身年龄向后输运，不跟着机翼一起翻转。
function vortices(ctx,jet,tip){
  const count=36,step=.031
  const lines=[-1,1].map(()=>Array.from({length:count},()=>v()))
  const drift=v()
  let cold=true
  ctx.points(26700,point+`
    uniform vec3 port[${count}],starboard[${count}];
    uniform vec4 trim;
    void main(){
      bool left=aSeed.x<.5;
      float t=fract(aSeed.y+jetSpeed*.41),q=t*${count-1}.;
      int i=min(int(q),${count-2});
      vec3 a=left?port[i]:starboard[i],b=left?port[i+1]:starboard[i+1];
      float l=level(t*63.);
      vec3 p=mix(a,b,fract(q));
      float theta=aSeed.z*TAU+t*18.+travel*3.;
      float r=(.014+t*(.08+.48*sq(aSeed.w)))*(.72+.59*l);
      p+=r*vec3(sin(theta),cos(theta),.63*cos(theta+.6));
      vec3 c=mix(vec3(.15,.53,1.17),vec3(.9,1.18,1.29),l);
      float jet=.27+.48*l+.64*trim.w;
      emit(p,c*sq(1.-t)*(.079+.29*pow(aSeed.w,6.))*jet,1.39+1.34*aSeed.w);
    }`,{extra:uniforms({port:lines[0],starboard:lines[1]}),seed:78})
  return (dt,speed,reset)=>{
    jet.updateMatrix()
    drift.set(0,0,-speed*dt).applyQuaternion(jet.quaternion)
    for(let side=0;side<2;side++){
      const line=lines[side]
      if(!cold&&!reset){
        // 从最老的点倒序插值，不依赖显示器刷新率。
        for(let i=count-1;i>=1;i--){
          const n=Math.max(0,i-dt/step),j=Math.min(i-1,Math.floor(n))
          line[i].lerpVectors(line[j],line[j+1],n-j).addScaledVector(drift,Math.min(1,i*step/Math.max(.0001,dt)))
        }
      }
      line[0].set(side?tip[0]:-tip[0],tip[1],tip[2]).applyMatrix4(jet.matrix)
      if(cold||reset)for(let i=1;i<count;i++)line[i].set(0,0,-i*speed*step).applyQuaternion(jet.quaternion).add(line[0])
    }
    cold=false
  }
}

// 用机鼻、双垂尾、鸭翼和翼尖的真实三维位置估算取景距离。正面掠过保留出画，翻转时留白。
function framing(jet,tip){
  const landmarks=[v(0,-.2,10.27),v(0,.88,6.1)]
  for(const sign of [-1,1])for(const [x,y,z] of [tip,[6.2,.1,-5.26],[3.87,.31,1.51],
    [4.46,.13,-7.51],[3.02,2.61,-10.01],[1.37,-.73,-8.79]])landmarks.push(v(x*sign,y,z))
  const view=new T.Quaternion(),cameraAngles=new T.Euler(),p=v()
  const half=Math.tan(49*Math.PI/360)
  return (yaw,pitch,aspect,offset)=>{
    view.setFromEuler(cameraAngles.set(-pitch,yaw,0,'YXZ')).invert()
    let d=0
    for(const point of landmarks){
      p.copy(point).applyMatrix4(jet.matrix).sub(offset).applyQuaternion(view)
      d=Math.max(d,p.z+Math.max(Math.abs(p.x)/aspect,Math.abs(p.y))/(half*.83))
    }
    return d
  }
}

export function flight(ctx,jet,tip){
  const {u}=ctx,trim=u.trim.value
  const trail=vortices(ctx,jet,tip)
  const room=framing(jet,tip),offset=v()
  const goal=new T.Vector4(),servo=new T.Vector4(0,0,0,0)
  const axis=v(0,0,1),turn=new T.Quaternion(),from=new T.Quaternion(),start=v()
  let clock=0,number=0,elapsed=2,scale=1,load=0,pulse=0,impact=0,last=-1
  let jumped=false
  function play({s,t,dt,power,portrait:h}){
    if(number!==s.number){
      from.copy(jet.quaternion);start.copy(jet.position);scale=jet.scale.x
      elapsed=0;number=s.number
    }
    elapsed=jumped?2:elapsed+dt
    const next=number%4,action=(number+3)%4
    play.actionName=maneuvers[next]
    play.chapter=number&&t<=4.42?action:undefined
    const damp=-Math.expm1(-s.dt*3.7)
    load+=(s.charge-load)*damp
    pulse+=(s.kick-pulse)*damp
    impact+=(s.attack-impact)*damp
    u.kick.value=pulse;u.attack.value=impact
    if(jumped)clock=s.position*.82
    else clock+=s.dt*(.63+.57*load)
    const a=clock,main=windowed(-2.56,-.16,2.27,4.42,t)
    const cruise=-1.28-.43*Math.sin(.369*a)-.59*Math.sin(.623*a)
    const attitude=.58+.27*Math.cos(.52*a),lean=-.24*Math.sin(.81*a)-.25*Math.cos(.37*a)
    let pitch=attitude,yaw=cruise,bank=lean,world=0,wind=.088*Math.sin(a*.58)
    const bankAway=gauss(Math.sin(a*.246-.93),.42)*(1-main)
    let x=(.61+2.1*bankAway)*Math.sin(.52*a),y=.43*Math.cos(.81*a)+bankAway*.62
    let z=0,size=.68-.026*h
    let rudder=0,climb=0
    if(number&&action===0){
      const fly=ease(-.15,1.37,t),near=gauss(t-.56,.534)
      yaw=mix(cruise,-.083-2.72*fly,main)
      pitch=mix(attitude,.084+.31*fly,main)
      bank-=.54*near
      x-=3.34*near*(1-.74*h);y+=.94*near
      z=5.98*gauss(t-.35,.69)-4.21*gauss(t+1.13,.73)-2.41*gauss(t-1.94,1.02)
      size+=.089*main;wind+=.14*near
      rudder=-near;climb=main*(fly-.34)
    }else if(action===1){
      const roll=TAU*ease(-1.39,2.11,t)
      yaw=mix(cruise,-.68-.79*ease(-1.56,2.26,t),main)
      pitch=mix(attitude,.091-.27*Math.cos(roll),main)
      bank+=roll
      x+=1.94*Math.sin(roll);y+=main*(-1.27*Math.cos(roll)+.14)
      z=main*(1.72*Math.sin(roll-.96)-.22);wind-=.13*Math.sin(roll)
      rudder=windowed(-1.82,-.73,1.41,2.39,t);climb=.53*main*Math.cos(roll)
    }else if(number){
      // 俯冲或拉升半圈后保持反向航向。局部半滚独立于相机，越过顶点不翻转视场。
      const down=action===2,side=down?1:-1
      const theta=Math.PI*ease(down?-.42:-1.67,down?2.2:1.04,t)
      const roll=Math.PI*(down?ease(-1.98,-.29,t):ease(.87,2.66,t))
      const curve=Math.sin(theta)
      yaw=side*mix(cruise,-1.38-.23*curve,main)
      pitch=attitude*Math.cos(theta)*(1-.6*main)
      bank=lean-roll
      world=theta
      x-=side*2.87*curve;y+=side*main*2.48*Math.cos(theta)
      size-=.116*curve
      z=-main*(2.17-2.08*curve);wind-=.21*curve
      rudder=-Math.sin(roll);climb=curve*side
    }
    jet.position.set(x,y,z)
    jet.rotation.set(pitch,yaw,bank,'XYZ')
    if(world)jet.quaternion.premultiply(turn.setFromAxisAngle(axis,world))
    // 手动连续点按时，从当前姿态接入下一段，不瞬间回正。
    if(elapsed<.71){
      const blend=ease(.71,0,elapsed)
      jet.position.lerp(start,blend);jet.quaternion.slerp(from,blend)
      size=mix(size,scale,blend)
    }
    jet.scale.setScalar(size)
    goal.set(.018+.09*climb,.074*rudder+.018*Math.sin(.46*a),.033+.031*main,.21+.28*load+.64*main)
    const follow=-Math.expm1(-s.dt*7.6)
    servo.lerp(goal,follow);trim.lerp(servo,follow)
    trail(s.dt,15+6*load+7*main,jumped||Math.abs(last-s.position)>.72)
    jumped=false
    last=s.position
    u.drift.value=wind
    const altitude=ease(-1.,1.,Math.sin(.258*a-1.26))
    u.overcast.value=.72*altitude+.28*bankAway
    const sunX=(.46-.32*h)*Math.cos(.17*a)+.13*power
    u.sunpos.value.set(sunX,.181+.055*Math.cos(.43*a)-.177*u.overcast.value-.06*sunX*sunX+.129*h)
    const camPitch=.055+.118*Math.sin(.418*a)*(1-main)
    const camYaw=.149*Math.sin(.38*a)*(1-main)
    const base=14.37+9.7*bankAway-.63*Math.sin(.69*a)*(1-main)
    // 竖屏转为追踪机体，按当前投影宽度动态推近，机头迎面时不会缩成远景。
    const fit=1.46-.78*h
    offset.set(.82*h*jet.position.x,.29*h*jet.position.y,0)
    const zoom=Math.max(1,fit/Math.max(.34,s.aspect))
    const limit=room(camYaw,camPitch,s.aspect,offset)/zoom
    const free=action===0?windowed(-.76,-.23,1.47,2.33,t)*(1-.24*h):0
    const slack=limit-base
    const d=base+(1-free)*.5*(slack+Math.hypot(slack,.69))
    return {d,fit,pitch:camPitch,yaw:camYaw,target:offset.toArray()}
  }
  play.restore=(a,cue)=>{
    let number=0,at=null,previous=-Infinity,index=0
    const colors=['#e9ac66','#84dce7','#a3b4ff','#e8bc83']
    const sections=[{start:0,color:'#7997bc'}]
    for(const peak of a.crescendos||[]){
      const start=peak.time-cue
      if(start<=0||start-previous<=7.1)continue
      previous=start
      sections.push({start,color:colors[index++%4]},{start:start+cue+4.42,color:'#7997bc'})
      if(start<=a.position){at=start;number++}
    }
    if(sections[sections.length-1].start>=a.duration)sections.pop()
    play.sections=sections.length>1?sections:null
    jumped=true
    return {number,at}
  }
  play.actionName=maneuvers[0]
  return play
}
