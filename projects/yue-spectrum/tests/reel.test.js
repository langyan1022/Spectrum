import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {calm,quick,street,frameAt} from '../src/reel.js'

const names=['sleeve','skirt','cross','bounce','fan','spin','leap','kemusan','street','studio']
for(const [name,program,minBeats] of [['古典舞',calm,136],['科目三',quick,134],['街舞',street,135]]){
  test(name+'的连续舞序覆盖内置乐曲，每一段都取自未播过的帧',()=>{
    const seen=new Set()
    let duration=0
    for(const phrase of program){
      const f=phrase.frames
      for(let i=f[0];i<=f.at(-1);i++){
        const id=phrase.clip+'_'+i
        assert.ok(!seen.has(id),id)
        seen.add(id)
      }
      let last=f[0]-.001
      for(let j=0;j<=phrase.length*120;j++){
        const t=frameAt(phrase,j/120)
        assert.ok(t>last&&t-last<.35)
        last=t
        if(j%(phrase.step*120)===0)assert.ok(Math.abs(f[j/(phrase.step*120)]-t)<1e-5)
      }
      duration+=phrase.length
    }
    assert.ok(duration>=minBeats)
  })
}

for(const [id,name] of names.entries()){
  test(name+' 的帧数、光流、手腕和着地位置有效',()=>{
    const bytes=gunzipSync(readFileSync(new URL('../motion/'+name+'.bin.gz',import.meta.url)))
    const [length,fps,n,q,marks]=new Float32Array(bytes.buffer,bytes.byteOffset,5)
    const stride=n*n+4*q*q
    assert.ok(fps>=12&&n>=240&&q>=60)
    assert.equal(bytes.byteLength,20+length*(stride+12*marks))
    const track=new Float32Array(bytes.buffer,bytes.byteOffset+20+length*stride,length*marks*3)
    assert.ok(track.every(Number.isFinite))
    const parts=[...calm,...quick,...street].filter(phrase=>phrase.clip===id)
    assert.ok(parts.length>0)
    let movement=0
    for(const part of parts){
      assert.ok(part.frames.at(-1)<length-1)
      for(let k=part.frames[0];k<=part.frames.at(-1);k++){
        const base=k*marks*3,at=k*stride+20
        for(const offset of [0,1,3,4,12,13]){
          const x=track[base+offset]
          assert.ok(x>=0&&x<=1,name+' '+k+' '+x)
        }
        assert.ok(bytes.subarray(at,at+n*n).some(d=>d>50),'轮廓丢失 '+k)
        if(bytes.subarray(at+n*n,at+stride).some((v,i)=>i%4<2&&Math.abs(v-128)>2))movement++
      }
    }
    assert.ok(movement>length*.57)
  })
}

test('科目三从头到尾保持同一舞者，完整舞序独立于街舞',()=>{
  assert.equal(quick.length,1)
  const [{clip,length,frames}]=quick
  assert.equal(names[clip],'kemusan')
  assert.ok(!street.some(p=>p.clip===clip))
  const bytes=gunzipSync(readFileSync(new URL('../motion/kemusan.bin.gz',import.meta.url)))
  const [count,rate]=new Float32Array(bytes.buffer,bytes.byteOffset,2)
  assert.ok(frames[0]===0&&frames.at(-1)>=count-2)
  assert.ok(Math.abs(frames.at(-1)/rate-length*60/134)<.02)
})
