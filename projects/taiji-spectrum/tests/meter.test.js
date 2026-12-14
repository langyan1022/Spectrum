import {test} from 'node:test'
import assert from 'node:assert/strict'
import {updateMeters} from '../src/meter.js'
import {circle,hexagrams} from '../src/changes.js'

test('逐个频段从安静到满格，只有本卦和对应的下卦响应',()=>{
  const signal=new Float32Array(64),levels=new Float32Array(64),octave=new Float32Array(8)
  for(const hex of hexagrams){
    signal.fill(0)
    for(const value of [0,.125,.5,.875,1,0]){
      signal[hex.band]=value
      updateMeters(signal,levels,octave,Infinity)
      assert.deepEqual(signal,levels)
      circle.forEach((tri,i)=>{
        assert.equal(octave[i]>0,value>0&&tri===hex.lower)
        assert.ok(octave[i]<=1)
      })
    }
  }
})

test('轻触双鱼时内圈和外圈先后填满，光流回到中心后恢复空心',()=>{
  const silence=new Float32Array(64),levels=new Float32Array(64),octave=new Float32Array(8)
  const first=[Infinity,Infinity]
  for(let frame=0;frame<120;frame++){
    const time=frame/60
    updateMeters(silence,levels,octave,time)
    for(const [i,ring] of [octave,levels].entries()){
      if(ring.every(v=>v>=.999))first[i]=Math.min(first[i],time)
    }
  }
  assert.ok(first[0]>0&&first[0]<first[1]&&first[1]<1)
  assert.ok([...levels,...octave].every(v=>v===0))
})
