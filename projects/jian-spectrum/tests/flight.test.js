import test from 'node:test'
import assert from 'node:assert/strict'
import {choreography,locate,voices,eyeZ,leadPose} from '../src/flight.js'

const silence={bass:0,mid:0,air:0,kick:0,beats:[6,6,6,6]}
const levels=new Float32Array(64)
const buffer=()=>new Float32Array(64*4)

test('主剑从正面接近，剑尖在越过镜头前居中，越过以后离开视野',()=>{
  for(const tall of [1,1.35]){
    const motion=choreography()
    motion.summon()
    let seconds=0,passed=false
    for(let n=0;n<6*120;n++){
      const s=motion.update(1/120,silence)
      const p=leadPose(s,tall)
      const tipZ=p.z-.96*p.length*Math.sin(p.tilt)
      const tipY=p.y-.96*p.length*Math.cos(p.tilt)
      const depth=1-tipZ/eyeZ
      if(depth>0&&depth<.17&&p.visible&&Math.abs(tipY/depth)<.5*tall){
        assert.ok(Math.abs(p.yaw)+Math.abs(p.roll)<.001)
        seconds+=1/120
      }
      if(tipZ>=eyeZ&&p.visible){
        assert.ok(tipY<-.12)
        passed=true
      }
      if(s.age>4.8)assert.ok(p.visible&&Math.abs(p.z)<.01)
    }
    assert.ok(seconds>.45&&passed)
  }
})

test('低音重拍唤起的剑阵等候后续重拍，也能在长音下独立完成齐发',()=>{
  const attack={bass:1,kick:1,mid:.5,air:.1,beats:[0,6,6,6]}
  function form(){
    const m=choreography()
    for(let n=0;n<310;n++)m.update(.01,{...silence,bass:.2,mid:.4})
    m.update(.01,attack)
    for(let n=0;n<88;n++)m.update(.01,silence)
    assert.ok(m.state.focus>.98&&m.state.flight<.01)
    return m
  }
  const m=form(),sustained=form()
  m.update(.01,attack)
  for(let n=0;n<19;n++){
    m.update(.01,silence)
    sustained.update(.01,silence)
  }
  assert.ok(m.state.flight>.3&&sustained.state.flight<.01)
  for(let n=0;n<70;n++)sustained.update(.01,silence)
  assert.ok(sustained.state.flight>.9)
})

test('每个频段对应一道剑影，相邻频段分居两边',()=>{
  const ordered=voices.toSorted((x,y)=>x.band-y.band)
  assert.deepEqual(ordered.map(x=>x.band),Array.from({length:64},(_,i)=>i))
  for(let i=0;i<64;i+=2)assert.equal(ordered[i].side,-ordered[i+1].side)
  const anchor=buffer(),axis=buffer(),across=buffer()
  const state=choreography().state
  for(let band=0;band<64;band++){
    const spectrum=new Float32Array(64)
    spectrum[band]=.75
    voices.forEach((v,i)=>{
      locate(i,state,spectrum,1,anchor,axis,across)
      assert.equal(anchor[i*4+3],v.band===band?.75:0)
    })
  }
})

test('静音时保持缓慢运动，降低动态效果时关闭飞掠',()=>{
  const motion=choreography()
  for(let f=0;f<360;f++)motion.update(1/30,silence)
  assert.ok(motion.state.time>11&&motion.state.spin>0)
  assert.equal(motion.state.flight,0)
  motion.update(.01,silence,true)
  motion.summon()
  for(let f=0;f<180;f++)assert.equal(motion.update(1/30,silence,true).flight,0)
})

test('各帧率下的会合、掠过、盘旋、归位保持连续，重复操作不会中断轨迹',()=>{
  for(const fps of [30,60,144]){
    const motion=choreography()
    const a=buffer(),axis=buffer(),across=buffer(),prior=buffer()
    let nearest=0,fastest=0,initial=0,minimum=Infinity,last=0,complete=false
    for(let frame=0;frame<fps*7;frame++){
      if(frame===1||frame===fps*2)motion.summon()
      const state=motion.update(1/fps,silence)
      let size=0
      for(let i=0;i<64;i++){
        locate(i,state,levels,fps===30?.62:1,a,axis,across)
        const k=i*4
        size+=Math.hypot(a[k],a[k+1])
        nearest=Math.max(nearest,a[k+2])
        const dot=axis[k]*across[k]+axis[k+1]*across[k+1]+axis[k+2]*across[k+2]
        assert.ok(Math.abs(dot)<1e-6)
        assert.ok(Math.hypot(axis[k],axis[k+1],axis[k+2])>.1)
        if(frame>0)fastest=Math.max(fastest,fps*Math.hypot(a[k]-prior[k],a[k+1]-prior[k+1],a[k+2]-prior[k+2]))
      }
      if(frame===0)initial=size
      if(state.focus>.9)minimum=Math.min(minimum,size)
      if(state.ring>.99&&state.flight===0)complete=true
      last=size
      prior.set(a)
    }
    assert.ok(minimum<initial*.65)
    assert.ok(nearest>2.6)
    assert.ok(complete)
    assert.ok(Math.abs(last-initial)<.1*initial)
    assert.ok(fastest<13,`speed ${fastest}`)
    assert.equal(motion.state.ring,0)
  }
})
