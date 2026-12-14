import {Matrix4,Quaternion} from 'three';
import {vector as V,mix,smooth} from './sculpt.js';

const {min,max,sin,cos,exp,sqrt}=Math;
const vertical=V(0,1,0);

// 通过两条单位向量之间的弦长限制夹角。保留转向平面，超出的弯曲交给相邻关节。
function constrain(a,b,limit,share,temp){
  const dot=a.dot(b);
  if(dot>=1-.5*limit*limit)return;
  const chord=sqrt(2-2*dot);
  const f=1-limit/chord;
  temp.copy(a);
  if(share)a.lerp(b,.5*f).normalize();
  b.lerp(temp,share?.5*f:f).normalize();
}

export function createSwim(nodes){
  const n=nodes.length-1;
  const path=nodes.map(()=>V()),directions=nodes.slice(1).map(()=>V());
  const delayed=directions.map(()=>V());
  const cap=directions.map((_,j)=>.141-.027*smooth((j/n-.46)/.44));
  const from=V(),to=V(),target=V(),wave=V(),error=V(),temp=V();
  const turn=new Matrix4(),rotation=new Matrix4();
  const forward=V(),along=V(),side=V(),down=V(),initialSide=V(),initialFront=V();
  const transport=new Quaternion();
  let started=false,extension=0;

  function sample(view,step){
    const {phase,point}=view.pos[0];
    let time=phase,span=0;
    to.copy(point);
    path[0].copy(point);
    for(let j=1;j<=n;j++){
      while(span<step*j&&time>phase-9.8){
        from.copy(to);
        time-=.02;
        view.position(0,time,to);
        // 掠过镜头后，后身沿转弯外侧斜掠，尾梢逐渐回到中景。
        const bank=smooth((phase-time)/1.24)*smooth((to.z-.43)/1.04);
        to.x+=.184*bank;
        to.y-=.182*bank;
        to.z-=.214*bank;
        span+=from.distanceTo(to);
      }
      const t=(span-step*j)/max(1e-7,to.distanceTo(from));
      path[j].copy(to).lerp(from,max(0,t));
    }
  }

  function soloPath(view,clock){
    const {spin,mouse,portrait,aspect}=view;
    const {solo}=view.pos[0];
    const width=min(1,max(.64,.58*aspect));
    const yaw=spin[0]-.21*mouse[0]+.155*sin(.28*clock);
    rotation.makeRotationX(spin[1]+.127*mouse[1]).multiply(turn.makeRotationY(yaw));
    for(let j=0;j<=n;j++){
      const u=j/n,t=.60*clock-8.42*u;
      target.set(width*(.308-.996*u+.012*sin(5.1*u+clock*.31))+.031*portrait,
        -.035+(.089+.059*u+.033*portrait)*sin(t)+.393*portrait*(u-.46),
        (.241+.05*u)*cos(t));
      target.applyMatrix4(rotation);
      target.z-=.244+.32*(1-smooth((aspect-1)/.69));
      path[j].lerp(target,solo);
    }
  }

  function pose(view,clock,dt){
    const {dir,scale,solo,approach,motion,effort,answer}=view.pos[0];
    const reach=.116*motion+.052*effort;
    extension=mix(extension,reach,started?1-exp(-dt*3.9):1);
    const step=scale*mix(1.86+extension,1.89,solo)/n;
    if(solo<1)sample(view,step);
    if(solo>0)soloPath(view,clock);
    const predicted=from.copy(path[0]);
    // 波从肩后逐渐展开。它改变脊柱的方向，关节之间的距离保持不变。
    for(let j=0;j<n;j++){
      const u=(j+.5)/n;
      const left=max(0,j-4),right=min(n,j+5);
      target.subVectors(path[left],path[right]).normalize();
      const lead=(1-solo)*(1-smooth(u/.196))*(.45+.26*answer+.16*approach);
      target.lerp(dir,lead).normalize();
      const t=clock-10.67*u-.41*sin(4.1*u+.36*clock);
      const chordRatio=path[left].distanceTo(path[right])/((right-left)*step);
      const swing=smooth(u/.18)*(1-solo)*(1-.83*smooth((path[j].z-.57)/.84))
        *(.25+.75*smooth((chordRatio-.85)/.146));
      wave.set(.129*sin(t+.41),(.273+.397*u)*cos(t),(.168+.268*u)*sin(t));
      wave.addScaledVector(target,-wave.dot(target));
      target.addScaledVector(wave,swing).normalize();
      // 尾部的响应慢于肩颈，回头后可以顺势继续前游。
      const response=1-exp(-dt/(.028+.151*u*u));
      delayed[j].lerp(target,started?response:1).normalize();
      const tangent=directions[j].copy(delayed[j]);
      // 只修正垂直于当前方向的距离，让后身沿弧线滑行。
      error.subVectors(predicted,path[j]);
      error.addScaledVector(tangent,-error.dot(tangent));
      error.y*=1.23;
      const follow=mix(3.6-2.1*smooth((u-.51)/.46),1.4,solo)/scale;
      tangent.addScaledVector(error.clampLength(0,.155),follow).normalize();
      predicted.addScaledVector(tangent,-step);
    }
    // 双向分配急弯处的曲率，让整段腰身绕出长弧。
    for(let k=0;k<5;k++){
      for(let j=1;j<n;j++)constrain(directions[j-1],directions[j],cap[j]+.04*solo,true,temp);
      for(let j=n-1;j>0;j--)constrain(directions[j],directions[j-1],cap[j]+.04*solo,true,temp);
    }
    nodes[0].copy(path[0]);
    for(let j=0;j<n;j++){
      const tangent=directions[j];
      if(j)constrain(directions[j-1],tangent,cap[j]+.04*solo,false,temp);
      nodes[j+1].copy(nodes[j]).addScaledVector(tangent,-step);
    }
    started=true;
  }

  // 沿脊柱平行移动截面法向。龙身接近竖直时，左右两侧依旧保持连续。
  function frames(basis,view,clock,dt){
    const {phase,solo,bank}=view.pos[0];
    for(let j=0;j<=n;j++){
      const u=j/n;
      forward.subVectors(nodes[max(0,j-1)],nodes[min(n,j+1)]).normalize();
      if(!j){
        if(initialFront.lengthSq()){
          transport.setFromUnitVectors(initialFront,forward);
          side.copy(initialSide).applyQuaternion(transport);
        }else side.crossVectors(forward,vertical).normalize();
      }else side.applyQuaternion(transport.setFromUnitVectors(along,forward));
      const level=side.dot(vertical)*(j?.073:1-exp(-dt*9));
      side.applyAxisAngle(forward,level);
      down.crossVectors(side,forward).normalize();
      side.crossVectors(forward,down).normalize();
      if(!j){
        initialSide.copy(side);
        initialFront.copy(forward);
      }
      along.copy(forward);
      const roll=.24*sin(clock*.56-5.4*u)+.18*sin(phase*1.45-3.45*u)
        +.43*smooth((nodes[j].z-.97)/.63)+bank*(1-solo)*(.65-.62*u);
      basis[j].makeBasis(forward,down,side).multiply(turn.makeRotationX(roll)).setPosition(nodes[j]);
    }
  }
  return {pose,frames};
}
