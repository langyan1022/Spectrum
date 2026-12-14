import * as T from 'three'
import {clamp,ease,mix} from './dance.js'

// 每秒记录 60 次关节位置和出水速度。两帧之间的运动按经过的时间插值。
const period=1/60,columns=23,rows=100,stride=columns*4
export function currents(){
  const data=new Float32Array(stride*rows)
  const map=new T.DataTexture(data,columns,rows,T.RGBAFormat,T.FloatType)
  const prev=new Float32Array(stride),now=new Float32Array(stride)
  const velocities=[new T.Vector3(),new T.Vector3()]
  let accumulated=0,handSpeed=0
  function sample(p,s,dt,fresh=false){
    const positions=[new T.Vector3().setFromMatrixPosition(p.hip),
      new T.Vector3(0,.36,0).applyMatrix4(p.chest),new T.Vector3().setFromMatrixPosition(p.head),
      new T.Vector3(0,.139,0).applyMatrix4(p.head)]
    for(const i of [0,5]){
      const hand=p.hands[i+2].clone().addScaledVector(p.hands[i+3],.126)
      positions.push(p.hands[i],p.hands[i+1],p.hands[i+2],hand)
    }
    positions.push(...p.feet)
    positions.forEach((pt,i)=>pt.toArray(now,4*i))
    let speed=0
    for(const i of [0,1]){
      const n=7+i*4
      const velocity=velocities[i]
      if(fresh)velocity.set(0,0,0)
      else{
        const last=new T.Vector3().fromArray(prev,n*4)
        velocity.lerp(positions[n].clone().sub(last).multiplyScalar(1/dt).clampLength(0,5),1-Math.exp(-9*dt))
      }
      speed+=velocity.length()*.204
      velocity.toArray(now,(20+i)*4)
    }
    handSpeed=ease(handSpeed,clamp(speed),12,dt)
    now[88]=s.accent
    now[89]=p.trail
    now[90]=s.flow
    now[91]=s.energy
    if(fresh){
      accumulated=0
      for(let n=0;n<rows;n++)data.set(now,n*stride)
    }else{
      accumulated+=dt
      while(accumulated>=period){
        accumulated-=period
        data.copyWithin(2*stride,stride,data.length-stride)
        for(let i=0;i<stride;i++)data[stride+i]=mix(prev[i],now[i],clamp(1-accumulated/dt))
      }
      data.set(now)
    }
    prev.set(now)
    map.needsUpdate=true
    return {handSpeed,fraction:accumulated/period}
  }
  return {map,sample}
}
