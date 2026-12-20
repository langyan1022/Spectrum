import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {bodyAt,danceTime,readMotion} from '../src/motion.js'

const dances=['fox','trio','fan'].map(key=>{
  const bytes=gunzipSync(readFileSync(new URL('../motion/'+key+'.gz',import.meta.url)))
  return readMotion(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
})

test('三舞均保留完整的表演长度，每个控制点都属于一条闭合曲线并带有速度',()=>{
  for(const [style,clip] of dances.entries()){
    assert.equal(clip.lanes,style===1?3:1)
    assert.ok(clip.length>=(style===2?216:15))
    for(let i=0;i<clip.count;i++){
      const {loops,points,speed}=clip.curves(i)
      assert.ok(loops.length>0)
      assert.equal(points.length,speed.length)
      assert.ok(loops.every(k=>(k>>13)<4&&(k&8191)>=3))
      assert.equal(points.length,loops.reduce((n,k)=>n+2*(k&8191),0))
    }
  }
})

test('各舞位的腰胯与承重连续，触地位置不随上身摆动，跳转后同一舞姿可复现',()=>{
  for(const clip of dances){
    const floor=bodyAt(clip,0)
    const previous=[]
    for(let i=0;i<clip.count;i++){
      const {project,bodies}=bodyAt(clip,i)
      for(const [lane,{p,weight}] of bodies.entries()){
        assert.ok(p.every(Number.isFinite))
        assert.ok(Math.abs(weight)<=1)
        assert.ok(p[1]>p[3]&&p[3]>p[5])
        assert.ok(Number.isInteger(p[15]))
        const [x,y]=project(p[4],p[5])
        const last=previous[lane]
        if(last){
          assert.ok(Math.hypot(x-last.x,y-last.y)<40,'胯部瞬移 @ '+i)
          assert.ok(Math.abs(weight-last.weight)<.44,'承重跳变 @ '+i)
          assert.ok(p[15]>=last.step&&p[15]-last.step<=1)
        }
        for(const k of [10,12]){
          const pos=project(p[k],0)
          assert.deepEqual(pos,floor.project(p[k],0))
        }
        previous[lane]={x,y,weight,step:p[15]}
      }
    }
    assert.ok(previous.every(p=>p.step>4))
    assert.deepEqual(bodyAt(clip,25.17).bodies,bodyAt(clip,25.17).bodies)
  }
})

test('换脚前后曲线切向连续，裙摆延迟不改变支撑点',()=>{
  for(const clip of dances){
    for(let j=0;j<clip.lanes;j++){
      for(let i=2;i<clip.count-2;i++){
        const pose=clip.sample(i,j)
        if(pose[15]===clip.sample(i-1,j)[15])continue
        const left=clip.sample(i-.01,j),right=clip.sample(i+.01,j)
        for(const k of [2,3,4,5,10,11,12,13]){
          assert.ok(Math.abs(left[k]-2*pose[k]+right[k])<.01)
        }
        assert.equal(right[15],pose[15])
        assert.ok(left[15]<pose[15])
      }
    }
  }
})

test('原声与随乐模式都按正序走完，手动长曲循环在星尘中衔接',()=>{
  for(const [style,clip] of dances.entries()){
    const duration=clip.length+(style===2?2.7:.058)
    let last=-1
    for(let i=0;i<=1000;i++){
      const time=duration*i/1000
      const {seconds}=danceTime(clip,style,{time,original:true,duration})
      assert.ok(seconds>last&&seconds<=clip.length)
      last=seconds
    }
    assert.ok(Math.abs(last-clip.length)<.0001)
    const t=clip.length
    const period=[.59,.51,.69][style]
    const loop=offset=>danceTime(clip,style,{time:t+offset,beat:(t+offset)/period})
    assert.ok(loop(-.005).loop<-.98&&loop(.005).loop>.98)
    if(style===2)continue
    const part={start:10,end:24,first:16,beats:Array.from({length:29},(_,i)=>10+i*.5)}
    for(let k=0;k<=28;k++){
      const {seconds}=danceTime(clip,style,{part,time:10+k*.5,beat:16+k})
      assert.ok(Math.abs(seconds-clip.length*k/28)<.0001)
    }
  }
})
