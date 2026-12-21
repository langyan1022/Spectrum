import {T,TAU} from '../stage.js'
import {sculpture,palette} from '../../../dragon-phoenix/src/sculpt.js'
import {constellation,orient} from './brush.js'

const {sin,cos,hypot,PI}=Math
const width=3.58,span=2.89,dome=1.68
const scale=27,gilt=28,shield=29,crest=30,snake=31,fin=32

// 将蜂窝格的半径映射为穹顶的弧长，龟甲侧缘的六边纹不会被拉成长条。
function carapace({tube,oval}){
  const onShell=(x,z,h=0)=>{
    const r=hypot(x,z),angle=r*1.54
    const k=(r<1e-5?1.54:sin(angle)/r)*(1+h*.38)
    return [width*x*k,-.27-(dome+h)*cos(angle)-.31*h,span*z*k]
  }
  oval([0,-.27,0],[width,dome,span],scale,{steps:36,sides:48})
  for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){
    const ring=Math.max(Math.abs(q+r),Math.abs(q),Math.abs(r))
    if(ring>2)continue
    const x=.346*(q+.5*r),z=.3*r,seed=((q+2)*5+r+2)/25
    for(let band=0;band<2;band++){
      const ridge=[]
      for(let j=0;j<=12;j++){
        const a=TAU*(Math.floor(j/2)+.5)/6,b=a+PI/3
        const d=band?.146:.19,w=j%2?.5:0
        const i=x+d*((1-w)*cos(a)+w*cos(b)),k=z+d*((1-w)*sin(a)+w*sin(b))
        ridge.push([...onShell(i,k,.052),band?.007:.015])
      }
      tube(ridge,band?gilt:shield,{axis:[0,1,0],sides:5,steps:30,seed})
    }
    oval(onShell(x,z,.076),[.05,.048,.05],gilt,{seed,sides:6,steps:6})
  }
  for(let j=0;j<2;j++){
    const path=[]
    for(let i=0;i<=72;i++){
      const a=TAU*i/72,r=1.054+.019*cos(18*a)-j*.032
      path.push([width*r*cos(a),-.39-.153*j+.061*cos(9*a),span*r*sin(a),j?.024:.054])
    }
    tube(path,j?gilt:shield,{axis:[0,1,0],sides:7})
  }
}

const serpent=[
  [-.24,.38,-2.99,.01],[1.53,.19,-2.59,.122],[2.78,-.33,-1.32,.181],
  [2.32,-.91,1.64,.193],[.16,-.97,2.84,.214],[-2.48,-.38,2.31,.225],
  [-3.66,-.21,.46,.29],[-3.66,-1.24,-.71,.3],[-2.57,-2.19,-1.07,.291],
  [-1.21,-2.49,-.91,.254],[-.91,-3.06,-.45,.216],[-1.61,-3.57,.07,.195],
  [-2.24,-4.23,.31,.172],[-1.82,-4.97,.59,.154],[-.69,-5.32,.66,.148],
  [.37,-5.16,.51,.167],[.91,-4.94,.41,.174]
]

function warrior(){
  const art=sculpture(1214),{tube}=art
  carapace(art)
  // 龟首低掠水面。两道飞白往后延长，与蛇首的上弧相对。
  tube([[1.84,.08,0,.78],[2.92,-.39,0,.64],[3.5,-1.02,0,.506],
    [4.14,-1.46,0,.622,.694],[4.77,-1.53,0,.563,.601],[5.28,-1.431,0,.419,.473],[5.54,-1.25,0,.084,.119]],scale,
    {bone:t=>[0,1,T.MathUtils.smoothstep(t,.08,.57)],sides:21,steps:32})
  for(const side of [-1,1]){
    const edge=path=>path.map(([x,y,z,...r])=>[x,y,z*side,...r])
    tube(edge([[4.72,-1.83,.38,.024],[4.04,-1.99,.45,.094],[3.48,-2.13,.66,.079],
      [3.15,-2.49,.71,.042],[2.82,-2.64,.83,.002]]),gilt,{bone:1})
    tube(edge([[5.43,-1.43,.03,.028],[5.07,-1.24,.432,.049],[4.77,-1.14,.51,.02],
      [4.21,-.91,.57,.005]]),crest,{bone:1})
    for(let i=0;i<5;i++){
      const y=-1.51-i*.085
      tube(edge([[5.17,y+.1,.124,.007],[4.51,y,.472,.048],[3.85,y-.12,.519,.064],
        [3.31,y-.37,.61,.044],[2.53-i*.14,y-.41-.073*i,.81,.002]]),i===2?gilt:crest,{bone:1})
    }
    for(let j=0;j<2;j++){
      const x=j?-1.83:1.77,bone=(side<0?2:4)+j
      const arm=t=>[bone,bone+6,T.MathUtils.smoothstep(t,.3,.94)]
      tube(edge([[x,.01,1.09,.43],[x+.45,-.34,2.28,.447,.68],[x+.19,-.49,3.17,.37,.62],
        [x-.79,-.31,4.09,.28,.438],[x-2.05,.36,4.77,.021]]),fin,{axis:[0,1,0],bone:arm,sides:17})
      for(let i=0;i<5;i++){
        const s=i*.215
        tube(edge([[x+.79-s,-.51,2.59,.018],[x+.55-s,-.71,3.46,.036],
          [x-.47-s,-.43,4.18,.028],[x-1.76-s,.27,4.85,.003]]),crest,{bone:arm})
      }
    }
  }
  // 独立的运动链由甲缘传至蛇颈，尾端仍浸在水中。
  const coil=t=>{
    const u=Math.max(0,Math.min(4.999,t*16-7))*.4+Math.max(0,t*16-12)*.5
    const a=Math.min(3,Math.floor(u))
    const ids=[0,6,7,12,13]
    return [ids[a],ids[a+1],u-a]
  }
  tube(serpent,snake,{bone:coil,sides:20,steps:128})
  for(const side of [-1,1]){
    const ribbon=serpent.map(([x,y,z,r],j)=>[x,y-.7*r,z+side*.71*r,.015+.014*sin(PI*j/16)])
    tube(ribbon,crest,{bone:coil,sides:6,steps:96})
    tube([[.26,-5.13,.54,.029],[.72,-5.1,.48+side*.15,.054],
      [1.22,-4.92,.39+side*.128,.053],[1.68,-4.65,.26,.002]],gilt,{bone:13})
  }
  tube([[.32,-5.16,.55,.155],[.91,-5,.45,.255,.31],[1.39,-4.77,.33,.19],[1.73,-4.62,.26,.012]],snake,{bone:13})
  return art
}

export function turtle(ctx){
  const rig=palette(14),{bones,joint}=rig
  const paint=constellation(ctx,warrior(),rig,153000,0,`
    vec3 hue(){
      if(kind==28.)return mix(vec3(.67,.78,1.1),ivory,.38+.52*power)*1.57;
      if(kind==29.){
        float glint=bell(4.2*sin(PI*(t+tag-pathTime*.66)));
        return vec3(.19,.97,1.62)*(.87+.72*power)+ivory*glint*(.38+.76*power);
      }
      if(kind==30.)return vec3(.43,.88,1.54);
      if(kind==31.){
        float band=level(floor(6.99*t)*2.);
        float spark=bell(9.*sin(PI*(t*7.-pathTime*.84)));
        float spine=pow(.5+.5*cos(TAU*feature.y*3.+t*31.),4.);
        vec3 c=mix(vec3(.11,.43,1.42),vec3(.49,.34,1.22),t);
        return c*(.64+.63*sq(sin(t*82.)))+ivory*(.45+1.07*band)*spark*spine;
      }
      if(kind==32.)return vec3(.16,.46,.89);
      if(skin.y==1.)return mix(vec3(.047,.401,.79),vec3(.63,.78,.86),sq(t));
      return vec3(.044,.27,.67)*(.53+.55*sq(cos(feature.y*36.+t*8.)));
    }
  `)
  const heading=new T.Vector3(),pivot=new T.Vector3()
  let paddle=0
  return (cast,s)=>{
    const low=ctx.u.voices.value.x
    paddle+=s.dt*(1.56+.93*low+.37*cast.pull)
    const f=paddle,direction=cast.swim+.26*cos(f*.44)+.32
    heading.set(sin(direction),-.032+.059*sin(f*.73),cos(direction))
    orient(bones[0],cast.shell,heading,.147*sin(f*.57)+.072*sin(direction),.91+.044*low)
    cast.origins[0].set(0,-1.92,0).applyMatrix4(bones[0])
    cast.origins[0].y=Math.max(cast.origins[0].y,-5.42-.74*cast.tall)
    joint(1,0,pivot.set(2.28,-.12,0),.09*cos(f),.215*sin(f*.61),-.36-.109*low+.14*cos(f))
    const stretch=.76+.36*sin(f*.61)+.16*low
    bones[1].elements[12]+=heading.x*stretch
    bones[1].elements[14]+=heading.z*stretch
    for(let j=0;j<4;j++){
      const side=j<2?-1:1,phase=f+(j%2)*1.46+side*.27
      const x=j%2?-1.83:1.77
      joint(2+j,0,pivot.set(x,0,1.09*side),side*(.34*sin(phase)+.081*low),side*.56*cos(phase),.12*sin(phase))
      joint(8+j,2+j,pivot.set(x,-.41,3.08*side),side*.31*sin(phase-.94),side*.33*cos(phase-.86),0)
    }
    for(const [i,parent,k] of [[6,0,7],[7,6,10],[12,7,12],[13,12,14]]){
      const phase=.91*f-.62*(k-7)
      joint(i,parent,pivot.fromArray(serpent[k]),.125*cos(phase),.161*sin(phase*.8),.14*sin(phase)-.022*low)
    }
    paint()
  }
}
