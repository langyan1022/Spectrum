function makeStellarEjecta(field) {
  const cap=3000, pool=Array.from({length:cap},()=>({life:0}));
  const vertices=new Float32Array(cap*2*7);
  let head=0, count=0, lowHistory=0, highHistory=0, kickDelay=0, hatDelay=0, clock=0, serial=0;
  let seed=90843;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function launch(x,y,z,vx,vy,vz,age,type,heat) {
    const p=pool[head];head=(head+1)%cap;
    Object.assign(p,{x,y,z,vx,vy,vz,life:age,span:age,type,heat});
  }
  function jets(power,n) {
    const phase=clock*4.3, directionX=-.22+.075*Math.sin(phase),directionY=.09*Math.cos(phase);
    for(let i=0;i<n;i++){
      const side=i%2?1:-1,spin=phase+(random()<.5?0:Math.PI)+.56*(random()-.5), radius=.022+.075*random()**2;
      const v=(.24+1.08*random()**.72)*(.79+.47*power);
      launch(-.045+.012*(random()-.5),.015+.012*(random()-.5),.009*side,
        v*(side*directionX+radius*Math.cos(spin)),v*(side*directionY+radius*Math.sin(spin)),v*side,
        .44+random()*.52,0,.52+random()*.55);
    }
  }
  function wisps(power) {
    if(!field.anchors.length) return;
    const packets=2+Math.floor(Math.min(1,power)*2);
    for(let j=0;j<packets;j++) {
      const index=field.anchors[(serial++*173+Math.floor(random()*27))%field.anchors.length]*3;
      const x=field.positions[index],y=field.positions[index+1],z=field.positions[index+2];
      const d=Math.max(.2,Math.hypot(x+.045,y-.015)),nx=(x+.045)/d,ny=(y-.015)/d;
      const tilt=(random()-.43)*.41;
      for(let i=0;i<27;i++){
        const s=.23+.62*random(),r=.31+.11*random();
        launch(x+(random()-.5)*.018,y+(random()-.5)*.018,z+.009*(random()-.5),
          s*(nx*r-ny)+.022*(random()-.5),s*(ny*r+nx)+.022*(random()-.5),s*tilt+.06*(random()-.5),
          .27+.43*random(),1,.40+random()*.52);
      }
    }
  }
  function update(dt,bands,levels,playing,motion) {
    clock+=dt;kickDelay-=dt;hatDelay-=dt;
    const energy=(lo,hi)=>{
      let sum=0;
      for(let i=lo;i<hi;i++)sum+=(bands[i]/255)**2;
      return sum/(hi-lo);
    };
    const low=energy(2,18)*.65+levels[0]*.35, high=energy(43,62)*.55+levels[2]*.45;
    if(playing && motion>.5) {
      if(low>.065) jets(low,Math.floor(dt*low*1600));
      if(low>.085 && low-lowHistory>Math.max(.020,lowHistory*.115) && kickDelay<=0){
        jets(Math.min(1.4,low*2.3),Math.round(120+low*210));kickDelay=.22;
      }
      if(high>.038 && high-highHistory>Math.max(.011,highHistory*.12) && hatDelay<=0) {
        wisps(Math.min(1.3,high*2.5));hatDelay=.14;
      }
    }
    lowHistory+=(low-lowHistory)*(1-Math.exp(-dt*5.5));
    highHistory+=(high-highHistory)*(1-Math.exp(-dt*7));
    count=0;
    for(const p of pool) {
      if(p.life<=0)continue;
      p.life-=dt;if(p.life<=0)continue;
      const t=1-p.life/p.span;
      if(p.type===1) {
        const ax=-p.vy*.95,ay=p.vx*.95;
        p.vx+=ax*dt;p.vy+=ay*dt;p.vz-=.12*dt;
      } else {
        const bend=Math.sign(p.vz)*.37*Math.sin(7*t+clock*2);
        p.vx+=bend*dt;p.vy+=.16*Math.cos(t*8+clock)*dt;p.vz*=Math.exp(-dt*.57);
      }
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
      const tail=(p.type?.075:.047)*(.75+.4*t);
      const light=p.heat*(1-t)**.7;
      const r=p.type?.45+.24*(1-t):1,g=p.type?.75:.46+.48*(1-t),b=p.type?1:.17+.54*(1-t);
      for(let j=0;j<2;j++){
        const k=count++*7, back=j?0:tail, gain=light*(j?1:.075);
        vertices[k]=p.x-p.vx*back;vertices[k+1]=p.y-p.vy*back;vertices[k+2]=p.z-p.vz*back;
        vertices[k+3]=r*gain;vertices[k+4]=g*gain;vertices[k+5]=b*gain;vertices[k+6]=j?(p.type?2.15:3.75):.6;
      }
    }
  }
  return {vertices,update,get count(){return count;}};
}
