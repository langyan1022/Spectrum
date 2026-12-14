import {T,TAU,attributes,random} from './stage.js'

// 齿尖、齿根、刻度和轮辐均沿曲线布点，前后的光轨可以相互穿过。
function engraving(rand){
  const position=[],ink=[]
  function dot(a,r,z,color,power,band=-1){
    position.push(Math.cos(a)*r,Math.sin(a)*r,z)
    ink.push(color,rand(),power,band)
  }
  function line(a,r,z,A,R,Z,color,power,band=-1){
    const count=Math.max(3,Math.ceil(Math.hypot((a-A)*r,r-R,z-Z)*99))
    for(let j=0;j<count;j++){
      const t=j/count
      dot(a+(A-a)*t,r+(R-r)*t,z+(Z-z)*t,color,power,band)
    }
  }
  function rim(r,z,color,power){
    line(0,r,z,TAU,r,z,color,power)
  }
  function teeth(r,z,n,h,color){
    const delta=TAU/n
    for(let i=0;i<n;i++){
      const a=i*delta
      for(const [u,l,v,m] of [[0,0,.24,0],[.24,0,.33,1],[.33,1,.68,1],[.68,1,.77,0],[.77,0,1,0]]){
        line(a+u*delta,r+l*h,z,a+v*delta,r+m*h,z,color,.92)
        line(a+u*delta,r+l*h,z-.18,a+v*delta,r+m*h,z-.18,color,.29)
      }
      line(a+.33*delta,r+h,z,a+.33*delta,r+h,z-.18,color,.45)
      line(a+.68*delta,r+h,z,a+.68*delta,r+h,z-.18,color,.45)
    }
  }
  function marks(r,z,n,width,color){
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      line(a,r,z,a,r-width*(i%4?.44:1),z,i%4?color:1,i%4?.41:1.15)
    }
  }
  return {dot,line,rim,teeth,marks,finish(){
    const g=attributes(new T.BufferGeometry(),{position:[position,3],ink:[ink,4]})
    g.setDrawRange(0,position.length/3)
    return g
  }}
}

export function buildWorld({scene,u,material,sky,orbit,points,fog}){
  const opening=u.openIris={value:0},rand=random(702)
  sky(`
    void main(){
      vec2 p=screen(uv),q=rot(-.17*pathTime)*p;
      float r=length(p),a=atan(q.y,q.x);
      float veil=fb(q*4.+fb(7.*p+pathTime*.08)*1.6);
      vec3 c=vec3(.002,.007,.022)+vec3(.017,.085,.28)*halo(r-.26,.27)*pow(veil,2.5);
      c+=vec3(.022,.19,.28)*halo(r,.104)*(.64+charge);
      c+=vec3(.05,.18,.29)*pow(sat(cos(a*29.+r*2.)),25.)*exp(-r*7.)*veil;
      rgba=vec4(c+star(p,79.,.73)*.51+star(p,147.,.23)*.31,1.);
    }`)
  function part(config){
    const path=engraving(rand)
    config(path)
    return points(0,`
      in vec3 position;
      in vec4 ink;
      uniform float openIris;
      void main(){
        vec3 p=position;
        float a=atan(p.y,p.x),n=ink.y;
        float sector=ink.w>=0.?ink.w:32.+31.*sin(a);
        float band=level(sector);
        vec2 radial=normalize(p.xy);
        float lift=pow(n,11.)*(.13+air*.15+.28*openIris);
        if(ink.w>=0.){
          float push=(band*1.08+openIris*.86);
          p.xy+=radial*push*ramp(3.43,4.91,length(p.xy));
          p.z+=.35*push;
        }
        float q=pathTime*1.31+25.*n;
        p+=vec3(radial*cos(q*1.5),sin(q))*lift;
        vec3 world=(modelMatrix*vec4(p,1.)).xyz;
        float spark=pow(.5+.5*cos(n*386.+time*3.+world.z*3.),12.);
        float trace=pow(.5+.5*sin(3.*a+pathTime*2.2+length(p.xy)*2.),12.);
        float alpha=(.31+.54*band+.41*kick+.61*trace+1.17*spark)*(.27+.73*ramp(-3.7,.4,world.z));
        vec3 hue=mix(vec3(.073,.63,1.32),vec3(1.46,.56,.061),ink.x);
        tint=mix(hue,vec3(1.1,1.3,1.42),.42*spark)*ink.z*alpha;
        gl_Position=project(p);
        gl_PointSize=clamp(pixels*(1.53+1.33*spark+.84*trace+lift)*11./max(1.,gl_Position.w),1.02,5.5);
      }`,{geometry:path.finish()})
  }
  const gears=[2.05,3.83,6.35].map((r,i)=>part(({rim,teeth,marks,line})=>{
    const z=[-.12,-1.37,-2.86][i],n=[66,112,168][i],color=i===1?0:1
    teeth(r,z,n,.15,color)
    rim(r-.07,z,color,.83)
    rim(r-.19,z+.09,0,.54)
    rim(r-.39,z+.12,1,.49)
    marks(r-.1,z,n*2,.25,0)
    for(let j=0;j<24;j++)line(j*TAU/24,r-.32,z+.1,(j+.7)*TAU/24,r-.32,z+.1,0,.7)
  }))
  const satellite=part(({teeth,rim,line,marks})=>{
    teeth(.665,.08,23,.134,1)
    rim(.63,.04,1,.71);rim(.488,.04,0,1.01);rim(.429,-.03,0,.43)
    rim(.155,.17,1,.8);rim(.098,.23,0,1.21)
    marks(.578,.12,69,.078,1)
    for(let j=0;j<7;j++){
      const a=j*TAU/7
      line(a,.147,.17,a+.33,.483,.04,0,.64)
      line(a+.07,.16,.17,a+.4,.483,.04,1,.3)
    }
  })
  const planets=Array.from({length:9},(_,i)=>{
    const p=i?satellite.clone():satellite
    const a=i*TAU/9
    p.position.set(Math.cos(a)*2.89,Math.sin(a)*2.89,.03)
    if(i)scene.add(p)
    return p
  })
  const iris=part(({line,rim,marks})=>{
    rim(3.89,.07,1,.52);rim(4.04,.01,0,.43);marks(4.13,.04,256,.15,0)
    for(let i=0;i<64;i++){
      const a=i*TAU/64,c=Number(i%4===0)
      for(const side of [-1,1]){
        line(a+.023*side,3.49,.31,a+.017*side,4.91,.11,c,.37,i)
        line(a+.017*side,4.91,.11,a,5.31,-.01,c,.81,i)
      }
      line(a,3.69,.35,a,5.43,-.05,c,.82,i)
      for(let j=0;j<7;j++){
        const r=4.54-.1*j
        line(a-.02,r,.32,a+.02,r,.32,c,j===0?1.16:.49,i)
      }
      line(a,5.52,-.21,a,6.67,-1.18,1,.23,i)
    }
  })
  const shields=Array.from({length:4},(_,j)=>part(({rim,marks})=>{
    const r=1.1+j*.105
    rim(r,0,j%2,1.47);rim(r+.049,0,0,.44);marks(r+.145,0,112,.105,1-j%2)
  }))
  const core=points(27700,`
    void main(){
      float t=fract(aSeed.x+.091*pathTime),a=TAU*aSeed.y;
      float ring=floor(aSeed.z*19.);
      float r=(.18+.72*t+.056*sin(5.*a+ring+pathTime))*(.88+.22*bass+.13*kick+.29*pulse);
      float phase=pathTime*(.72+ring*.037);
      vec3 p=vec3(cos(a+phase),sin(a+phase),.038*sin(6.*a+ring)+.038*aSeed.w)*r;
      p.yz=rot(ring*2.4+.32*phase)*p.yz;
      p.xy=rot(ring+phase*.71)*p.xy;
      gl_Position=project(p);
      gl_PointSize=pixels*(1.05+1.36*pow(aSeed.w,5.));
      tint=mix(vec3(.036,.83,1.34),ivory,step(.91,aSeed.w))*(.21+.66*t)*(.37+level(63.*aSeed.z));
    }`)
  points(30300,`
    void main(){
      float a=TAU*aSeed.x+(aSeed.w>.5?1.:-1.)*pathTime*.49;
      float t=fract(aSeed.z-.19*pathTime);
      float r=.69+t*t*8.;
      vec3 p=vec3(r*cos(a),r*sin(a),.61+.47*sin(13.*t+a)+aSeed.y*.83-1.1*t);
      gl_Position=project(p);gl_PointSize=pixels*(.78+2.*aSeed.w);
      tint=mix(ice,amber,step(.66,aSeed.y))*(.14+.46*level(aSeed.x*64.)+.41*air)*sin(t*PI);
    }`)
  fog('.1,.82,1.',2200,.4)
  let spin=0,open=0
  return {frame(s){
    spin+=s.dt*(.091+.18*s.bass+.12*s.mid+.51*s.pulse)
    open+=(s.pulse+s.surge*.5+s.kick*.24-open)*Math.min(1,s.dt*6)
    opening.value=open
    gears[0].rotation.z=spin
    gears[1].rotation.z=-spin*.63
    gears[2].rotation.z=.26*spin
    iris.rotation.z=-.31*spin
    planets.forEach((p,i)=>p.rotation.z=-spin*66/23+i*.31)
    shields.forEach((ring,i)=>ring.rotation.set(spin*(2+i),spin*(1+i*.72)+i,spin+i))
    core.rotation.y=.27*Math.sin(s.time*.6)
    orbit(s,12.08-.9*Math.sin(s.path*.38)-1.08*open,.38*Math.sin(s.path*.24)+.17,.24*Math.sin(.57*s.path+.63),[0,0,0],.85,.96)
  }}
}
