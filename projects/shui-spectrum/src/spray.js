import * as T from 'three'
import {clamp} from './dance.js'

export const gravity=3.95
export function flight(start,velocity){
  const duration=(velocity.y+Math.sqrt(velocity.y**2+2*gravity*Math.max(start.y,0)))/gravity
  const at=(t,out)=>{out.copy(start).addScaledVector(velocity,t);out.y-=gravity*t*t*.5;return out}
  return {duration,at}
}

// 每一颗水珠只在离开掌心时继承手速。触水后的涟漪保留在接触点。
export function spray(seed){
  let lastTime=0,fraction=0
  const droplets=[],ripples=[]
  const last=[new T.Vector3(),new T.Vector3()]
  const velocity=[new T.Vector3(),new T.Vector3()]
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  function update(s,p,fresh,force){
    const dt=fresh?0:s.time-lastTime
    lastTime=s.time
    if(fresh){droplets.length=ripples.length=0;fraction=0}
    fraction+=dt*(31+62*force+44*s.flash)
    const n=Math.floor(fraction)
    fraction-=n
    for(let i=0;i<2;i++){
      const side=i?1:-1
      const hand=p.palms[i]
      if(fresh)velocity[i].set(0,0,0)
      else if(dt>0)velocity[i].lerp(hand.clone().sub(last[i]).multiplyScalar(1/dt).clampLength(0,4),1-Math.exp(-10*dt))
      if(p.visible>.83&&s.time>1.1)for(let b=0;b<n;b++){
        const begin=hand.clone().lerp(last[i],random())
        const direction=new T.Vector3(side*(.48+1.02*random()),.27+1.01*random(),1.56*random()-.74)
        direction.multiplyScalar(.76+.49*force)
        direction.addScaledVector(velocity[i],.21+.27*random())
        const path=flight(begin,direction)
        const diameter=.006+.021*random()**3
        droplets.push({path,diameter,age:0,pos:begin.clone(),warm:random()>.81})
      }
      last[i].copy(hand)
    }
    if(s.meter?.beat&&p.visible>.83&&!fresh){
      const kick=.35+force*.64
      for(let j=0;j<38;j++){
        const theta=Math.PI*2*random(),radius=kick*(.31+random())
        const v=new T.Vector3(Math.cos(theta)*radius,kick*(.17+random()),Math.sin(theta)*radius)
        const pos=p.contact.clone()
        pos.y=.012
        droplets.push({path:flight(pos.clone(),v),diameter:.005+.014*random(),age:0,pos,warm:random()>.92})
      }
    }
    for(let i=ripples.length-1;i>=0;i--){
      const r=ripples[i]
      r.age+=dt
      if(r.age>.744)ripples.splice(i,1)
    }
    for(let i=droplets.length-1;i>=0;i--){
      const drop=droplets[i]
      drop.age+=dt
      const hit=drop.age>=drop.path.duration
      drop.path.at(Math.min(drop.age,drop.path.duration),drop.pos)
      if(hit){
        if(drop.diameter>.009&&ripples.length<104){
          ripples.push({pos:drop.pos,age:drop.age-drop.path.duration,power:clamp(drop.diameter*39)})
        }
        droplets.splice(i,1)
      }
    }
    return {droplets,ripples}
  }
  return update
}
