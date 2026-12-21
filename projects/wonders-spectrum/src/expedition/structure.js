import {TAU} from './space.js'

// 工程件只保留外轮廓、分缝和受力杆，遮挡面与发光线共用同一批端点。
export function structure(){
  const extra=[],panels=[]
  const wire=(a,b,t=-.38,w=1)=>extra.push([a,b,t,w])
  function rim(p,t,w){
    p.forEach((a,i)=>wire(a,p[(i+1)%p.length],t,w))
  }
  function shell(a,b,t=-.32,w=1.04){
    rim(a,t,w);rim(b,t,w)
    panels.push(a,b)
    a.forEach((p,i)=>{
      const j=(i+1)%a.length
      panels.push([p,a[j],b[j],b[i]])
      wire(p,b[i],t,w)
    })
  }
  function box(x,y,z,w,h,d,t=-.34,turn=0,width){
    const c=Math.cos(turn),s=Math.sin(turn)
    const row=dy=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      [x+.5*(i*w*c-j*d*s),y+dy,z+.5*(i*w*s+j*d*c)])
    shell(row(-h*.5),row(h*.5),t,width)
  }
  function ring(x,y,z,r,n=16,turn=0){
    return Array.from({length:n},(_,j)=>[x+r*Math.cos(turn+j*TAU/n),y,z+r*Math.sin(turn+j*TAU/n)])
  }
  function drum(x,y,z,r,h,t=-.28,n=12,top=r,turn=0){
    shell(ring(x,y,z,r,n,turn),ring(x,y+h,z,top,n,turn),t)
  }
  function hoop(x,y,z,r,h,b,t=-.32,n=36){
    const loops=[[r,0],[r,h],[r-b,h],[r-b,0]].map(([a,k])=>ring(x,y+k,z,a,n))
    loops.forEach((a,i)=>{
      const q=loops[(i+1)%4]
      rim(a,i===0?t:-.44,i?1:1.38)
      for(let k=0;k<n;k++){
        const j=(k+1)%n
        panels.push([a[k],a[j],q[j],q[k]])
        if(k%2===0)wire(a[k],q[k],t)
        if(i===0)wire(a[k],q[j],-.43,.79)
      }
    })
  }
  return {extra,panels,wire,box,drum,hoop,rim,ring,shell}
}
