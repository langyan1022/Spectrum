import test from 'node:test'
import assert from 'node:assert/strict'
import {poseAt,silhouette} from '../src/kinematics.js'
import {beatWindow} from '../src/phrases.js'
import {score,sampleRate} from '../src/music.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const performers=[[0,0],[1,-1],[1,0],[1,1],[2,0]]

test('长段换步和回身保持肢体长度、支撑脚位置和手势连续',()=>{
  for(const [style,slot] of performers){
    let last
    for(let i=0;i<=9600;i++){
      const pose=poseAt(style,slot,i/40)
      const stance=pose.legs[pose.support===1?1:0]
      if(last&&last.step===pose.step){
        const planted=last.legs[pose.support===1?1:0]
        assert.ok(distance(planted.toe,stance.toe)<.001)
        assert.ok(distance(planted.ankle,stance.ankle)<.001)
      }
      for(const [j,limb] of pose.arms.entries()){
        assert.ok(Math.abs(distance(limb.root,limb.elbow)-172)<.001)
        assert.ok(Math.abs(distance(limb.elbow,limb.wrist)-154)<.001)
        if(last){
          assert.ok(distance(last.arms[j].elbow,limb.elbow)<46)
          assert.ok(distance(last.arms[j].point,limb.point)<68)
        }
      }
      for(const leg of pose.legs){
        assert.ok(Math.abs(distance(leg.hip,leg.knee)-256)<.001)
        assert.ok(Math.abs(distance(leg.ankle,leg.knee)-250)<.001)
      }
      if(last)assert.ok(distance(pose.head,last.head)<24)
      if(i%4===0){
        const projected=silhouette(pose)
        if(style===2)assert.ok(projected.arms[1].palm.y+232*pose.scale<1310)
        for(const arm of projected.arms)assert.ok(arm.point.y<1310)
      }
      last=pose
    }
  }
})

test('脚尖离地晚于提踵，先着地再放下脚跟，支撑侧的鞋底不穿过水面',()=>{
  for(const [style,slot] of performers){
    // 群舞错拍，首帧可能在半步中。只对完整的一步检查先后顺序。
    let current=poseAt(style,slot,0).step,phase=null,complete=0
    for(let i=1;i<1600;i++){
      const p=poseAt(style,slot,i/32)
      if(current!==p.step){
        if(phase!==null){
          assert.equal(phase,3)
          complete++
        }
        current=p.step
        phase=0
      }
      const [stance,free]=p.support<0?p.legs:[p.legs[1],p.legs[0]]
      for(const point of ['toe','ball','heel']){
        assert.ok(Math.abs(stance[point].y)<.001)
        assert.ok(free[point].y>=-.001)
      }
      if(phase===null)continue
      if(free.toe.y<.001&&free.heel.y>4)phase=phase<2?1:3
      if(free.toe.y>3){
        assert.ok((phase===1||phase===2)&&free.heel.y>free.toe.y)
        phase=2
      }
    }
    assert.ok(complete>=18)
  }
})

test('跨步、镜像和乐句循环时，换脚前后骨盆、头和鞋尖的位置连续',()=>{
  for(const style of [0,1,2]){
    const lengths=new Set()
    let t=0
    while(t<202){
      const {step}=beatWindow(style,t)
      const time=step(0).time
      const a=poseAt(style,0,time-.00001),b=poseAt(style,0,time+.00001)
      assert.equal(a.support,-b.support)
      assert.ok(distance(a.center,b.center)<.04)
      assert.ok(distance(a.head,b.head)<.04)
      for(const j of [0,1]){
        assert.ok(distance(a.legs[j].toe,b.legs[j].toe)<.01)
        assert.ok(distance(a.arms[j].wrist,b.arms[j].wrist)<.08)
      }
      assert.ok(step(1).time>t)
      lengths.add(Math.round((step(1).time-time)*4))
      t=step(1).time+.0001
    }
    assert.ok(lengths.size>=5)
  }
})

test('各舞句有变化，群舞错拍，任意位置都可直接重算',()=>{
  for(const [style,slot] of performers){
    const initial=poseAt(style,slot,1.925)
    for(const beats of [4,8,16,32,64]){
      const later=poseAt(style,slot,1.925+beats)
      assert.ok(distance(initial.arms[0].point,later.arms[0].point)>24)
    }
    assert.deepEqual(initial,poseAt(style,slot,1.925))
  }
  const group=[-1,0,1].map(slot=>poseAt(1,slot,23))
  assert.ok(group[0].t>group[1].t&&group[1].t>group[2].t)
})

test('音乐拍点覆盖全曲，弱起和变速后的拍号连续',()=>{
  const samples=new Float32Array(sampleRate*42)
  for(let t=1.1;t<42;t+=t<20?.64:.448){
    const start=Math.round(t*sampleRate)
    for(let i=0;i<1450;i++)samples[start+i]=Math.sin(.055*i)*Math.exp(-.003*i)
  }
  const plan=score(samples)
  let end=0,count=0
  for(const {beats,start,first,end:until} of plan){
    assert.equal(start,end)
    assert.equal(beats[0],start)
    assert.ok(beats.at(-1)>=until)
    assert.ok(Math.abs(first-count)<.0001)
    for(let i=1;i<beats.length;i++){
      const gap=beats[i]-beats[i-1]
      assert.ok(gap>.23&&gap<1.2)
    }
    count+=beats.length-1-(beats.at(-1)-until)/(beats.at(-1)-beats.at(-2))
    end=until
  }
  assert.equal(end,samples.length/sampleRate)
})
