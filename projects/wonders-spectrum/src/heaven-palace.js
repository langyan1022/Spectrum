import {TAU} from './stage.js'
import {court} from './heaven-court.js'
import {glow,pole} from './spirit.js'
import {passage} from './heaven-flight.js'

function terraces(h){
  const {strand,base,column,roof,lamp,dot,face,rand}=h
  function rail(a,b,n,r){
    const at=(j,k)=>[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n+r*k,a[2]+(b[2]-a[2])*j/n]
    for(let i=0;i<=n;i++){
      strand(at(i,0),at(i,1.17),3,1.4,1.26)
      dot(at(i,1.28),0,2.26)
    }
    for(const k of [0,.42,.94])strand(at(0,k),at(n,k),k===.42?4:0,1.58,1.35)
  }
  function ledge(x,y,z,w,d,high=false){
    base(x,y-1.27,z,w,1.26,d,3)
    base(x,y-2.64,z,w*.88,1.4,d*.91,3)
    for(const s of [-1,1]){
      const a=x+s*w,b=z+s*d
      for(let t of [0,-.36,-1.15]){
        strand([x-w,y+t,b],[x+w,y+t,b],t===-.36?1:0,1.63,1.21)
        strand([a,y+t,z-d],[a,y+t,z+d],t===-.36?1:0,1.63,1.21)
      }
      rail([a,y,z-d],[a,y,z+d],8,.63)
      rail([a,y,z+d],[x+s*w*.31,y,z+d],high?14:6,high?.86:.63)
    }
  }
  function island(x,y,z,w,d){
    ledge(x,y,z,w,d)
    const n=28
    const border=Array.from({length:n},(_,i)=>{
      const a=TAU*i/n,t=.81+rand()*.24
      return [x+w*t*Math.cos(a),y-1.27,z+d*t*Math.sin(a)]
    })
    const foot=border.map(([a,b,c])=>[x+(a-x)*.51,b-9.3-6.31*rand(),z+(c-z)*.5])
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      face(border[i],border[j],foot[j],foot[i],5)
      strand(border[i],foot[i],i%4?5:1,1.46,.61)
    }
  }
  function shrine(x,y,z,w,d,stories,step,detail=false){
    for(let j=0;j<stories;j++){
      const last=j===stories-1
      const f=1-j*.47/stories,b=y+j*step
      const r=w*f,t=d*f
      const ceiling=step*.86
      const peak=last?Math.min(step*.92,r*.53):step*.54
      base(x,b,z,.627*r,ceiling,.616*t,2)
      base(x,b,z,r*.784,step*.086,t*.784,3)
      const m=detail?4:2
      for(const s of [-1,1]){
        const front=z+t*s*.714
        for(let i=-m;i<=m;i++){
          const at=x+r*.706*i/m
          column(at,front,b,ceiling,.039*step,detail&&s===1&&j===0)
          if(i!==0&&s===1&&i%2===0)lamp(at,b+ceiling*.78,front+.21*r,.05*step)
          if(Math.abs(i)<m)column(x+s*r*.706,z+t*.706*i/m,b,ceiling,.036*step,false)
        }
        strand([x-r*.76,b+.24,front],[x+r*.76,b+.24,front],0,1.42,1.24)
      }
      roof(x,b+ceiling,z,r,t,peak,Math.max(.064,(1-t/r)*.84),detail)
      if(last){
        const top=b+ceiling+peak
        if(w/d<1.56){
          strand([x,top-.06,z],[x,top+step*.84,z],3,2.16,2.92)
          for(let j=0;j<6;j++){
            const r=step*.128*(1-j*.135)
            const b=top+step*.103*j
            strand([x-r,b,z],[x+r,b,z],0,1.72,1.94)
          }
          dot([x,top+step*.85,z],3,4.57)
        }
      }else base(x,b+ceiling,z,r*.48,step*.3,t*.48,1)
    }
  }
  function stairs(z0,y0,z1,y1,w,n){
    for(let i=0;i<n;i++){
      const z=z0+(z1-z0)*i/n,y=y0+(y1-y0)*i/n
      base(0,y-.65,z,w,.65,(z0-z1)/n*.507,3)
      strand([-w,y+.05,z],[w,y+.05,z],i%4?1:3,1.46,1.12)
    }
    for(let s of [-1,1])for(const w1 of [.41,1])rail([s*w*w1,y0,z0],[s*w*w1,y1,z1],Math.round(n/3),.86)
  }
  function span(a,b,w,h){
    const at=(t,s,v=0)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+Math.sin(Math.PI*t)*h+v,
      a[2]+(b[2]-a[2])*t+s*w]
    for(let j=0;j<26;j++){
      const t=j/26,u=(j+1)/26
      face(at(t,-1),at(t,1),at(u,1),at(u,-1),3)
      for(let s of [-1,1]){
        strand(at(t,s),at(u,s),4,1.64,1.6)
        strand(at(t,s,.66),at(u,s,.66),0,1.51,1.4)
        strand(at(t,s),at(t,s,.79),0,1.52)
        if(j%7===1)lamp(...at(t,s),.161)
      }
    }
  }
  return {island,ledge,shrine,stairs,span}
}

export function palace(ctx){
  const h=court(ctx,true)
  const {shrine,island,ledge,stairs,span}=terraces(h)
  // 御道尽头的三层台基、主殿与更高处的楼阁。
  island(0,2.24,-113,33,22)
  ledge(0,4.64,-113,25.3,19.4,true)
  ledge(0,7.15,-113,19.1,14.84,true)
  stairs(-82.13,-.84,-98.7,7.28,5.17,35)
  shrine(0,7.15,-110.6,19.8,8.3,2,5.52,true)
  h.plaque('凌霄宝殿',0,11.22,-101.91,1.42)
  h.base(0,1.95,-128,12.18,9.31,10.15,3)
  ledge(0,13.2,-128,13.6,11.37,true)
  shrine(0,13.2,-128,13.76,10.26,4,4.81,true)
  for(const s of [-1,1]){
    shrine(s*24.4,4.67,-110,7.16,5.76,3,3.84,true)
    shrine(s*15.64,4.67,-99.35,5.08,3.61,1,3.76)
    shrine(s*24,2.3,-126,9.2,5.46,2,4.55)
    island(s*34.3,5.26,-90,8.21,8.21)
    shrine(s*34.3,5.26,-90,7.73,7.22,5,3.44)
    span([s*4.91,1.61,-87],[s*28,5.31,-91],1.24,2.38)
    island(s*17.63,1.18,-69,6.26,5.64)
    shrine(s*17.63,1.18,-69,5.62,5.25,3,3.64)
    island(s*10.9,-1.25,-36,4.37,4.14)
    shrine(s*10.9,-1.25,-36,4.21,3.95,2,3.16)
    let last=[s*30,2.26,-112]
    for(let i=0;i<7;i++){
      const x=s*(44+i*8.72),z=-109-i*8.67+13.61*Math.cos(i*2.27)
      const y=2.91+2.54*i+4.4*Math.sin(i*2.22)
      island(x,y,z,8.51,7.96)
      shrine(x,y,z,8.2,6.11,2+i%4,3.58)
      span([x,y,z],last,1.19,2.33)
      last=[x,y,z]
    }
    for(let i=0;i<4;i++){
      const x=s*(19.84+i*13.28),y=8.+3.47*i,z=-156-3.38*i
      island(x,y,z,8.12,6.48)
      shrine(x,y,z,7.81,6.17,3+i%2,4.3)
    }
    for(let i=0;i<12;i++){
      const z=-5.8-i*6.47
      const x=s*(3.45+.13*i)
      for(let j=0;j<8;j++){
        const a=TAU*j/8,r=.124
        const tx=x+r*Math.cos(a),tz=z+r*Math.sin(a)
        h.strand([tx,-3.45,tz],[tx,-1.48,tz],j%2?4:0,1.3,1.64)
      }
      h.lamp(x,-.42,z,.16)
      h.strand([x,-1.8,z],[x+s*.13,-1.8,z-6.47],0,1.57,1.46)
    }
  }
  h.emit()
  pole(ctx,1460,64,passage+glow+`
    void main(){
      float id=float(gl_InstanceID),a=TAU*aSeed.y;
      float t=fract(aSeed.x+.037*pathTime);
      float band=level(id);
      float x=(id/63.-.5)*(6.59+2.7*t);
      float wave=stroke(1.7*t);
      vec3 p=vec3(x,-3.4+2.48*t+.097*aSeed.z+sq(abs(x)/5.)*band*wave,-2.-80.*t);
      float k=spark(aSeed.w);
      shine(p,1.52+1.64*k,mix(jade,amber,wave)*(.16+.59*band+.47*k)*ramp(.28,.97,sunrise));
    }`)
  // 云岛下的光瀑，流速、分叉和亮度分别由各频段驱动。
  pole(ctx,2830,42,passage+glow+`
    void main(){
      float i=float(gl_InstanceID/2),s=mod(float(gl_InstanceID),2.)*2.-1.;
      float band=level(i*2.+s+12.),q=aSeed.w;
      vec3 center=i<7.?vec3(29.4,5.1,-81.68):i<12.?vec3(15.1,1.15,-63.3):vec3(17.,2.1,-90.89);
      center.x+=(hash(i)*2.-1.)*(i>11.?2.51:1.64);
      float t=fract(aSeed.x+pathTime*.22+hash(i));
      float width=(aSeed.y-.5)*(.86+.59*band+t*t*2.4);
      vec3 p=center+vec3(width+.18*sin(t*7.+i),-t*t*16.,.61*aSeed.z+2.55*t);
      p.x*=s;
      float k=spark(q);
      vec3 c=mix(vec3(.067,.66,1.),ivory,pow(q,3.));
      gl_Position=project(p);
      gl_PointSize=clamp(pixels*(1.23+k)*45./max(.01,gl_Position.w),.88,4.);
      tint=c*(.093+.17*k+.13*band)*ramp(1.,.39,t)*sunrise*ramp(1.,4.,gl_Position.w);
    }`)
}
