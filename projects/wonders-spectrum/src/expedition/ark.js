import {group,TAU,point,uniforms} from './space.js'
import {draft} from './draft.js'
import {guides} from './grips.js'
import {berth,shipyard} from './shipyard.js'

function ribs(){
  const extra=[],panels=[]
  const polar=(r,h,i,n=72)=>[r*Math.cos(TAU*i/n),h,r*Math.sin(TAU*i/n)]
  const line=(a,b,t=-.36,w=1)=>extra.push([a,b,t,w])
  function rim(r,y,h,w,n,shade){
    for(let i=0;i<n;i++){
      const u=polar(r,y,i,n),v=polar(r,y,i+1,n)
      const a=polar(r,y+h,i,n),b=polar(r,y+h,i+1,n)
      const p=polar(r-w,y,i,n),q=polar(r-w,y,i+1,n)
      panels.push([u,v,b,a],[u,v,q,p])
      line(u,v,shade,1.21);line(a,b,-.31,1.14);line(p,q,shade,.96)
      line(u,a);line(u,p)
      if(i%2===0)line(u,b,.37,.76)
      if(i%3===1)line(p,q,.62,1.51)
    }
  }
  rim(4.84,2.24,.42,.97,40,-.19)
  rim(4.63,3.24,.67,.59,40,-.46)
  rim(5.26,6.42,.87,1.68,48,-.45)
  rim(7.8,9.55,1.02,3.6,48,-.21)
  for(let j=0;j<12;j++){
    const a=TAU*j/12,x=Math.cos(a),z=Math.sin(a)
    const p=(r,y,w)=>[x*r-z*w,y,z*r+x*w]
    for(const s of [-1,1]){
      const rail=[[4.45,2.61],[4.41,3.3],[4.92,6.7],[7.36,9.68],[7.43,12.47]]
      for(let i=0;i<rail.length-1;i++){
        const u=p(...rail[i],s*.21),v=p(...rail[i+1],s*.21)
        line(u,v,-.16,1.28);line(u,p(...rail[i+1],-s*.21),-.48,.8)
      }
    }
    if(j%3===0){
      // 普通对接点保留桁架，太阳翼从四条径向主梁向外展开。
      for(const s of [-1,1]){
        for(let i=0;i<25;i++){
          const r=8.4+.75*i
          const pts=[p(r,11.52,s*.4),p(r+.69,11.52,s*.4),p(r+.69,11.18,s*3.06),p(r,11.18,s*3.06)]
          panels.push(pts)
          for(let k=0;k<4;k++)line(pts[k],pts[(k+1)%4],-.77,.88)
          for(let k=1;k<=3;k++)line(p(r,11.52-k*.085,s*(.4+k*.665)),p(r+.69,11.52-k*.085,s*(.4+k*.665)),-.47,.66)
          line(p(r,11.72,.21*s),p(r+.75,11.72,.21*s),.49,1.11)
          line(p(r,11.72,.21*s),p(r+.75,11.38,-.21*s),-.37,.83)
        }
      }
    }
  }
  return {extra,panels}
}

function latch(){
  const extra=[],panels=[]
  const line=(a,b,t=-.19,w=1.14)=>extra.push([a,b,t,w])
  for(const [y,r] of [[.05,.216],[.17,.236],[.55,.264],[.66,.197],[1.05,.18],[1.21,.3]]){
    for(let i=0;i<12;i++){
      const p=(i,r,h)=>[r*Math.cos(TAU*i/12),h,r*Math.sin(TAU*i/12)]
      line(p(i,r,y),p(i+1,r,y),y<.2?.62:-.18)
      if(!(i%2))line(p(i,r,y),p(i,r,y+.16),.45)
    }
  }
  for(const side of [-1,1]){
    const plate=[[-.13,.71],[.13,.71],[.106,1.41],[-.106,1.41]].map(([x,y])=>[x,y,side*.18])
    panels.push(plate)
    plate.forEach((a,i)=>line(a,plate[(i+1)%4]))
    line([0,1.09,side*.15],[0,1.68,side*.88],.62,1.62)
  }
  return {extra,panels}
}

export function ark(ctx,parent){
  const dock=group(parent)
  const upper=draft(ctx,dock,'elevator',{ark:[-.19,1.37],upperBerths:[.32,1.42]},
    {gain:.76,ghost:.041,detail:48,dust:2})
  upper.root.scale.setScalar(1.67)
  upper.root.position.set(0,16.53-41.8*1.67,0)
  draft(ctx,dock,{},{},{...ribs(),detail:38,gain:.82,shade:.59,dust:3})
  draft(ctx,dock,{},{},{...shipyard(),detail:61,gain:.87,shade:.56,dust:2,ghost:.033})
  const tray=draft(ctx,dock,{},{},{...berth(),detail:18,gain:.93,shade:.55,dust:2.2})
  const lock=draft(ctx,dock,{},{},{...latch(),detail:24,gain:.9,dust:4})
  const locks=guides.map((_,i)=>{
    if(!i)return lock.root
    const l=lock.root.clone();dock.add(l);return l
  })
  const u=uniforms({sealed:0})
  for(const lock of locks){
    ctx.points(1420,point+`
      uniform float sealed;
      void main(){
        float a=aSeed.x*TAU;
        float band=level(63.*aSeed.x);
        float y=.092+.046*aSeed.y+.416*step(.84,aSeed.z);
        vec3 p=vec3(.245*cos(a),y,.245*sin(a));
        vec3 c=mix(copper,vec3(.05,1.58,.86),sealed);
        float flash=.63*bell((sealed-.88)*8.);
        emit(p,c*(.19+.24*band+flash+.26*sealed),1.68+.94*band+2.27*flash);
      }`,{parent:lock,extra:u,seed:278,order:8})
  }
  ctx.points(19300,point+`
    uniform float sealed;
    void main(){
      float lane=floor(aSeed.x*64.),l=level(lane);
      float a=(lane+.88*aSeed.y)*TAU/64.;
      float r=4.53+.27*aSeed.z;
      float y=2.21-.25*l*sq(aSeed.w);
      float beam=bell(16.*(fract(a/TAU-travel*.17)-.5));
      vec3 c=mix(amber,vec3(.12,1.24,.92),sealed);
      emit(vec3(r*cos(a),y-.095,r*sin(a)),c*(.1+.34*l+.57*beam+.19*sealed),1.43+1.6*beam);
    }`,{parent:dock,extra:u})
  return (gap,grip)=>{
    dock.visible=gap<205
    if(!dock.visible)return
    dock.position.y=gap
    tray.root.position.y=.45*(1-grip)
    for(const [i,o] of locks.entries()){
      const [x,z]=guides[i]
      o.position.set(x,.802+.65*(1-grip),z)
      o.rotation.y=Math.atan2(x,z)
    }
    u.sealed.value=grip
  }
}
