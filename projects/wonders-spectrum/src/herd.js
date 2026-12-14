import {T,random,clamp,seeds} from './stage.js'
import {charge,spacing} from './charge.js'
import {gallop,grains,mane,sparks,starlight,plumes,plumeLight} from './gallop.js'
import {cloudSea} from './cloud-sea.js'

const smooth=(lo,hi,x)=>T.MathUtils.smoothstep(x,lo,hi)

function batch(mesh,capacity){
  const {geometry}=mesh
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(12*capacity),12)
  buffer.setUsage(T.DynamicDrawUsage)
  for(const [j,name] of ['offset','style','rank'].entries())
    geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,j*4))
  geometry.instanceCount=0
  return {
    reset(){geometry.instanceCount=0},
    put(data){
      buffer.array.set(data,12*geometry.instanceCount)
      geometry.instanceCount++
    },
    upload(){
      mesh.visible=geometry.instanceCount>0
      if(!mesh.visible)return
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0,12*geometry.instanceCount)
      buffer.needsUpdate=true
    }
  }
}

function ranks(){
  const rand=random(5436),horses=[]
  for(let wave=0;wave<2;wave++)for(let row=0;row<13;row++){
    const lean=rand()-.5
    for(let flank of [-1,1])for(let lane=0;lane<40;lane++){
      const leader=row===0&&lane===0
      const width=lane*2.84
      const phase=rand()
      horses.push({
        wave,row,lane,flank,phase,leader,
        side:1.34+width+lean*flank*1.37+(rand()-.5)*(leader?.22:1.18),
        back:9.4*row+(leader?(flank<0?0:2.06):.31*width+4.39+(rand()-.5)*4.8+lean*flank*2.8),
        scale:leader?(flank<0?1.2:1.11):.91+rand()*.16,
        pace:.934+.116*rand(),hue:leader?(flank<0?0:.88):rand()<.51?.025*rand():.89+.11*rand(),
        pacePhase:rand()*6.283,veer:rand()*6.283
      })
    }
  }
  return horses
}

export async function buildWorld(ctx,onPass){
  const {u,points,material,add,camera,scene}=ctx
  const motion=charge(ctx)
  const {surface,strands}=await gallop(u)
  const horses=ranks(),capacity=horses.length
  cloudSea(ctx)
  const detail=[160,384,896,2048,4608,10240,23040,40960,65536]
  const batches=detail.map((n,i)=>{
    const g=new T.InstancedBufferGeometry()
    for(const [name,attr] of Object.entries(surface.attributes))g.setAttribute(name,attr)
    g.setDrawRange(0,n)
    return batch(points(n,grains,{geometry:g,order:6+i,fragment:starlight,
      props:{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}}),capacity)
  })
  const threads=batch(add(strands,material(mane,`
    in vec3 filament;out vec4 rgba;void main(){rgba=vec4(filament,1.);}
  `),scene,T.LineSegments,15),capacity)
  const footprints=new T.InstancedBufferGeometry().copy(seeds(910,566))
  const dust=batch(points(910,sparks,{geometry:footprints,order:16}),capacity)
  const puff=new T.InstancedBufferGeometry()
  const square=new T.PlaneGeometry(1,1).toNonIndexed().attributes.position.array
  puff.setAttribute('position',new T.Float32BufferAttribute([...square,...square,...square,...square],3))
  const spray=batch(add(puff,material(plumes,plumeLight),scene,T.Mesh,5),capacity)
  const all=[...batches,threads,dust,spray]
  const data=new Float32Array(12)
  const focal=new T.Vector3(),screen=new T.Matrix4()
  return {cycles:true,trigger:motion.trigger,frame(s,a,dt){
    const v=motion.frame(s,a,dt)
    const narrow=clamp((1.15-s.aspect)/.78)
    const focus=camera.projectionMatrix.elements[5]*.5
    const pixels=u.pixels.value
    const density=clamp(u.viewport.value.y/(705*pixels),.93,1.68)
    screen.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    all.forEach(b=>b.reset())
    for(const h of horses){
      const next=(v.wave+h.wave)%2
      const front=v.front+next*spacing
      const {flank,phase,leader,row,lane,scale}=h
      const wander=s.time*.6+h.veer
      const d=front+h.back+Math.sin(wander)*.77+Math.sin(h.pacePhase+s.time*.29)*.54
      if(lane===0){
        if(s.playing&&v.rush>.4&&h.distance>11.3&&d<=11.3&&h.distance-d<4.5){
          onPass?.({kind:'herd',side:flank,weight:(leader?1:.37+.24*phase)*v.rush,pace:h.pace})
        }
        h.distance=d
      }
      if(d>240||d< -7)continue
      // 左右交替领跑。内圈在接近镜头时自然让出通道，外圈顺云坡展开。
      const split=1-smooth(6,23,d)
      const sidestep=(1.37-.97*narrow)*split
      const curve=h.side+.29*Math.sin(wander*.72)
      const shift=.65*Math.sin(.4*s.time+h.wave*3.1+.045*d)*(1-split)
      const inward=smooth(19,33,d)
      const wing=(inward*(2.33+.75*smooth(0,1,lane))+.97*smooth(36,75,d))*(1-.52*narrow)*(1-smooth(0,2,row))
      const x=flank*(curve+wing+sidestep*(1-.34*smooth(1,6,lane)))+shift
      const slope=smooth(6,44,Math.abs(x))
      const ground=.24*Math.sin(.42*x+.13*d+.079*v.travel)+.155*Math.cos(.24*d+.38*x)
        +slope*(3.24+1.42*Math.sin(.15*x+.084*d+.12*s.time))
        +smooth(22,137,d)*(2.4+1.42*Math.sin(.094*d-.087*x+.092*v.travel))
      focal.set(x,ground+2.08*scale,-d).applyMatrix4(screen)
      const margin=4.3*scale*focus/Math.max(3,d)
      if(d>8&&(Math.abs(focal.x)>1+margin*3/s.aspect||Math.abs(focal.y)>1+margin*2))continue
      const incline=.049*Math.sin(h.veer+s.path*.85)+.029*Math.sin(.33*s.time+.027*d)
      const yaw=incline+flank*(.66*inward-.38*(1-smooth(12,26,d))+.078*Math.cos(wander))
      const size=705*density*focus*4.22*scale/Math.max(3,d-1.6)
      const count=clamp((.29-.1*smooth(16,62,d-Math.max(0,front)))*size*size,95,65536)
      const mist=1-smooth(148,236,d)
      const base=leader?1.53:row===0?1.03:.81+.23*phase
      const veil=1-(.83-.26*smooth(25,72,front))*smooth(6,33,d-Math.max(0,front))
      const tail=1-smooth(9,13,row)*.32
      const range=(1+.57*smooth(19,63,d))*(1-.42*smooth(66,158,d))
      const light=base*mist*veil*tail*range*(1+.26*v.throb)
      data[0]=x;data[1]=ground;data[2]=-d;data[3]=scale
      data[4]=v.runPhase*h.pace+phase;data[5]=yaw;data[6]=h.hue;data[7]=count
      data[8]=light;data[9]=leader?1:0;data[10]=phase;data[11]=flank
      let i=0
      while(count>detail[i])i++
      batches[i].put(data)
      if(d<34)threads.put(data)
      if(d<78&&light>.23)dust.put(data)
      if(d<96&&light>.21)spray.put(data)
    }
    all.forEach(b=>b.upload())
  }}
}
