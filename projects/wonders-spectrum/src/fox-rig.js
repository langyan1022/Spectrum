import {T,TAU,clamp} from './stage.js'
import {smooth} from './fox-motion.js'

const {sin,cos}=Math
const V=T.Vector3,segments=32
const mix=(a,b,u)=>a+(b-a)*u
function cubic(a,b,c,d,t){
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}

// 足迹相对肩、髋的水平距离与离地高度。接触云面的行程与云层移动速度相同。
const fore=[[-1.04,.09],[-.04,.09],[.96,.144],[.86,.65],[.21,.99],[-.77,.92],[-1.68,.56],[-1.56,.24]]
const hind=[[-1.29,.09],[-.29,.09],[.71,.12],[1.64,.46],[1.93,.89],[1.36,1.06],[.27,.86],[-1.31,.48]]
function paw(track,t,k){
  const a=t*8,i=Math.floor(a)
  return cubic(track[(i+7)%8][k],track[i%8][k],track[(i+1)%8][k],track[(i+2)%8][k],a-i)
}

// 每条空间曲线共用一排截面。GPU 上的毛发和光丝读取同一组位置与方向。
function curves(u){
  const texels=new Float32Array(segments*(3*15+9)*4)
  const texture=new T.DataTexture(texels,segments,3*15+9,T.RGBAFormat,T.FloatType)
  texture.needsUpdate=true
  u.skeleton={value:texture}
  const d=new V(),x=new V(),z=new V(),lateral=new V()
  const spine=Array.from({length:segments},()=>new V())
  const size=new Float32Array(segments),width=new Float32Array(segments)
  function store(i,p,r){
    texels[i]=p.x;texels[i+1]=p.y;texels[i+2]=p.z;texels[i+3]=r
  }
  function write(row,points,reference,scale){
    z.copy(reference)
    for(let i=0;i<segments;i++){
      d.subVectors(points[Math.min(segments-1,i+1)],points[Math.max(0,i-1)]).normalize()
      x.crossVectors(d,z).normalize()
      z.crossVectors(x,d).normalize()
      const base=(row*segments*3+i)*4
      store(base,points[i],scale?size[i]:1)
      store(base+segments*4,x,scale?width[i]:1)
      store(base+segments*8,z,0)
    }
  }
  function skin(row,knots,v){
    const last=knots.length-1
    for(let i=0;i<segments;i++){
      const f=last*i/(segments-1),j=Math.min(last-1,Math.floor(f)),t=f-j
      const a=knots[Math.max(j-1,0)],b=knots[j],c=knots[j+1],d=knots[Math.min(j+2,last)]
      const axis=k=>cubic(a[k],b[k],c[k],d[k],t)
      const p=spine[i].set(axis(0),axis(1),axis(2))
      p.y-=1.85
      p.applyQuaternion(v.rotation).add(v.origin)
      p.y+=1.85
      size[i]=Math.max(.007,axis(3))
      width[i]=Math.max(.007,cubic(a[4]??a[3],b[4]??b[3],c[4]??c[3],d[4]??d[3],t))
    }
    write(row,spine,lateral.set(0,0,1).applyQuaternion(v.rotation),true)
    return spine[segments-1]
  }
  // 尾尖轨迹用等时间间隔采样，固定保留最近约 0.7 秒。
  const previous=new V(),now=new V()
  function trace(j,tip,step,fraction,first){
    const start=(45+j)*segments*4
    if(first){
      for(let k=0;k<segments;k++)store(start+k*4,tip,0)
      return
    }
    if(step){
      previous.fromArray(texels,start)
      texels.copyWithin(start+4*step,start,start+4*(segments-step))
      for(let k=1;k<=step;k++){
        now.lerpVectors(tip,previous,(k-1+fraction)/(step+fraction))
        store(start+4*k,now,0)
      }
    }
    store(start,tip,0)
  }
  return {skin,write,trace,texture}
}

// 九条尾巴各自保存运动状态。尾根受脊椎驱动，每节保持长度，尾尖延迟跟随。
function foxTails(table){
  const make=()=>Array.from({length:segments},()=>new V())
  const ribbons=Array.from({length:9},()=>({points:make(),dir:make(),amplitude:0}))
  const target=new V(),delta=new V(),axis=new V(),prev=new V()
  let first=true,interval=0
  return (s,v,root)=>{
    const dt=Math.min(.062,s.dt)
    const c=v.clock
    interval+=45*dt
    const steps=Math.floor(interval)
    interval-=steps
    const rest=1-v.run
    const face=smooth(.34,.995,sin(v.angle))
    const flair=smooth(-.74,.094,v.phase)*(1-smooth(1.04,2.74,v.phase))
    const sweepBack=v.run*(1-flair)*(.5+.5*sin(1.46*c+.3))
    const span=1.21+.15*rest+.6*face-.48*sweepBack+.097*v.thrust
    const elevation=.55+.21*rest+.11*flair-.29*sweepBack
    const fan=Math.PI/2-(Math.PI/2-elevation)*Math.tanh(1.65*cos(v.angle))+.149*flair*v.bend
    for(let j=0;j<9;j++){
      const r=ribbons[j],h=j/8
      const p=r.points
      const amp=r.amplitude
      p[0].copy(root)
      const sweep=(h-.5)*2
      const shine=.5+.5*sin(c*.84+2.75*j)
      const band=v.bands[j]
      r.amplitude+=(band-amp)*(1-Math.exp(-dt*(band>amp?12:3.5)))
      const length=(6.06+cos(2.78*j)*.59+.66*amp+.49*flair+.3*shine+.59*sweepBack)/(segments-1)
      for(let k=1;k<segments;k++){
        const t=k/(segments-1),rise=smooth(.0,.28,t)
        const waving=sin(7.28*t-c*(2.03+.016*j)+.81*j+.71*sin(1.24*c+sweep))
        const flutter=sin(12.3*t-3.3*c+1.13*j)*t*t
        const curl=sin(1.71*c+.77*j+3.1*t)+.51*cos(v.angle)
        const a=fan-.48*cos(v.angle)*(1-rise)+sweep*span*(.51+.49*rise)+
          (.49+.077*rest-.16*flair)*waving+.55*flutter+(1.13-.5*flair)*t*t*curl+.11*amp
        const depth=sin(2.51*j+.67*c+3.9*t)*(.36+.22*flair)+.31*t*curl
        target.set(cos(a),sin(a),depth-sin(v.angle)*(.35+.81*(1-rise)+.16*face))
        if(p[k-1].y<.93)target.y+=2.28*(.93-p[k-1].y)
        target.normalize()
        if(first)r.dir[k].copy(target)
        else if(dt>0){
          delta.subVectors(p[k],p[k-1])
          if(delta.lengthSq()>.0001)delta.normalize()
          target.lerp(delta,(.12+.27*t)*dt/(.019+dt)).normalize()
          r.dir[k].lerp(target,-Math.expm1(-dt*(21/(.51+2.48*t)))).normalize()
        }
        if(k>1)r.dir[k].lerp(prev,first?.18:-Math.expm1(-dt*3.6)).normalize()
        prev.copy(r.dir[k])
        p[k].copy(p[k-1]).addScaledVector(r.dir[k],length)
      }
      table.write(6+j,p,axis.set(0,0,1),false)
      table.trace(j,p[segments-1],steps,interval,first)
    }
    first=false
  }
}

function foot(i,v,joint){
  const rear=i>=2,side=i%2?1:-1
  const [x,y,z]=joint
  const t=(v.step+1+side*.068-(rear?.327:0))%1
  const track=rear?hind:fore
  const offset=(rear?.08:-.11)+side*.172
  const dx=mix(offset,paw(track,t,0),v.run)
  const height=mix(.103,Math.max(.1,paw(track,t,1)),v.run)
  const stretch=v.stretch
  const grab=rear?mix(-.68,1.88,stretch):mix(.37,-1.86,stretch)
  const stride=mix(dx,grab+side*.19,v.glide)
  const sole=mix(height,rear?.55+.44*stretch:.46+.7*stretch,v.glide)
  const footZ=z+side*(.024+.13*v.glide)-.034*v.bend
  // 前臂向后屈，膝关节向前收，跗关节反向发力。
  const len=Math.hypot(stride,y-sole)
  const reach=clamp((2.51-len)/1.11)
  const fold=reach*(rear?-.72:.53)*mix(rear?.65:.21,1,v.run)
  const knee=x+stride*.39+fold
  const ankle=x+stride*.74+(rear?.46:-.074)*reach
  const pad=x+stride
  const heel=sole+.224+.27*reach
  const flex=clamp((height-.12)*1.3)*(1-v.glide)
  return [
    [x,y+.18,z,rear?.343:.261,rear?.266:.212],
    [mix(x,knee,.47),mix(y,sole,.16),z+side*.041,rear?.359:.236,rear?.249:.176],
    [knee,mix(y,sole,.39),z+side*.075,rear?.23:.156,rear?.185:.118],
    [ankle,mix(y,sole,.68),footZ,.114,.097],
    [pad+.061,mix(heel,sole,.59),footZ,.081,.077],
    [pad,sole+.024,footZ,.101,.12],
    [pad-.158+.04*flex,sole+.024+.078*flex,footZ,.093,.114],
    [pad-.271+.06*flex,sole+.019+.15*flex,footZ,.029,.071]
  ]
}

export function foxRig(ctx){
  const {u}=ctx
  const table=curves(u)
  const head=new T.Matrix4(),neck=new T.Quaternion(),turn=new T.Euler(0,0,0,'YXZ')
  const headAt=new V(),root=new V(),axes=new V(1,1,1)
  const fire=Array.from({length:12},()=>new T.Vector4(0,0,0,8))
  const feet=[false,false,false,false]
  u.head={value:head};u.prints={value:fire}
  const tails=foxTails(table)
  let serial=0
  return (s,v)=>{
    const c=v.clock,phase=TAU*v.step,walk=v.run*(1-v.glide)
    const breath=.064*sin(c*2.32)+.027*sin(3.75*c+.4)
    const arch=walk*cos(phase-1.87)
    const flex=walk*sin(phase+.85)
    const dive=.45*v.gather+.31*v.land
    const y=1.86+breath+.15*walk*cos(phase+1.39)+.06*walk*cos(2*phase-2.61)-dive
    const reach=1.01-.133*arch+.16*v.stretch
    const chest=[-reach,y+.101-.18*flex+.23*v.stretch,-.16*v.bend+.052*sin(phase)*walk]
    const hips=[reach,y+.024+.125*flex,.05*v.bend-.069*sin(phase-.47)*walk]
    const [cx,cy,cz]=chest,[hx,hy,hz]=hips
    root.copy(table.skin(0,[
      [cx-.51,cy+.049,cz,.082],[cx-.22,cy,cz,.497,.412],[cx+.14,cy-.024,cz,.62,.47],
      [-.36,y+.033+.112*arch,.0,.52,.385],[.23,y+.138+.13*arch,.134*v.bend,.395,.32],
      [hx-.38,hy+.131,hz,.444,.375],[hx,hy+.066,hz,.496,.46],[hx+.416,hy+.091,hz,.192,.18]
    ],v))
    const aim=.5+.5*sin(c*.86+.47*sin(c*1.83))
    const headX=cx-.896-.307*v.run-.109*v.stretch+.09*flex
    const headY=cy+1.12-.62*v.run+.12*flex+.12*aim+.21*v.gather+.13*v.stretch
    const headZ=cz-.17*v.bend+.178*sin(c*1.36)*v.side
    headAt.copy(table.skin(1,[
      [cx+.21,cy+.11,cz,.39],[cx-.23,cy+.121,cz,.61,.481],
      [mix(cx,headX,.59),mix(cy,headY,.52),mix(cz,headZ,.56),.545,.472],
      [mix(cx,headX,.84),mix(cy,headY,.88),headZ,.424,.375],
      [headX,headY,headZ,.261,.292]
    ],v))
    const glance=(.11+.45*aim)*(1-v.run)+.14*sin(c*1.37+.14)*v.run
    turn.set(.014*sin(c*2.4)-.056*v.bend,glance*cos(v.angle)+.081*v.bend-.09*v.arc*cos(v.angle),
      .072*sin(c*1.61)-.081-.085*flex+.17*v.gather+.127*v.land+.252*v.arc)
    neck.setFromEuler(turn).premultiply(v.rotation)
    head.compose(headAt,neck,axes)
    for(const ember of fire){
      ember.w+=s.dt
      if(ember.w>1.13)continue
      ember.x+=s.dt*v.speed*7.96*cos(v.angle)
      ember.z-=s.dt*v.speed*7.96*sin(v.angle)
    }
    for(let i=0;i<4;i++){
      const base=i<2?chest:hips
      const knots=foot(i,v,[base[0],base[1],base[2]+(i%2?.334:-.334)])
      const toe=table.skin(2+i,knots,v)
      const down=toe.y<.216&&v.run>.22
      if(down&&!feet[i])fire[serial++%fire.length].set(toe.x,.04,toe.z,0)
      feet[i]=down
    }
    tails(s,v,root)
    table.texture.needsUpdate=true
  }
}
