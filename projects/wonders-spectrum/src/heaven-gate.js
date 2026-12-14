import {TAU} from './stage.js'
import {court} from './heaven-court.js'
import {glow,pole} from './spirit.js'
import {passage} from './heaven-flight.js'

function seal(h,s){
  const {base,dot,strand,rand}=h
  base(s*1.421,-3.94,0,1.421,6.39,.127,4,s)
  const stroke=(a,b,k=0,size=1.46,count=1.56)=>strand(a,b,k,size,count,s)
  const line=(a,b,c,d,k=0,w=1.46)=>stroke([s*a,b,.16],[s*c,d,.16],k,w)
  for(const x of [.035,.104,.227,2.52,2.65,2.79])line(x,-3.88,x,2.37,x===.227?1:0)
  for(const y of [-3.85,-3.69,-3.43,-3.19,1.64,1.91,2.25,2.38])line(.03,y,2.81,y)
  for(let j=0;j<10;j++){
    const x=.271+j*.237
    line(x,-3.56,x,2.09,1,.92)
    for(const y of [-3.61,1.89]){
      line(x,y,x+.113,y+.144,0,1.04)
      line(x+.113,y+.144,x+.237,y,0,1.04)
    }
  }
  for(let row=0;row<9;row++){
    for(let j=0;j<5;j++){
      const x=.432+.468*j,y=-2.95+row*.505
      if(Math.hypot(x,y+.77)<1.49)continue
      for(let k=0;k<24;k++){
        const a=k/24*TAU
        dot([s*(x+.044*Math.cos(a)),y+.044*Math.sin(a),.176],k%4?0:3,1.25,s)
      }
    }
  }
  const polar=(a,r,z=.213)=>[s*Math.abs(r*Math.cos(a)),r*Math.sin(a)-.77,z]
  for(let ring of [.219,.64,.711,1.119,1.166,1.29,1.405]){
    for(let i=0;i<112;i++){
      const pt=j=>polar((j/112-.5)*Math.PI,ring)
      stroke(pt(i),pt(i+1),ring===.711||ring===1.29?4:0,ring===1.405?1.82:1.44)
    }
  }
  for(let i=0;i<32;i++){
    const a=(i/32-.5)*Math.PI
    stroke(polar(a,1.205),polar(a,i%4===0?1.46:1.34),i%4===0?3:0,1.27,1.37)
  }
  for(let i=0;i<10;i++){
    const a=(i/10-.45)*Math.PI
    for(let edge of [-1,1]){
      const pt=t=>polar(a+.146*edge*Math.sin(t*Math.PI)+.116*(t-.5),.24+.85*t,.27)
      for(let j=0;j<18;j++)stroke(pt(j/18),pt((j+1)/18),i%2?0:4,1.33,1.67)
    }
  }
  for(let i=0;i<582;i++){
    const a=rand()*TAU,r=.218*Math.sqrt(rand())
    dot(polar(a,r,.19+.192*Math.sqrt(1-r*r/.048)),i%5?0:3,1.11,s)
  }
  for(const dir of [-1,1]){
    const curl=t=>{
      const a=t*TAU*1.3
      const r=.57*(1-t)
      return [s*(1.81+r*Math.sin(a)),dir*(1.83+r*Math.cos(a))-.77,.175]
    }
    for(let i=0;i<93;i++)stroke(curl(i/93),curl((i+1)/93),0,1.36)
    for(let j=0;j<3;j++){
      const silk=t=>[s*(.3+1.62*t),-.77+dir*(1.48+j*.121+.41*Math.sin(4.9*t)),.19]
      for(let i=0;i<40;i++)stroke(silk(i/40),silk((i+1)/40),j===1?4:0,1.19)
    }
  }
}

export function gates(ctx){
  const h=court(ctx)
  const {roof,column,base,strand,lamp,dot,rand}=h
  base(0,-4.36,0,9.8,.429,1.54,3)
  base(0,2.36,0,4.37,.77,.73,1)
  roof(0,3.33,0,5.82,1.93,1.49,.63,true)
  base(0,3.42,0,3.12,.93,.89,1)
  roof(0,4.61,0,4.37,1.61,1.43,.52,true)
  h.plaque('南天门',0,2.79,1.68,.82)
  for(let y of [2.39,2.52,2.85,3.04,3.51,3.78,4.07]){
    const w=y<3.33?4.11:3.12
    strand([-w,y,1.17],[w,y,1.17],y<3.?0:1,1.21,1.37)
  }
  for(const s of [-1,1]){
    seal(h,s)
    column(3.106*s,0,-3.94,6.79,.264)
    column(4.21*s,0,-3.94,6.79,.193)
    base(3.64*s,-3.94,-.27,.488,6.38,.11,4)
    for(let i=0;i<14;i++){
      const y=-3.92+.448*i
      for(const d of [-1,1]){
        strand([3.32*s,y+.207*(1-d),.07],[4.04*s,y+.207*(1+d),.07],i%2?0:1,1.16)
      }
    }
    for(const z of [-.73,.51]){
      for(const x of [5.12,7.64])column(s*x,z,-3.93,5.52,.161,z>0)
    }
    base(6.35*s,-3.96,-.53,1.79,5.29,.19,4)
    for(let j=0;j<16;j++){
      const x=s*(5.21+.15*j)
      strand([x,-3.79,-.294],[x,1.29,-.294],j%4===0?0:1,1.32,.67)
    }
    for(let y of [-3.76,-3.42,-2.91,-.28,1.17])strand([s*5.2,y,-.28],[s*7.59,y,-.28],0)
    roof(6.31*s,1.73,-.09,2.8,1.42,1.37,.48,true)
    for(let j=0;j<5;j++){
      const x=s*(5.33+.49*j),y=.933-.41*Math.sin(j*Math.PI/4)
      strand([x,1.55,.85],[x,y,.85],0)
      lamp(x,y,.85,.113)
    }
    for(let i=0;i<4;i++){
      const k=2.97+i*.379
      lamp(s*k,2.53,.964,.077)
    }
    for(let i=0;i<14;i++){
      const x=s*(9.+i*.46)
      const y=2.6+1.7*Math.sin(i*.178)
      strand([x,-5.,-1.64],[x,y,-1.64],1,1.16,.49)
      dot([x,y,-1.64],0,3.1)
    }
    const tip=(t,j)=>[s*(2.22+t*.36+.18*Math.sin(4.81*t)),6.02+.59*t-.11*Math.sin(t*6.29)-j*.015,.019*j]
    for(let j=0;j<9;j++)for(let i=0;i<12;i++)strand(tip(i/12,j),tip((i+1)/12,j),j%3?0:4,1.42,.93)
    for(let a=0;a<2100;a++){
      const t=rand(),b=2.38+1.67*t
      dot([s*b,2.73+rand()*.46,.77+rand()*.012],a%7?1:0,1.24)
    }
  }
  for(let j=0;j<27;j++){
    const z=1.53+j*.452,y=-3.93-j*.055
    const w=4.23+.028*j
    base(0,y-.1,z+.226,w,.098,.227,3)
    strand([-w,y+.016,z+.451],[w,y+.016,z+.451],j%4?1:0,1.41,1.21)
    for(let s of [-1,1]){
      strand([s*w,y,z],[s*w,y-.055,z+.451],0,1.9,2.3)
      if(j%4===0){
        column(s*w,z,y,.69,.081,false)
        lamp(s*w,y+1.06,z,.094)
      }
    }
  }
  h.emit()
  // 六十四个频段沿台阶和门柱向上接力，门后光线通过真实的门缝。
  pole(ctx,736,64,passage+glow+`
    void main(){
      float id=float(gl_InstanceID),f=level(id),q=aSeed.w;
      float stepId=mod(id,32.);
      float s=id<32.?-1.:1.;
      float u=aSeed.x;
      float z=1.54+.377*stepId;
      float y=-3.91-.046*stepId;
      float x=s*(.08+4.12*aSeed.y);
      float k=spark(q);
      float wave=stroke(stepId*.19);
      vec3 p=vec3(x,y+.059*u+.72*sq(u)*f*ramp(3.54,4.13,abs(x)),z+.376*aSeed.z);
      if(q>.67){
        float a=stepId*1.71;
        p=vec3((3.1+.33*cos(a))*s,-3.96+u*(1.03+5.75*f),.445+.076*sin(a));
      }
      vec3 c=mix(vec3(.024,.65,.86),amber,wave);
      shine(p,1.36+.55*k,c*(.18+.73*k)*(.21+.85*f+.64*prelude)*ramp(.4,3.,cameraPosition.z));
    }`)
  pole(ctx,2350,20,passage+glow+`
    void main(){
      float i=float(gl_InstanceID),h=hash(i+.53);
      float t=aSeed.x,f=level(mod(i*3.1,64.));
      float pulse=crestLight(.41,.66);
      float a=i*2.4+4.5*t+pathTime*.73;
      float r=(.11+t*2.38)*(.044+.34*prelude+.82*pulse);
      vec3 p=vec3(cos(a)*r,-.77+sin(a)*r,-2.4+9.*t);
      p.xy+=vec2(aSeed.y-.5,aSeed.z-.5)*(.061+.63*t);
      float twinkle=pow(aSeed.w,8.);
      vec3 c=mix(amber,ivory,h);
      float streak=.22+.78*pow(.5+.5*sin(13.*t-8.*pathTime+i),4.);
      shine(p,1.16+1.64*twinkle,c*streak*(.056+.36*twinkle)*(.08+.64*prelude+1.45*pulse)*f*sin(t*PI));
    }`)
}
