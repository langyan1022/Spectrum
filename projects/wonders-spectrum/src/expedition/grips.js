import {T,TAU,score,attributes,point} from './space.js'
import {draft} from './draft.js'

// 四组缆索从舱肩外的抱索器穿过，每组一根主索、五根细索。
// 舱体宽 4.2、深 3.84、高 1.53。走行箱沿对角线向外伸出。
export const guides=[[-2.04,1.73],[2.04,1.73],[-2.04,-1.73],[2.04,-1.73]]
// 三组发射位置各排三车，近侧的零号车始终为跟拍对象。
export const banks=[[3.4,-2.55],[-7.65,-7.27],[5.15,-14.58]]
export const lanes=banks.flatMap(([x,z])=>[[-3.4,2.55],[3.4,2.55],[0,-3.38]].map(([a,b])=>[x+a,z+b]))
export const bundles=lanes.flatMap(([x,z])=>guides.map(([a,b])=>new T.Vector2(x+a,z+b)))
const ring=(cx,cz,y,r,n=16)=>Array.from({length:n},(_,i)=>
  [cx+r*Math.cos(i*TAU/n),y,cz+r*Math.sin(i*TAU/n)])
function bevel(w,d,c,y,x=0,z=0){
  return [[-w+c,d],[w-c,d],[w,d-c],[w,-d+c],[w-c,-d],[-w+c,-d],[-w,-d+c],[-w,d-c]]
    .map(([a,b])=>[x+a,y,z+b])
}

export function cabin(ctx,parent){
  const extra=[],verts=[],colors=[],lights=[]
  const edge=(a,b,tone=-.27,width=.92)=>extra.push([a,b,tone,width])
  const rim=(points,tone,width)=>points.forEach((p,i)=>edge(p,points[(i+1)%points.length],tone,width))
  function face(points,finish=0){
    for(let i=2;i<points.length;i++){
      verts.push(...points[0],...points[i-1],...points[i])
      colors.push(finish,finish,finish)
    }
  }
  function band(a,b,finish,tone,width=.88){
    rim(b,tone,width)
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      face([a[i],a[j],b[j],b[i]],finish)
      if(a.length<=8||i%4===0)edge(a[i],b[i],tone,width*.88)
    }
  }
  // 灰白舱壳、深色腰线、斜肩与顶盖。每一圈由俯视平面单独放样。
  let last
  for(const [w,d,c,y,paint,tone] of [
    [1.52,1.3,.47,-.799,1,-.49],[1.84,1.62,.51,-.63,1,-.57],
    [2.04,1.84,.465,-.396,1,-.63],[2.1,1.92,.48,-.329,0,-.11],
    [2.1,1.92,.48,-.256,0,-.15],[2.043,1.865,.452,-.212,1,-.49],
    [2.043,1.865,.452,.179,0,-.26],[2.1,1.92,.48,.22,0,-.23],
    [2.1,1.92,.48,.381,0,-.11],[1.785,1.618,.361,.732,0,-.14]
  ]){
    const next=bevel(w,d,c,y)
    if(last)band(last,next,paint,tone)
    else{face(next,1);rim(next,-.35,1.14)}
    last=next
  }
  const lip=bevel(1.38,1.22,.25,.731)
  band(last,lip,0,-.26)
  const panel=bevel(1.294,1.14,.21,.669)
  band(lip,panel,1,-.68);face(panel,1)
  for(const side of [-1,1]){
    // 顶板隔热瓦之间保留止水带，四角做下沉的检修孔。
    for(const x of [-1.54,1.54]){
      const z=side*1.12
      const collar=ring(x,z,.743,.132,10)
      face(collar,1);rim(collar,-.21,.72)
      rim(ring(x,z,.751,.071,10),.61,.81)
      edge([x-.057,.753,z],[x+.057,.753,z],-.42,1.)
    }
    for(const x of [-.94,.94]){
      for(const y of [.687,.714]){
        edge([x-.18,y,side*1.17],[x+.18,y,side*1.17],-.46,.61)
      }
    }
    for(const x of [-.88,-.44,0,.44,.88])edge([x,.677,-1.13],[x,.677,1.13],-.67,.57)
    for(let i=-10;i<=10;i++){
      const x=i*.094
      edge([x,.739,side*1.34],[x+.058,.739,side*1.34],-.74,1.5)
    }
    for(const z of [-.81,-.32,.32,.81])edge([-1.28,.677,z],[1.28,.677,z],-.63,.58)
    // 侧面的进风槽与梯形玻璃带沿斜肩内嵌。
    const vent=[[-.94,.66],[-.76,.49],[.83,.49],[1.,.66]].map(([z,y])=>[side*(2.456-.91*y),y,z])
    face(vent,1);rim(vent,-.32,.97)
    for(let j=-3;j<=3;j++)edge([side*1.87,.649,j*.22],[side*2.01,.5,j*.22],-.37,.87)
  }
  // 低矮横向窗带。每面十六个光源，顺着舱周依次读取频谱。
  for(let f=0;f<4;f++){
    const sign=f>1?-1:1,d=f%2?1.92:2.1,w=f%2?1.6:1.42
    const at=(x,y,s)=>f%2?[sign*x,y,sign*s]:[sign*s,y,-sign*x]
    // 分舱密封条、中心舱盖、定位标记与两侧的吊点。
    for(const side of [-1,1]){
      const x=side*w*.82
      const port=[at(x-.125,-.171,d-.044),at(x+.125,-.171,d-.044),
        at(x+.125,.096,d-.044),at(x-.125,.096,d-.044)]
      face(port,1);rim(port,-.49,.66)
      for(let k=0;k<5;k++){
        const y=.051-.042*k
        edge(at(x-.081,y,d-.037),at(x+.081,y,d-.037),-.42,.71)
      }
      edge(at(.32*side,.161,d-.036),at(.32*side,-.207,d-.036),-.46,.8)
      edge(at(.259*side,.158,d-.036),at(.259*side,-.21,d-.036),-.47,.48)
      for(let k=0;k<5;k++){
        const q=side*(.362+.059*k)
        edge(at(q,-.272,d+.012),at(q+.021*side,-.318,d+.012),.63,1.26)
      }
      for(const y of [-.17,.098]){
        edge(at(side*.307,y,d-.026),at(side*.263,y,d-.026),.62,1.49)
      }
    }
    for(const y of [-.15,.098]){
      edge(at(-.18,y,d-.036),at(.18,y,d-.036),-.48,.63)
    }
    for(let j=0;j<7;j++){
      const x=-.138+j*.046
      edge(at(x,-.078,d-.032),at(x,.037,d-.032),j===3?.57:-.63,.83)
    }
    for(let i=0;i<16;i++){
      const x=((i-7.5)*.102+Math.sign(i-7.5)*.051+(i<2?-.45:i>13?.45:0))*w/1.58
      const b=i===0||i===15?.087:.032
      const port=[at(x-b,.252,d+.008),at(x+b,.252,d+.008),at(x+b,.339,d+.008),at(x-b,.339,d+.008)]
      face(port,1);rim(port,-.62,.46)
      lights.push(...at(x,.299,d+.019))
    }
    for(const a of [-1,1]){
      const x=a*.69
      const strut=[at(x-.046,-.244,d+.011),at(x+.046,-.244,d+.011),
        at(x+.037,.186,d+.011),at(x-.037,.186,d+.011)]
      face(strut,2);rim(strut,.54,.78)
      for(const y of [-.19,.112])edge(at(x-.071,y,d+.02),at(x+.071,y,d+.02),.69,1.24)
      for(const h of [-.11,.024])edge(at(x+.051*a,h,d-.045),at(w*a,h,d-.045),-.39,.77)
      edge(at(a*1.12,.393,d-.009),at(a*1.03,.724,d-.291),-.43,.81)
    }
  }
  // 冰盾由独立的六边形构成，仰视可见外缘卡扣与多层底板。
  const shield=bevel(1.48,1.254,.441,-.816)
  face(shield,4);rim(shield,-.14,1.22)
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
    const x=i*.264,z=(j+.5*(i&1))*.305
    if(Math.abs(z)>1.1||Math.abs(x)+Math.abs(z)>2.02)continue
    const tile=ring(x,z,-.83,.168,6)
    rim(tile,(i+j)%7?-.47:.54,.72)
  }

  for(const [x,z] of guides){
    const sx=Math.sign(x),sz=Math.sign(z)
    const at=(l,h,d)=>[x+sx*(.736*l-.677*d),h,z+sz*(.677*l+.736*d)]
    const point=([l,y,d])=>at(l,y,d)
    function box(l,y,d,w,h,b,mat,tone){
      const row=dy=>[[l-w,d-b],[l+w,d-b],[l+w,d+b],[l-w,d+b]].map(([a,c])=>at(a,y+dy,c))
      const p=row(h),q=row(-h)
      face(p,mat);face(q,mat);rim(p,tone,.75);band(p,q,mat,tone,.8)
    }
    // 抱索立柱与油压夹臂
    for(const [r,y,h,mat,tone] of [[.23,-.71,1.38,1,-.46],[.275,.498,.11,0,-.21],
      [.217,.622,.164,1,-.36],[.173,.79,.065,2,.52],[.243,-.74,.113,1,-.31]]){
      band(ring(x,z,y,r),ring(x,z,y+h,r),mat,tone,.65)
    }
    const pod=(y,k)=>bevel(.46*k,.34*k,.1*k,y,.61).map(point)
    let prev=pod(-.594,.92)
    face(prev,1);rim(prev,-.22)
    for(const [y,k,mat] of [[-.514,1,1],[.336,1,0],[.46,.87,0]]){
      const next=pod(y,k);band(prev,next,mat,-.26,1.03);prev=next
    }
    face(prev,0)
    for(const v of [-1,1]){
      edge(at(1.081,-.386,.168*v),at(1.081,.236,.168*v),-.23,.93)
      edge(at(1.081,-.386,.168*v),at(1.081,-.386,.071*v),.55,.84)
    }
    for(let k=0;k<6;k++)edge(at(1.082,-.206+.067*k,-.086),at(1.082,-.206+.067*k,.086),-.41,.69)
    for(const y of [-.514,.336])box(.08,y,0,.58,.052,.296,0,-.18)
    for(const side of [-1,1]){
      const d=.354*side
      box(.418,-.074,d,.19,.303,.021,1,-.48)
      box(.41,-.071,d*1.09,.058,.232,.018,2,.51)
      for(const h of [-.261,.183]){
        edge(at(.22,h,d),at(.52,h,d*1.16),.45,1.02)
        edge(at(.22,h,d),at(-.49,h*.85,d*.7),.42,1.37)
        edge(at(-.46,h,d*.77),at(.07,-h,d),.58,1.)
      }
      for(let j=0;j<4;j++)edge(at(.726,.033*j+.095,d),at(.858,.033*j+.095,d),-.47,.64)
      edge(at(-.033,.84,d*.4),at(.41,.47,d*.73),.64,1.87)
      edge(at(.062,-1.116,d*.5),at(.733,-.53,d*.66),.56,1.41)
    }
    box(.09,-.883,.0,.079,.306,.208,2,.39)
    for(let j=0;j<5;j++)edge(at(.172,-1.17,-.178+j*.082),at(.172,-.62,-.178+j*.082),.72,.71)
    const [px,,pz]=at(.769,0,0)
    for(const h of [.47,-.6]){
      const outside=ring(px,pz,h,.206),inside=ring(px,pz,h+.025*Math.sign(h),.143)
      band(outside,inside,2,.46,.66);face(inside,1)
      for(let j=0;j<16;j+=2)edge(inside[j],inside[(j+7)%16],-.64,.66)
    }
  }
  const root=new T.Group()
  parent.add(root)
  const g=attributes(new T.BufferGeometry(),{position:[verts,3],grade:[colors,1]})
  ctx.add(g,ctx.material(score+`
    in vec3 position;in float grade;out vec3 local,view;flat out float mat;
    void main(){local=position;mat=grade;view=(modelViewMatrix*vec4(position,1.)).xyz;
      gl_Position=project(position);gl_Position.z+=.00016;}`,score+`
    in vec3 local,view;flat in float mat;out vec4 rgba;
    void main(){
      vec3 n=normalize(cross(dFdx(view),dFdy(view)));
      float k=.36+.55*sat(dot(n,normalize(vec3(-.5,.8,.43))));
      float rim=pow(1.-abs(dot(n,normalize(view))),2.);
      float scan=bell((fract(local.y*.38-travel*.43)-.5)*18.);
      vec3 c=vec3(.227,.387,.527)*k;
      if(mat==1.)c=vec3(.007,.019,.043)*k;
      if(mat==2.)c=vec3(.88,.387,.091)*k;
      if(mat==4.)c=vec3(.28,.46,.57)*(.74+.31*bass);
      c+=ice*(.084*scan+.067*rim);
      rgba=vec4(c,.7);
    }`,{depthWrite:true,depthTest:true,blending:T.NormalBlending}),root,T.Mesh,1)
  draft(ctx,root,{},{},{extra,detail:13,gain:.94,ghost:.044,dust:1.36,axis:[0,1,0,.6]})
  const leds=attributes(new T.BufferGeometry(),{position:[lights,3]})
  ctx.points(64,point+`
    in vec3 position;
    void main(){
      float id=float(gl_VertexID),l=level(id);
      float scan=pow(.5+.5*cos(id*.09817-travel*4.),12.);
      float scale=clamp(13./max(1.,project(position).w),.24,1.);
      emit(position,mix(ice,ivory,scan)*(.57+2.04*l+1.74*scan)*scale,(3.11+5.67*l+2.2*scan)*sqrt(scale));
    }`,{geometry:leds,parent:root,order:7})
  return root
}
