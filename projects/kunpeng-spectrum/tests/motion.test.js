import assert from 'node:assert/strict'
import test from 'node:test'
import {cycle,pose,plumage} from '../src/motion.js'

const silence={bass:0,mid:0,air:0,kick:0,beats:[6,6,6,6]}

test('展翼后穿越左右两侧，掠过近景再飞向远山，支持在转弯途中回潜',()=>{
  for(const fps of [30,60,144]){
    for(const dive of [5.9,7.7,10.3,12.7]){
      const flight=cycle()
      const dt=1/fps
      flight.cross()
      const route=[]
      let prior=pose(flight.state)
      for(let n=0;n<fps*16;n++){
        if(n===Math.round(fps*dive))flight.cross()
        const state=flight.step(dt,silence)
        const now=pose(state)
        const speed=Math.hypot(now.x-prior.x,now.y-prior.y,now.z-prior.z)*fps
        assert.ok(speed<6.1)
        assert.ok(Math.abs(now.yaw-prior.yaw)*fps<4.5)
        if(state.morph>.99)route.push(now)
        prior=now
      }
      assert.equal(flight.state.morph,0)
      if(dive>12){
        const left=route.findIndex(p=>p.x< -1.4)
        const near=route.findIndex(p=>p.z>1.4&&p.x>0)
        const right=route.findIndex(p=>p.x>2)
        const far=route.findIndex(p=>p.z< -4)
        assert.ok(left>=0&&near>left&&right>near&&far>right)
      }
    }
  }
})

test('左右各有 32 根主翎，64 个频段各自控制一根主翎',()=>{
  assert.deepEqual(plumage.map(x=>x.band),Array.from({length:64},(_,i)=>i))
  for(const side of [-1,1]){
    const indices=plumage.filter(x=>x.side===side).map(x=>x.index)
    assert.deepEqual(indices,Array.from({length:32},(_,i)=>i))
  }
})

test('静音时在水中游动，手动破海、展开和回潜在不同刷新率下均连续',()=>{
  for(const fps of [30,60,144]){
    const flight=cycle()
    const dt=1/fps
    for(let i=0;i<fps*16;i++)flight.step(dt,silence)
    assert.equal(flight.state.morph,0)
    let last=pose(flight.state)
    for(let cycle=0;cycle<3;cycle++){
      flight.cross()
      let phase=0
      for(let i=0;i<fps*11;i++){
        if(i===fps)flight.cross()
        if(i===fps*6)flight.cross()
        const s=flight.step(dt,silence)
        const camera=pose(s)
        assert.ok(Object.values(camera).every(Number.isFinite))
        assert.ok(Math.abs(s.morph-phase)<1.4*dt)
        if(i>fps*3.1&&i<fps*6){
          assert.equal(s.skyline,1)
          assert.equal(s.morph,1)
        }
        if(i>fps*9){
          assert.equal(s.morph,0)
          assert.equal(s.skyline,0)
        }
        assert.ok(Math.abs(last.z-camera.z)<5*dt)
        phase=s.morph
        last=camera
      }
    }
  }
})

test('减弱动态效果后仍可化鹏，近景移动的距离缩短',()=>{
  const a=cycle(),b=cycle()
  a.cross()
  b.cross()
  let depth=0,softDepth=0
  for(let j=0;j<360;j++){
    depth=Math.max(depth,pose(a.step(1/60,silence)).z)
    softDepth=Math.max(softDepth,pose(b.step(1/60,silence,true)).z)
  }
  assert.ok(depth>2.1&&softDepth<depth*.4)
  assert.equal(b.state.morph,1)
  assert.ok(b.state.swim<a.state.swim)
})
