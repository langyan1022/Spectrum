import {T,TAU} from './stage.js'
import {particles} from './spirit.js'

// 横截面沿脊线变化。粒子保留截面法向，侧光沿形体轮廓聚集。
export function sculpt(seed){
  const cloud=particles(seed),{rand,dot}=cloud
  const p=new T.Vector3(),a=p.clone(),b=p.clone(),axis=p.clone(),normal=p.clone()
  function form(id,count,knots,fur=0){
    const spine=new T.CatmullRomCurve3(knots.map(k=>new T.Vector3(...k.slice(0,3))))
    const r=new T.CatmullRomCurve3(knots.map(k=>new T.Vector3(k[3],k[4]??k[3],0)))
    const frames=[],forward=new T.Vector3(0,0,1)
    for(let i=0;i<=180;i++){
      const t=i/180
      spine.getTangent(t,axis)
      a.crossVectors(axis,forward).normalize()
      b.crossVectors(a,axis).normalize()
      frames.push([spine.getPoint(t),a.clone(),b.clone(),r.getPoint(t)])
    }
    for(let i=0;i<count;i++){
      const t=rand()*180,j=Math.min(Math.floor(t),179)
      const [q,x,y,radius]=frames[j],next=frames[j+1]
      const u=rand()*TAU,c=Math.cos(u),s=Math.sin(u),length=fur*rand()**3
      p.lerpVectors(q,next[0],t-j)
      a.lerpVectors(radius,next[3],t-j)
      p.addScaledVector(x,c*(a.x+length)).addScaledVector(y,s*(a.y+length))
      normal.copy(x).multiplyScalar(c).addScaledVector(y,s)
      dot(p.x,p.y,p.z,id,normal.x,normal.y,normal.z)
    }
  }
  function oval(id,count,x,y,z,w,h,d,tilt=0){
    const c=Math.cos(tilt),s=Math.sin(tilt)
    for(let i=0;i<count;i++){
      const v=rand()*2-1,r=Math.sqrt(1-v*v),angle=rand()*TAU
      const l=r*Math.sin(angle),m=r*Math.cos(angle)
      dot(x+w*l*c-h*v*s,y+w*l*s+h*v*c,z+d*m,id,c*l-s*v,s*l+c*v,m)
    }
  }
  return {...cloud,form,oval}
}
