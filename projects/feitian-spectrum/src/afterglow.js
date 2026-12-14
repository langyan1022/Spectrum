import * as T from 'three'
import {geometry,points} from './engine.js'
import {randomSource} from './random.js'

// 从衣缘和绸面释放粒子。离开衣料后保持原来的速度，再受气流和重力影响。
export function afterglow(parent,u){
  const count=19500,random=randomSource(78142)
  const geometryData=geometry({aSeed:[new Float32Array(4*count),4],drift:[new Float32Array(4*count),4]})
  const {aSeed,drift}=geometryData.attributes
  for(const attr of [aSeed,drift])attr.setUsage(T.DynamicDrawUsage)
  aSeed.array.fill(-8)
  points(parent,geometryData,u,`
    in vec4 drift;
    void main(){
      float dt=time-aSeed.w,id=drift.w;
      float t=dt/(.61+1.47*id);
      if(t>=1.){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;glow=vec3(0);return;}
      vec3 p=aSeed.xyz;
      float h=hash(id*572.);
      float a=time*.71+h*TAU+2.1*t;
      vec3 dir=vec3(drift.xy,h-.5);
      p+=dir*(1.-exp(-2.1*dt))*.51;
      p.y+=dt*(.097-.14*dt)+.09*dt*sin(a+p.x*1.7);
      p.x+=dt*.17*cos(a-p.y*3.);
      p.z+=dt*.11*sin(2.*a);
      float l=level(id*64.);
      vec3 c=mix(mix(amber,ivory,h),mix(ice,jade,h),drift.z);
      float spark=pow(.5+.5*sin(a*8.+h*81.),8.);
      float intensity=(1.-t)*(.38+.61*l+.96*spark+.27*attack)*smoothstep(0.,.19,t);
      emit(p,1.5+h*1.65+spark*6.*pow(h,7.),c*intensity);
    }`)
  let cursor=0,tick=0
  const position=new T.Vector3()
  return function emit(dt,pose,lead){
    tick+=dt
    if(tick<1/45)return
    const {clip,offset}=pose
    const {bytes,area,size,channels,q}=clip
    const attempts=Math.floor((23500+24000*u.kick.value+16500*u.mid.value+34600*u.scatter.value)*tick)
    tick=0
    for(let i=0;i<attempts;i++){
      const x=random(),y=random()
      const k=offset+((y*size|0)*size+(x*size|0))*channels
      const drape=channels===2?bytes[k+1]:0
      const distance=Math.max(bytes[k],drape)
      if(distance<30||distance>60&&random()>.19+u.scatter.value*.7)continue
      const m=offset+area+2*((y*q|0)*q+(x*q|0))
      const dx=(bytes[m]-128)*.033,dy=(128-bytes[m+1])*.033
      const h=random(),theta=random()*Math.PI*2
      position.set(x-.5,.5-y,(h-.5)*.07).applyMatrix4(lead.matrix)
      aSeed.setXYZW(cursor,position.x,position.y,position.z,u.time.value)
      const speed=.13+random()*(.18+.36*u.kick.value+1.07*u.scatter.value)
      drift.setXYZW(cursor,dx+speed*Math.cos(theta),dy+speed*Math.sin(theta),drape>bytes[k]||y>.61&&h>.44?1:0,h)
      cursor=(cursor+1)%count
    }
    aSeed.needsUpdate=drift.needsUpdate=true
  }
}
