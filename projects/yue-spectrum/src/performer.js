import * as T from 'three'
import {clamp,mix,ramp,tau} from './dance.js'
import {shader,seeds} from './light.js'
import {sampler} from './fields.js'
import portrait from './portrait.glsl?raw'
import stream from './ribbons.vert?raw'
import fleck from './fleck.frag?raw'
import {effects,palettes,tide} from './effects.js'
import fabric from './fabric.glsl?raw'
import lace from './lace.frag?raw'

const poolVertex=`
in vec3 position;
out vec2 loc;
uniform vec3 contact;
void main(){
  loc=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(contact.x+loc.x,.006,contact.z+loc.y,1.);
}`

function form(s,i,span,fast){
  const side=[0,-1,1][i],enter=side===1?.58:0
  const visible=side?ramp(.05+enter,2.42+enter,s.age)*(1-ramp(21.2+enter,24.1+enter,s.age))*clamp(s.trio*2.3):1
  const a=s.orbit+side*tau/3
  const orbit=s.trio*(1-s.quietMotion)*(fast?.105:1.)
  const x=mix(side*span*.909,span*Math.sin(a),orbit)+side*(1-visible)*.39
  const z=mix(side?-.94:.0,1.08*Math.cos(a)-.65,orbit)
  const depth=(1-s.trio)*(.119*Math.sin(.78*s.time)+.064*s.push)*(1-s.quietMotion)
  const canon=side?(side===1?1:.54)*(1-ramp(.33,.79,s.groove)):0
  return {x,z:z+depth,visible,lag:canon*(fast?3:9)}
}

// 同一只手的相邻采样构成一条披帛。快歌缩短余迹，留下双腿之间的空间。
function ribbons(){
  const data=new Float32Array(4*64*4)
  const map=new T.DataTexture(data,64,4,T.RGBAFormat,T.FloatType)
  const directions=[-1,1,-1,1]
  const anchors=Array.from({length:4},()=>new T.Vector3())
  const chains=anchors.map(()=>Array.from({length:64},()=>new T.Vector3()))
  let elapsed=0
  function update(hands,waist,s,dt,fresh,rapid,trio){
    anchors[0].copy(hands[0]);anchors[1].copy(hands[1])
    anchors[2].copy(waist);anchors[3].copy(waist)
    const drift=tide&&!rapid
    const spread=hands[1].x-hands[0].x
    // 固定步长让水阻与帧率无关，每一节绸子先跟随前一节，再被流体带动。
    elapsed+=dt*(s.quietMotion?.24:1)
    const steps=Math.floor(elapsed*120)
    elapsed-=steps/120
    for(let lane=0;lane<4;lane++){
      const side=lane%2?1:-1,lower=lane>=2
      if(lower&&!drift)continue
      const hand=anchors[lane],nodes=chains[lane]
      if(fresh)for(const p of nodes)p.copy(hand)
      if(!lower&&Math.abs(spread)>.13){
        const goal=Math.sign(spread)*side
        directions[lane]=fresh?goal:mix(directions[lane],goal,1-Math.exp(-dt*6.2))
      }
      nodes[0].copy(hand)
      const drag=rapid?.71:lower?.288:drift?.365:.47
      for(let n=0;n<steps;n++)for(let j=63;j>0;j--)nodes[j].lerp(nodes[j-1],drag)
      const span=(rapid?.61:lower?1.22:1.72)*(1-.42*trio)
      for(let j=0;j<64;j++){
        const t=j/63,o=lane*256+j*4,p=nodes[j]
        const ease=t*(1.43-.43*t),wave=ramp(0,.46,t)
        const turn=t*(lower?5.3:7.45)-s.flow*(lower?.86:drift?1.12:1.62)+lane*1.82
        const lift=lower?-.39+.24*Math.sin(turn):drift?.24:-.19
        const amp=lower?.19:rapid?.085:drift?.33:.288
        const sideWind=.093*Math.cos(turn*1.3)
        data[o]=p.x+directions[lane]*(span*ease+wave*sideWind)
        data[o+1]=p.y+wave*(amp*Math.sin(turn)+.057*Math.sin(1.7*turn)+t*lift)
        data[o+2]=p.z+wave*(.38*Math.cos(turn)-.08)
      }
    }
    map.needsUpdate=true
  }
  return {map,update}
}

export function performer(parent,U,index,lite,clips){
  const group=new T.Group(),bank=sampler(clips),silk=ribbons()
  parent.add(group)
  const [color,line]=palettes[index]
  const hue=new T.Vector3(...color),trim=new T.Vector3(...line)
  const center=new T.Vector3(),contact=new T.Vector3()
  const density=(index?.66:1)*(lite?.61:1)
  const u={...U,...bank.u,center:{value:center},contact:{value:contact},partner:{value:Number(index>0)},
    hue:{value:hue},trim:{value:trim},tint:{value:hue},pearl:{value:trim},ribbon:{value:silk.map},
    weight:{value:(index?.79:1)/Math.sqrt(density)},variant:{value:[.5,.045,.956][index]},
    tide:{value:tide},crown:{value:new T.Vector2()}}
  for(const key of ['reach','scatter','modern','mirror','visible','leap','force','confluence'])u[key]={value:0}
  function add(object,layer=0){
    object.layers.set(layer)
    object.frustumCulled=false
    group.add(object)
  }
  function points(n,source,frag=fleck,layer=0){
    const geo=seeds(Math.round(n*density),7933+143*index+n)
    add(new T.Points(geo,shader(source,frag,u)),layer)
  }
  const draw=effects({u,add,points,portrait,poolVertex,index})
  points(23000,stream)
  const cloth=new T.PlaneGeometry(1,1,lite?96:168,13)
  const bands=[]
  for(let lane=0;lane<(tide?4:2);lane++){
    const mesh=new T.Mesh(cloth,shader(fabric,lace,{...u,lane:{value:lane}}))
    bands.push(mesh)
    add(mesh)
  }
  let old=-1
  const palms=[new T.Vector3(),new T.Vector3()],waist=new T.Vector3()
  return (dt,s,cue,span)=>{
    const {clip,rapid,frame,scatter,turn}=cue
    const pose=form(s,index,span,rapid)
    group.visible=pose.visible>.001
    if(!group.visible){old=-1;return}
    const fresh=old!==clip*10+turn
    old=clip*10+turn
    const read=bank.sample(clip,frame-pose.lag)
    const mirror=index===2?-1:1
    const reach=clip===0?2.21:clip===4?2.23:clip===6?2.16:clip===7?2.29:2.32
    const afloat=tide&&!rapid?.046+.042*Math.sin(s.flow*1.82):0
    center.set(pose.x,afloat,pose.z)
    u.crown.value.set(read(6),read(7))
    u.visible.value=pose.visible
    u.reach.value=reach
    u.mirror.value=mirror
    u.modern.value=Number(rapid)
    u.scatter.value=scatter
    u.force.value=clamp(.38*s.accent+.29*s.bloom+.31*s.energy+.24*s.flash)
    u.confluence.value=1-scatter
    for(let i=0;i<2;i++){
      const n=i*3
      const x=clamp(read(n),read(16)+.044,read(17)-.044)
      palms[i].set((x-.5+read(15))*reach*mirror,(.966-read(n+1))*reach,read(n+2)*reach*.31).add(center)
    }
    const pressed=(read(12)-.5+read(15))*reach*mirror+pose.x
    contact.set(fresh?pressed:mix(contact.x,pressed,-Math.expm1(-dt*13)),0,pose.z)
    u.leap.value=clamp((.96-read(13))*reach,0,.4)
    waist.set((read(9)-.5+read(15))*reach*mirror,(.966-read(10))*reach,0).add(center)
    const calm=!rapid&&pose.visible>.008&&clip!==4
    bands.forEach((b,i)=>b.visible=calm&&(i<2||!index))
    silk.update(palms,waist,s,dt,fresh,rapid,s.trio)
    draw?.(s,{palms,visible:pose.visible*(1-scatter),contact},fresh)
  }
}
