import {TAU} from './stage.js'
import {particles} from './spirit.js'

// 梁架、瓦垄、挑檐与檐铃均由离散的点组成。
export function pavilion(seed){
  const cloud=particles(seed),{rand,dot}=cloud
  function line(a,b,k,width=.032,density=45){
    const n=Math.ceil(density*Math.hypot(...a.map((v,i)=>b[i]-v)))
    for(let i=0;i<n;i++){
      const t=rand(),j=()=>width*(rand()+rand()-1)
      dot(a[0]+(b[0]-a[0])*t+j(),a[1]+(b[1]-a[1])*t+j(),a[2]+(b[2]-a[2])*t+j(),k,t,rand(),rand())
    }
  }
  function col(x,z,start,end,r){
    for(let i=0;i<18;i++){
      const a=TAU*i/18
      line([x+r*Math.cos(a),start,z+r*Math.sin(a)],[x+r*Math.cos(a),end,z+r*Math.sin(a)],i%3?1:0,.054,26)
    }
    for(let i=0;i<1350;i++){
      const f=rand(),a=TAU*rand(),d=r*(1.03+.78*f)
      dot(x+d*Math.cos(a),(i&1?end-.49*f:start+.49*f),z+d*Math.sin(a),0,f,rand(),a)
    }
    for(let i=0;i<1300;i++){
      const f=rand(),a=f*27.+.27*rand()
      dot(x+r*1.17*Math.cos(a),start+(end-start)*f,z+r*1.17*Math.sin(a),0,f,rand(),a)
    }
  }
  function roof(x,y,z,w,d,h){
    const at=(u,t,s,l=0)=>{
      const corner=Math.pow(Math.abs(u),4)
      return [x+w*u*(.64+.36*t),y+h*(.97*sq(1-t)+.47*corner*(.54+t))+l,z+d*t*s]
    }
    const sq=x=>x*x
    for(const side of [-1,1]){
      const n=Math.ceil(w*8)
      for(let j=-n;j<=n;j++){
        for(let i=0;i<12;i++)line(at(j/n,i/12,side),at(j/n,(i+1)/12,side),Math.abs(j)===n?0:1,.032,35)
      }
      for(let i=-30;i<30;i++){
        for(const t of [.04,.86,1])line(at(i/30,t,side),at((i+1)/30,t,side),0,.036,72)
        line(at(i/30,1,side,-.19),at((i+1)/30,1,side,-.19),1,.034,54)
      }
      for(const sideX of [-1,1]){
        const [a,b,c]=at(sideX,1,side)
        line([a,b,c],[a+sideX*.34,b+.45,c],0,.076)
        line([a,b,c],[a,b-.84,c],0)
        for(let i=0;i<190;i++){
          const r=rand()
          dot(a+.081*r*Math.cos(i),b-.57-r*.34,c+.079*r*Math.sin(i),2,r,rand(),rand())
        }
      }
    }
    for(let i=-3;i<=3;i++){
      const b=x+i*w*.207
      for(let s of [-1,1]){
        line([b,y-.54,z],[b+s*.43,y-.06,z+.57],0,.063)
        line([b,y-.33,z+.42],[b+s*.61,y-.014,z+.87],1,.067)
      }
    }
    for(let i=0;i<=4;i++)line([x-w*.74,y-.11*i,z+.39],[x+w*.74,y-.11*i,z+.39],i%2,.052,52)
  }
  return {...cloud,line,col,roof}
}
