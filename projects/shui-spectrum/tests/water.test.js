import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {flight,gravity,spray} from '../src/spray.js'
import {choreography,stance,headroom,ease} from '../src/dance.js'
import {currents} from '../src/history.js'

test('水滴在触水前始终位于水面上方，速度随重力变化',()=>{
  const state=choreography().state
  for(const key of ['turn','reach','leap','flower','glide']){
    state.current={key,start:0,duration:8,genre:0}
    for(let i=0;i<3;i++){
      const pose=stance(state,i,1.74)
      for(const j of [2,7]){
        const hand=pose.hands[j]
        const velocity=pose.hands[j+1].clone().sub(hand).multiplyScalar(6)
        const path=flight(hand,velocity)
        assert.ok(path.duration>0)
        const end=path.at(path.duration,new T.Vector3())
        assert.ok(Math.abs(end.y)<1e-6)
        const t=path.duration*.5
        const mid=path.at(t,new T.Vector3())
        assert.ok(mid.y>0)
        assert.ok(Math.abs(mid.y-hand.y-t*velocity.y+.5*gravity*t*t)<1e-6)
        assert.ok(Math.abs(mid.x*2-hand.x-end.x)<1e-6)
      }
    }
  }
})

test('在独舞的腾身过程中，头顶和指尖保持在默认全屏取景范围内',()=>{
  for(const key of ['turn','reach','leap','flower','hands','glide','spin']){
    const state=choreography().state
    state.current={key,start:5,duration:8,genre:0}
    let scale=1
    for(let f=0;f<480;f++){
      state.count=5+f/60
      state.time=f/60
      const pose=stance(state,0,1.76)
      const view=.364*1.044
      const fit=headroom(state,[pose],1.76,0,.961)
      const goal=Math.min(1,fit/view)
      scale=ease(scale,goal,goal<scale?10:2.1,1/60)
      const top=new T.Vector3(0,.26,0).applyMatrix4(pose.head)
      const fingers=[2,7].map(j=>pose.hands[j].clone().addScaledVector(pose.hands[j+1],.126))
      for(const point of [top,...fingers]){
        point.applyAxisAngle(new T.Vector3(0,1,0),.117*Math.sin(.27*state.time))
        assert.ok((point.y-.961)*view*scale*5.3/(5.3-point.z)<.49,key)
      }
    }
  }
})

test('水珠触水产生涟漪，涟漪停留在原处，舞者退场后清空轨迹',()=>{
  const state=choreography().state,run=spray(425)
  const path=currents()
  let ring,contact,hit=0
  for(let i=0;i<215;i++){
    state.time=i/60
    state.count=state.time*1.4
    const p=stance(state,0,1.75)
    path.sample(p,state,1/60,i===0)
    const {ripples,droplets}=run(state,p,i===0,.61)
    if(ripples.length&&!ring){ring=ripples[0];contact=ring.pos.clone()}
    if(ring)assert.ok(ring.pos.equals(contact))
    hit=Math.max(hit,ripples.length)
    assert.ok(droplets.every(drop=>drop.pos.y>=0))
  }
  assert.ok(hit>0)
  assert.ok(path.map.image.data.every(Number.isFinite))
  const cleared=run(state,stance(state,0,1.75),true,.2)
  assert.ok(cleared.ripples.length===0&&cleared.droplets.length===0)
  path.map.dispose()
})

