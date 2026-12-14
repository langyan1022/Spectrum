import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {indexAt,orbit} from '../src/orbit.js'

const tau=2*Math.PI
const diff=(x,y)=>Math.atan2(Math.sin(x-y),Math.cos(x-y))

test('安静时两圈反向慢转，轻触双鱼后两圈依次达到最高转速',()=>{
  for(const fps of [30,60,144]){
    const {angles,advance,guaPose,hexPose,spread}=orbit()
    const dt=1/fps, peak=[0,0,0], at=[0,0,0]
    const widest=[1,1,1],when=[0,0,0]
    const rest={bass:0,mid:0,kick:0,air:0}
    for(let frame=0;frame<9*fps;frame++){
      const t=frame*dt
      const previous={...angles}
      const tap=t>=1?Math.exp(-(t-1)*2.65):0
      advance(dt,rest,tap,1,t-1,Number(t>=1))
      const factor=[spread.z,spread.x,spread.y]
      const velocity=['core','gua','hex'].map(key=>diff(angles[key],previous[key])/dt)
      assert.ok(velocity[0]<0 && velocity[1]>0 && velocity[2]<0)
      for(let i=0;i<3;i++){
        if(factor[i]>widest[i]){
          widest[i]=factor[i]
          when[i]=t
        }
        if(Math.abs(velocity[i])>peak[i]){
          peak[i]=Math.abs(velocity[i])
          at[i]=t
        }
      }
      if(t>8)assert.ok(velocity[1]<.08&&-velocity[2]<.05)
      assert.ok(guaPose.determinant()>.94&&hexPose.determinant()>.94)
    }
    assert.ok(peak[1]>.2 && peak[2]>.11)
    assert.ok(at[0]<at[1] && at[1]<at[2],JSON.stringify({fps,peak,at}))
    assert.ok(when[0]<when[1] && when[1]<when[2])
    assert.ok(widest.every(value=>value>1&&value<1.1))
    assert.ok(spread.toArray().every(value=>Math.abs(1-value)<1e-6))
  }
})

test('正反旋转跨越整圈，靠近每一卦两边仍能读到本卦',()=>{
  const {advance,guaPose,hexPose}=orbit()
  const v=new Vector3()
  for(let frame=0;frame<12600;frame++){
    advance(1/60,{bass:0,mid:0,kick:0,air:0},0,1,(frame/60)%3,1)
    if(frame%37)continue
    for(const [count,pose] of [[8,guaPose],[64,hexPose]]){
      for(let k=0;k<count;k++){
        for(const delta of [-.48,0,.48]){
          const angle=(k+delta-(count===8?0:3.5))*tau/count
          v.set(Math.sin(angle),Math.cos(angle),0).applyMatrix3(pose)
          assert.equal(indexAt(v.x,v.y,pose,count),k)
        }
      }
    }
  }
})
