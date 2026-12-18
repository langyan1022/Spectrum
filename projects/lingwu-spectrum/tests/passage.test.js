import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPassage,passageAt,originalExit} from '../src/passage.js'

const frame=1/60
const playing={paused:false,bass:.34,kick:.12}

test('重音间距改变时，聚散仍在乐段交界处连续，段内保留完整舞姿',()=>{
  for(const beats of [[.39,1.03],[.68,1.26],[.94,1.76]]){
    const duration=16
    const at=t=>passageAt(t,duration,beats,beats)
    assert.equal(at(0),1)
    assert.equal(at(duration),-1)
    assert.equal(at(duration/2),0)
    let previous=1
    for(let t=frame;t<duration;t+=frame){
      const current=at(t)
      assert.ok(current<=previous&&previous-current<.1)
      previous=current
    }
    assert.equal(passageAt(0,duration,null,beats),0)
    assert.equal(passageAt(duration,duration,beats,null),0)
  }
})

test('新舞姿延迟解码时，已散开的舞者不会闪回',()=>{
  const flow=createPassage()
  flow.step(false,-.98,playing,frame)
  for(let i=0;i<180;i++)assert.equal(flow.step(false,null,playing,frame),-1)
  assert.ok(flow.step(true,.97,playing,frame)>.95)
  for(let i=1;i<=60;i++){
    const cue=passageAt(i/60,15,[.5,1],null)
    assert.equal(flow.step(false,cue,playing,frame),cue)
  }
})

test('连续手动选舞时沿用散开的粒子，暂停保持进度，恢复后只凝聚一次',()=>{
  const flow=createPassage()
  const first=flow.step(true,0,playing,frame)
  const second=flow.step(true,0,playing,frame)
  assert.ok(first<0&&second<first&&flow.leaving)
  assert.equal(flow.step(false,0,{...playing,paused:true},frame),second)
  let crossings=0,previous=second
  for(let i=0;i<95;i++){
    const current=flow.step(false,0,playing,frame)
    if(current>0&&previous<0)crossings++
    assert.ok(Math.abs(Math.abs(previous)-Math.abs(current))<.08)
    previous=current
  }
  assert.equal(crossings,1)
  assert.equal(previous,0)
  assert.equal(flow.step(true,0,{...playing,paused:true},frame),0)
})

test('扇舞原声保留全部表演帧，片尾散开，回到片头时重新凝聚',()=>{
  const fan=JSON.parse(readFileSync(new URL('../media/fan.json',import.meta.url),'utf8'))
  const flow=createPassage()
  assert.equal(originalExit(fan,(fan.performance-1)/fan.fps,false),0)
  const closing=originalExit(fan,(fan.count-1)/fan.fps,false)
  assert.ok(closing<-.9)
  flow.step(false,closing,playing,frame)
  assert.ok(flow.step(false,0,playing,frame)>.9)
})
