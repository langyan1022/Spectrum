import * as T from 'three'
import {randomSource} from './random.js'

const vec=(x,y,z)=>new T.Vector3(x,y,z)
const tau=Math.PI*2

export function grow(){
  const rand=randomSource(9919),rnd=()=>rand()-.5
  const wood=[],bark=[],normal=[],surface=[],crown=[],leaves=[],flow=[],wings=[],catkins=[]
  function tube(nodes,w,d,band,num,start,end,facets=6,ridge=0){
    const curve=new T.CatmullRomCurve3(nodes),pos=curve.getPoints(num)
    const frames=curve.computeFrenetFrames(num,false)
    for(let i=0;i<=num;i++){
      const t=i/num,rate=start+(end-start)*t
      const r=d+(w-d)*(1-t)**1.27
      for(let j=0;j<facets;j++){
        const a=tau*j/facets+ridge*t*1.9
        const n=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a))
        const p=pos[i].clone().addScaledVector(n,r*(1+ridge*.13*Math.sin(5*a-t*13)))
        const id=wood.length/3,next=j+1===facets?id+1-facets:id+1
        wood.push(...p.toArray())
        normal.push(...n.toArray())
        bark.push(rate,band,r,Math.sin(a*5.))
        if(i)surface.push(id-facets,next-facets,id,id,next-facets,next)
      }
      if(w>.005){
        for(let j=0;j<5;j++){
          const a=rand()*tau
          const p=pos[i].clone().addScaledVector(frames.normals[i],r*1.1*Math.cos(a)).addScaledVector(frames.binormals[i],r*1.1*Math.sin(a))
          flow.push(...p.toArray(),rate,band,rand(),rand())
        }
      }
    }
  }
  function trunk(t){
    return vec(-.082*Math.sin(t*5.9)+.039*Math.sin(7.5*t),-.51+.79*t,.047*Math.sin(5*t))
  }
  tube(Array.from({length:19},(_,i)=>trunk(i/18)),.117,.012,24,56,.21,.67,22,1)
  for(let i=0;i<21;i++){
    const angle=tau*i/21,span=.56+.46*rand()
    const path=[]
    for(let j=0;j<=24;j++){
      const t=j/24*span,a=angle+(3.7+1.7*Math.sin(angle))*t+.45*Math.sin(10*t+angle)
      const r=(.112-.086*t)*(1+.13*Math.cos(13*t+angle))
      path.push(trunk(t).add(vec(Math.cos(a)*r,0,Math.sin(a)*r)))
    }
    tube(path,.013+.031*rand(),.001,i*3,56,.2,.21+.45*span,8,1)
  }
  for(let i=0;i<87;i++){
    const a=i*2.4,l=.23+rand()**1.7*.74
    const fall=.15+rand()*.32
    const path=[]
    for(let j=0;j<=20;j++){
      const t=1-j/20,b=a+.6*t+.18*Math.sin(t*7+a)
      const r=.044+l*(.39*t+.72*t*t)
      path.push(vec(r*Math.cos(b)-.052*(1-t),-.326-fall*(1.07-Math.exp(-t*3.9))-.076*t-.064*Math.sin(t*9+a)*t,r*Math.sin(b)*.89))
    }
    tube(path,.00037,.006+.02*rand(),i%64,22,.01,.33,6,1)
  }
  // 各层侧枝共用分叉，树冠中间留出一片天空。
  const groups=[
    [-.92,.105,.12,.25],[.839,.136,.26,.38],[-.72,.392,-.36,.43],[.683,.446,-.47,.56],
    [-.428,.61,.04,.57],[.386,.622,.048,.66],[-.31,.19,.49,.67],[.168,.315,-.13,.76]
  ]
  for(const [g,[x,y,z,start]] of groups.entries()){
    const p=trunk(start),center=vec(x,y,z),sign=Math.sign(x)
    const fork=p.clone().lerp(center,.66).add(vec(.05*sign,-.109,.071*Math.sin(g*3)))
    const bend=p.clone().lerp(fork,.47).add(vec(-.062*sign,.112+Math.sin(g*4.2)*.054,rnd()*.15))
    const b2=bend.clone().lerp(fork,.62).add(vec(.014*sign,-.038,.041))
    tube([p,bend,b2,fork],.043-.002*g,.018,g*8,28,.22+.43*start,.64,11,1)
    for(let j=0;j<8;j++){
      const id=(g*8+j)*23%64
      const angle=j*2.4+g
      const end=center.clone().add(vec(Math.cos(angle)*(.1+rand()*.22),rnd()*.216,Math.sin(angle)*(.13+rand()*.19)))
      const node=fork.clone().lerp(end,.67).add(vec(.028*sign,-.032,rnd()*.086))
      const joint=fork.clone().lerp(node,.4).add(vec(rnd()*.073,rnd()*.11,rnd()*.068))
      tube([fork,joint,node,end],.009+.009*rand(),.002,id,16,.64,.87,7,.88)
      for(let k=0;k<10;k++){
        const t=.37+rand()*.63
        const q=(t<.67?joint.clone().lerp(node,(t-.37)/.3):node.clone().lerp(end,(t-.67)/.33))
        const a=k*2.4+id*3.4
        const tip=q.clone().add(vec(Math.cos(a)*(.058+.13*rand()),.034+.13*rand(),Math.sin(a)*(.079+.13*rand())))
        const v=q.clone().lerp(tip,.64).add(vec(rnd()*.061,-.032,rnd()*.057))
        tube([q,v,tip],.0039,.00042,id,7,.72+.12*t,.99,4)
        if(k<2)wings.push(...tip.toArray(),id,rand(),rand(),rand())
        if(k===0||k===5)catkins.push(...v.toArray(),id)
        const tone=rand()
        for(let m=0;m<39;m++){
          const theta=tau*rand(),rad=.018+rand()**.7*.088
          const b=tip.clone().add(vec(rad*Math.cos(theta),rnd()*.083+.019-rad*.22,rad*Math.sin(theta)))
          if(m<6)b.lerp(v,rand()*.73)
          crown.push(...b.toArray())
          leaves.push(id,tone,rand(),rand())
        }
      }
    }
  }
  return {wood,bark,normal,surface,crown,leaves,flow,wings,catkins}
}
