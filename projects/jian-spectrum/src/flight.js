const tau=2*Math.PI
const smooth=(a,b,t)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const ease=(a,b,s,dt)=>a+(b-a)*-Math.expm1(-s*dt)
const mix=(a,b,t)=>a+(b-a)*t
const bell=(x,w)=>Math.exp(-((x/w)**2))

// 相邻频段分居两侧，低音和高音均分布在内外两列。
export const voices=Array.from({length:64},(_,i)=>{
  const lane=i>>1,side=i%2?1:-1
  const outer=lane<18
  const index=outer?lane:lane-18
  const fraction=(index+.5)/(outer?18:14)
  const band=2*(outer?index<14?index*2:14+index:index*2+1)+i%2
  const seed=(lane*.61803398875+.15)%1
  return {side,outer,index,band,fraction,seed}
})

export function choreography(){
  const state={time:0,flow:0,age:12,spin:0,flight:0,focus:0,light:0,charge:0,impulse:0,ring:0,
    face:0,impact:0,advance:0}
  let speed=0,run=0,quiet=0,energy=0,armed=false,reduced=false,hold=0
  function summon(sync=false){
    state.impulse=1
    if(state.age>=6.58&&!reduced){
      state.age=0
      hold=sync?.36:0
    }
  }
  function update(dt,sound,reduceMotion=false){
    reduced=reduceMotion
    const {bass,kick,mid,air,beats}=sound
    const s=state
    const motion=reduced ? .23 : 1
    if(reduced&&s.age<6.58)s.age=6.58
    s.time+=dt*motion
    s.impulse*=Math.exp(-dt*2.55)
    const power=.57*bass+.29*mid+.14*air
    const attack=beats[0]===0&&kick>.61
    // 收拢后等候下一次重拍，长音与手动演出也有完整的过渡。
    if(s.age>=.79&&hold>0){
      if(attack)hold=0
      const wait=Math.min(hold,dt)
      hold-=wait
      s.age+=dt-wait
    }else s.age+=dt
    energy=ease(energy,power,1.55,dt)
    run=power>.048?run+dt:Math.max(0,run-dt*.64)
    if(power<.185){
      quiet+=dt
      if(quiet>.23)armed=true
      if(quiet>1.4)run=0
    }else quiet=0
    if(!reduced&&attack&&run>2.55&&s.age>7.25&&(armed||power>energy+.08||s.age>10.1)){
      summon(true)
      armed=false
    }
    const a=s.age
    s.face=smooth(0,.72,a)*(1-smooth(3.46,4.68,a))
    s.focus=smooth(0,.63,a)*(1-smooth(.81,1.48,a))
    s.flight=smooth(.79,1.24,a)*(1-smooth(2.61,3.75,a))
    s.advance=smooth(.79,1.49,a)*(1-smooth(2.14,2.65,a))
    s.impact=bell(a-2.145,.092)+.58*bell(a-3.45,.114)
    s.ring=smooth(.17,1.66,a)*(1-smooth(4.38,6.58,a))
    s.light=motion*(.76*bell(a-.87,.14)+.44*bell(a-1.53,.2)+s.impact+.28*s.impulse+.32*kick)
    s.charge=ease(s.charge,.48*bass+.35*mid+.15*air+.27*kick,6.1,dt)
    speed=ease(speed,.115+.39*bass+.38*mid+.79*kick+.72*s.impulse,5,dt)
    s.spin+=dt*motion*speed
    s.flow+=dt*motion*(.7+.65*mid+.55*air+.81*kick+.45*s.flight)
    return s
  }
  return {state,summon,update}
}

// 根据尖端和玉饰的画面位置求仰角。近景沿中线逼近，越过视野下缘后从云顶归位。
export const eyeZ=4.72
export function leadPose(s,tall=1){
  const {time:t,age:a,face,focus,light,advance,charge}=s
  const lift=smooth(0,.69,a)
  const reach=smooth(.82,1.52,a)
  const creep=smooth(1.4,2.09,a)
  const pass=Math.max(0,(a-1.945)/.42)
  const depart=pass*pass
  const drop=smooth(2.68,3.45,a)
  const home=a>2.56
  const gain=home?0:lift
  const weight=1+gain*(.25+.22*reach+.06*charge)
  const breadth=weight*(1+gain*(.072+.029*charge)-.055*advance)
  const span=1.355*weight
  const tipZ=mix(-.01,1.01,lift)+2.98*reach+.38*creep
  const depth=1-tipZ/eyeZ
  const guard=(.403+.18*lift+.48*reach+.052*creep)*tall
  const point=(-.94+.62*lift+.119*reach-.211*creep)*tall
  const slope=guard/eyeZ
  const pitch=Math.acos(Math.min(1,(guard-point)*depth/span/Math.hypot(1,slope)))-Math.atan(slope)
  const nod=-.031+.04*Math.cos(.42*t)
  const tilt=mix(nod,-pitch,gain)
  const sway=.014*Math.sin(.72*t)*(1-face)
  const resting=.017*Math.sin(1.49*t)-.027*light
  const liftY=point*depth+.96*weight*Math.cos(tilt)
  const liftZ=tipZ-.96*weight*Math.sin(-tilt)
  const after=Math.max(0,a-3.45)
  const settle=Math.sin(21*after)*Math.exp(-6.4*after)
  return {
    visible:a<2.5||a>2.67,
    y:home?resting+5.35*tall*(1-drop)+.124*settle:mix(resting,liftY,lift)-1.03*depart,
    z:home?-.85*(1-drop):lift*(liftZ+2.04*depart),
    tilt:home?nod-.31*(1-drop)+.059*settle:tilt,
    yaw:(.19*Math.sin(.83*t)+.21*focus)*(1-face)+(home?.96*(1-drop):0),
    roll:sway+(home?.27*(1-drop):0),
    width:breadth, length:weight, thickness:1+.22*gain+.14*advance
  }
}

// 两圈频谱转向观众，整列掠过近景，在画面外转弯回到阵中。
export function locate(i,s,levels,narrow,anchor,axis,across){
  const {fraction:f,index,band,outer,seed,side}=voices[i]
  const v=levels[band],a=s.age,sign=outer?1:-1
  const delay=(outer?.0:.263)+.114*seed+.044*f
  const wave=a-delay
  const gather=smooth(0,.57,a-.09*f)*(1-smooth(.79,1.85,wave))
  const fly=smooth(.79,1.94,wave)*(1-smooth(2.12,3.37,wave))
  const fold=smooth(.03,.74,a)*(1-smooth(2.21,3.34,wave))
  const spin=smooth(3.11,6.07,a)
  const phase=s.time*.81+f*6.2+seed*.53
  const primary=index%3===0
  const bank=(outer?.078:-.092)*Math.sin(s.spin*1.2)
  const fan=(outer?.16:.29)+f*(outer?1.986:1.92)
  const facing=side*mix(fan,Math.PI*f,Math.max(fold,s.ring))+bank*(1-fold)
  const theta=facing+sign*(tau*spin+.37*gather+.33*s.ring*Math.sin(s.spin)*(1-fold)+.22*fly)
  const c=Math.cos(theta),sn=Math.sin(theta)
  const arch=1-.11*f
  const drift=.018*Math.sin(phase)+v*.044+.043*s.charge
  const accent=primary?.086:0
  const far=(outer?1.142:.64)*arch+drift+accent*.32
  const returning=smooth(1.86,2.56,wave)*(1-smooth(2.66,3.68,wave))
  let r=mix(far,(outer?.604:.337)+.027*seed,gather)
  r=mix(r,(outer?.84:.50)+.14*seed,fly)+returning*1.97
  const ox=mix(mix(1.42,1.08,s.ring),1.48,fold)
  const oy=mix(mix(.959,.811,s.ring),1,fold)
  const zRest=(outer?-.55:-.26)+.15*Math.cos(phase)+.06*c+.29*s.ring*sn*sign
  const z=mix(mix(zRest,-.87-.22*seed,gather),5.62,fly)
  const x=sn*r*ox*narrow
  const y=r*c*oy+(-mix(.117,0,s.ring)+.017*Math.sin(phase+.84))*(1-fold)
  const length=((outer?.493:.33)*arch+accent+.129*v+.032*Math.sin(phase+1.44))
    *(1+.43*fly)*(1-.23*s.ring*(1-fold))
  const angle=mix(theta+.037*Math.sin(s.flow+6*f)+sign*(.039+.18*s.ring),
    theta+Math.atan2(sn*c*(ox*narrow-oy),sn*sn*ox*narrow+c*c*oy),fold)
  const tilt=mix(.135*Math.cos(phase),.86+.35*fly+.057*seed,fold)
  const roll=.328*Math.sin(s.flow*.76+seed*11)+fly*side*.45
  const ct=Math.cos(tilt),st=Math.sin(tilt)
  const ca=Math.cos(angle),sa=Math.sin(angle),cr=Math.cos(roll),sr=Math.sin(roll)
  const k=i*4
  const intensity=Math.min(1,Math.max(v,s.impulse*.71,(.44+.55*v)*gather,(.7+.3*v)*fly))
  anchor[k]=x
  anchor[k+1]=y
  anchor[k+2]=z
  anchor[k+3]=intensity
  axis[k]=length*sa*ct
  axis[k+1]=length*ca*ct
  axis[k+2]=length*st
  axis[k+3]=outer?0:1
  const w=length*(primary?1.09:.94)
  across[k]=w*(ca*cr-sa*st*sr)
  across[k+1]=w*(-sa*cr-ca*st*sr)
  across[k+2]=w*ct*sr
  across[k+3]=fly
}
