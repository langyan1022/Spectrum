import test from 'node:test'
import assert from 'node:assert/strict'
import {choreography,stance} from '../src/dance.js'
import clips from '../motion/phrases.json' with {type:'json'}

test('各段真人动捕的双臂与双腿保持长度，双脚保持在水面上方',()=>{
  const state=choreography().state
  for(const key of Object.keys(clips)){
    state.current={key,start:0,duration:8,genre:0}
    for(let j=0;j<=240;j++){
      state.count=j/24
      for(let i=0;i<3;i++){
        const {hands,feet,head,chest}=stance(state,i,1.81)
        assert.ok(head.elements.concat(chest.elements).every(Number.isFinite))
        for(const n of [0,5]){
          assert.ok(Math.abs(hands[n].distanceTo(hands[n+1])-.282)<1e-6)
          assert.ok(Math.abs(hands[n+1].distanceTo(hands[n+2])-.26)<1e-6)
          assert.ok(Math.abs(hands[n+3].dot(hands[n+4]))<1e-5)
        }
        for(const n of [0,4]){
          assert.ok(Math.abs(feet[n].distanceTo(feet[n+1])-.431)<1e-6)
          assert.ok(Math.abs(feet[n+1].distanceTo(feet[n+2])-.422)<1e-6)
          assert.ok(feet[n+2].y>.0279&&feet[n+3].y>.0279)
        }
      }
    }
  }
})

test('换舞步和转身时，两个动作之间保留连续的手势',()=>{
  const state=choreography().state
  const list=Object.keys(clips)
  for(let j=0;j<list.length;j++){
    state.current={key:list[j],start:8,duration:8}
    state.previous={key:list.at(j-1),start:0,duration:8}
    for(let i=0;i<3;i++){
      let last
      for(let k=0;k<200;k++){
        state.count=7.96+k/90
        const pose=stance(state,i,1.81)
        if(last)for(const hand of [2,7]){
          assert.ok(pose.hands[hand].distanceTo(last.hands[hand])<.16,state.current.key)
        }
        last=pose
      }
    }
  }
})

test('三人的队形覆盖前景和远景，换位时保持间距',()=>{
  const state=choreography().state
  state.age=11
  state.trio=1
  for(let i=0;i<3;i++){
    let near=-Infinity,far=Infinity
    for(let j=0;j<=100;j++){
      state.orbit=j/100*2*Math.PI
      const pose=stance(state,i,1.81)
      const other=stance(state,(i+1)%3,1.81)
      assert.ok(Math.hypot(pose.x-other.x,pose.z-other.z)>1.15)
      near=Math.max(near,pose.z)
      far=Math.min(far,pose.z)
    }
    assert.ok(near-far>1.88)
  }
})
