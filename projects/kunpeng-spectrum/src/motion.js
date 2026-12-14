export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(x,y,t)=>x+(y-x)*t
export const ease=(a,b,k,dt)=>mix(a,b,-Math.expm1(-dt*k))
export function ramp(a,b,x){
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
const bell=(x,w)=>Math.exp(-((x/w)**2))
export const plumage=Array.from({length:64},(_,i)=>({side:i%2?1:-1,index:i>>1,band:i}))

export function cycle(){
  const state={time:0,flow:0,swim:1.85,stroke:0,charge:0,age:30,descent:30,skyline:0,
    morph:0,spray:0,light:0,focus:0,surge:0,glide:0,soar:0,drop:0,quietMotion:0,arm:0,hand:0,
    passage:0,launch:0,homeTurn:0}
  let airborne=false,amplitude=0,accrued=0,quiet=0,force=0,played=false,wave=0
  function cross(){
    if(airborne&&state.age>3.2){
      airborne=false
      state.homeTurn=arc(state.passage)[4]>Math.PI-1?2*Math.PI:0
      state.descent=0
      accrued=0
    }else if(!airborne&&state.descent>3.15){
      airborne=true
      state.age=0
      state.passage=0
      state.homeTurn=0
      quiet=0
      played=accrued>.35
    }
    force=1
  }
  function step(dt,a,reduce=false){
    const s=state
    const power=.48*a.bass+.32*a.mid+.2*a.air
    const attack=a.beats[0]===0&&a.kick>.53
    accrued=power>.038?accrued+dt:Math.max(0,accrued-dt*.67)
    quiet=power<.119?quiet+dt:0
    amplitude=ease(amplitude,power,1.65,dt)
    s.age+=dt
    s.descent+=dt
    if(!airborne&&s.descent>4.58&&accrued>2.86&&
       ((attack&&(power>amplitude+.028||a.kick>.71||accrued>4.1))||
       (accrued>6.1&&power>.15&&power>amplitude+.037)||accrued>9.8))cross()
    if(airborne&&s.age>5.4&&((played&&quiet>1.26)||(s.age>10.4&&quiet>.39)||s.age>12.62))cross()
    const u=s.age,d=airborne?-1:s.descent
    const reduceBy=reduce?.26:1
    s.quietMotion=reduce?1:0
    s.time+=dt*reduceBy
    force*=Math.exp(-dt*2.6)
    s.charge=ease(s.charge,.49*a.bass+.32*a.mid+.22*a.air+.19*a.kick,6.4,dt)
    s.passage+=dt*mix(1,.931+.18*s.charge,ramp(3.3,4.7,u))
    wave=ease(wave,a.kick,7.6,dt)
    s.flow+=dt*reduceBy*(.68+.58*a.mid+.74*a.air+.58*wave)
    s.swim+=dt*reduceBy*(.88+.94*a.bass+1.18*wave+.44*force)
    s.stroke+=dt*reduceBy*(1.9+1.15*a.mid+1.28*a.bass+2.33*wave)
    s.morph=ramp(1.62,2.93,u)*(1-ramp(.81,2.18,d))
    s.skyline=ramp(1.56,2.77,u)*(1-ramp(.76,1.83,d))
    s.soar=ramp(.0,2.74,u)*(1-ramp(.1,2.92,d))
    s.focus=ramp(.0,.97,u)*(1-ramp(1.01,2.15,u))
    s.surge=bell(u-1.35,.53)*reduceBy
    s.drop=ramp(0,1.12,d)*(1-ramp(1.22,2.91,d))
    s.glide=ramp(3.03,4.47,u)*(1-ramp(.01,.86,d))
    s.launch=ramp(2.15,2.95,u)*(1-ramp(3.03,4.26,u))
    const beat=(.31+.16*s.charge)*Math.sin(s.stroke+.34)
    const delay=(.44+.16*s.charge)*Math.sin(s.stroke-.84)
    const bank=ramp(5.9,6.68,s.passage)*(1-ramp(7.2,8.24,s.passage))
    s.arm=mix(.22+.357*s.launch,.17+beat*(1-.62*bank),s.glide)-.112*s.drop
    s.hand=mix(.31+.178*s.launch,-.084+delay*(1-.67*bank)+.051*beat,s.glide)-.2*s.drop
    s.spray=Math.max(bell(u-2.26,.56),bell(d-1.41,.48))*reduceBy
    s.light=(s.spray*.8+a.kick*.17+force*.19)*reduceBy
    return s
  }
  return {state,step,cross}
}

// 云海中的连续航线。时间、位置、航向、俯仰与侧倾，转弯前先向弯心压翼。
const course=[
  [1.75, 0,.1,0, -.07,-.46,.18],
  [2.52, .02,-.07,-.56, -.035,-.51,.055],
  [3.19, -.04,.54,.153, -.151,-.528,.014],
  [3.88, -.38,.43,.03, -.51,.047,.23],
  [4.91, -1.53,.49,-.82, -.58,.36,-.35],
  [5.57, -1.87,.227,-.57, .089,.338,-.63],
  [6.19, -1.139,-.26,.604, .69,.184,-.4],
  [6.94, .394,-.11,1.791, 1.32,-.218,-.235],
  [7.58, 1.84,.223,1.093, 2.25,-.264,-.62],
  [8.53, 2.36,.797,-1.39, 3.24,-.081,-.629],
  [9.46, .88,1.12,-3.68, 4.05,.106,-.261],
  [10.31, -1.68,.584,-4.95, 4.78,.241,-.64],
  [11.35, -2.56,.118,-3.24, 5.96,-.19,-.43],
  [12.62, -.381,.36,.18, 6.73,.127,.12],
  [13.78, .38,-.62,.861, 6.42,.72,.063],
  [15.38, 0,0,0, 2*Math.PI,.12,.03]
]
function arc(t){
  let i=0
  while(i<course.length-2&&course[i+1][0]<t)i++
  const p=course[Math.max(0,i-1)],a=course[i],b=course[i+1],q=course[Math.min(course.length-1,i+2)]
  const span=b[0]-a[0],u=clamp((t-a[0])/span)
  return a.map((v,j)=>{
    const left=(b[j]-p[j])/(b[0]-p[0])
    const right=(q[j]-a[j])/(q[0]-a[0])
    return mix(v,b[j],u*u*(3-2*u))+u*(1-u)*span*mix(left,-right,u)
  })
}

export function pose(s){
  const {time:t,swim,soar,age,focus,surge,drop}=s
  const k=1-.88*s.quietMotion
  const meet=ramp(.02,1.18,age)*(1-ramp(1.57,2.92,age))*k
  const [,x,y,z,heading,tilt,bank]=arc(s.passage)
  const fly=ramp(1.93,2.79,age)*soar
  const drift=.345*Math.cos(.54*t)*k
  const underwater=(1-soar)*(1-meet)
  return {
    yaw:mix(mix(-1.04+.29*Math.sin(.46*t),-.073,meet)+s.homeTurn*(1-s.quietMotion),
      mix(heading,-.44+.23*Math.cos(t*.47),s.quietMotion),soar),
    pitch:mix(-.018+.134*Math.sin(swim-.93),tilt,soar)-.43*meet+.84*drop*k,
    roll:mix(.026+.177*Math.sin(swim*.72),bank*k,soar)+.19*surge-.26*drop*k,
    x:(-.098+.064*Math.sin(.71*swim)+drift)*underwater+x*fly*k,
    y:.046*Math.sin(swim)-soar*(.36*s.arm+.36*s.hand+.038)+.4*surge-.36*drop*k+y*fly*k+.18*underwater*k*Math.sin(.58*t),
    z:(-.28+.56*Math.sin(.54*t))*underwater+2.38*surge+z*fly*k-.17*drop*k,
    zoom:1+.14*focus*k+.025*s.charge-.091*drop+.027*s.launch
  }
}
