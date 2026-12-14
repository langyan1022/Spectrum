import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

for(const name of ['fan','turn','flight']){
  test(name+' 包含连续的轮廓、腕部轨迹与光流',()=>{
    const z=readFileSync(new URL('../motion/'+name+'.bin.gz',import.meta.url))
    const bytes=gunzipSync(z)
    const [n,fps,size,q,channels]=new Float32Array(bytes.buffer,bytes.byteOffset,5)
    assert.ok(n>300&&fps>20)
    const pose=new Float32Array(bytes.buffer,bytes.byteOffset+20,12*n)
    assert.ok(pose.every(Number.isFinite))
    const area=size*size*channels,stride=area+q*q*3
    const data=bytes.subarray(20+pose.byteLength)
    assert.equal(data.length,n*stride)
    assert.equal(channels,name==='fan'?2:1)
    let moves=0,silks=0,flow=0
    for(let f=0;f<n;f++){
      const i=f*stride,j=f*12
      if(f){
        for(const k of [j,j+3]){
          const d=Math.hypot(pose[k]-pose[k-12],pose[k+1]-pose[k-11])
          assert.ok(d<.18,'相邻帧腕部位移超出范围 '+f)
          moves+=d
        }
      }
      let pixels=0
      for(let k=i;k<i+area;k+=channels){
        if(data[k]>40)pixels++
        if(channels===2&&data[k+1]>40)silks++
      }
      assert.ok(pixels>600,'人物轮廓不完整 '+f)
      const block=data.subarray(i+area,i+area+2*q*q)
      if(block.some(x=>x!==128))flow++
    }
    assert.ok(moves>3)
    assert.ok(flow>n*.92)
    if(channels===2)assert.ok(silks>n*1100)
  })
}
