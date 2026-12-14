// One persistent 3D position and velocity per grain. Parcels distribute the
// restoring forces along the arms while each grain keeps its own inertia.
function makeClusterField(density) {
  const tau = Math.PI*2;
  let seed = 43671;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function normal() {
    return Math.sqrt(-2*Math.log(Math.max(.00001,random())))*Math.cos(tau*random());
  }
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const systems=[
    {x:-.05,y:.015,z:0,size:1,angle:.10,incline:.06,winding:1},
    {x:.97,y:-.16,z:.075,size:.235,angle:-.62,incline:-.23,winding:-1},
    {x:-.98,y:.28,z:-.025,size:.175,angle:.78,incline:-.61,winding:1}
  ];
  const parcels=[];
  let count=0;
  function add(kind,system,arm,r,a,z,length,width,height,n,band) {
    const parcel={kind,system,arm,r,a,z,length,width,height,band,
      start:count, end:count+Math.max(4,Math.round(n*density)),seed:random()*tau,
      lean:normal()*.32, mobility:.89+.22*random()};
    parcels.push(parcel); count=parcel.end;
    return parcel;
  }
  for (let system=0;system<systems.length;system++) {
    const mult=[1,.16,.085][system];
    for (let i=0;i<Math.ceil(175*mult);i++) {
      const compact=i%5===0?.48:1;
      const r=compact*Math.min(.32,Math.abs(normal())*.088+.009);
      add('core',system,0,r,random()*tau,compact*normal()*(.033+.012*(1-r)),.040*compact,.033*compact,.027*compact,50,Math.floor(random()*18));
    }
    const form=systems[system];
    const knots=Array.from({length:3},()=>Array.from({length:10},()=>.12+random()*.9));
    for (let i=0;i<Math.ceil(1040*mult);i++) {
      const pick=random();
      const arm=pick<.49?0:pick<.86?1:2;
      const diffuse=random()<.26;
      let r=random()<.32 ? knots[arm][Math.floor(random()*10)]+normal()*.044 : .065+1.04*random()**.83;
      r=clamp(r,.035,1.17);
      const spine=[.64,3.61,2.01][arm]+form.winding*(3.55*Math.log(1+4*r)-3.03);
      const branch=random()<.24 ? (.19+.065*Math.sin(6*r+arm)) : 0;
      const a=spine+branch+.12*Math.sin(8.4*r+arm*2.6)+normal()*(diffuse?.24:.055);
      const localThickness=.015+.029*r;
      const h=(.024*Math.sin(5*r+arm)+normal()*(diffuse?.046:.018))*(.6+.4*r);
      const band=Math.floor(clamp(19+29*(.70*r+.30*((arm+.4)/3)) + normal()*2,17,50));
      add('arm',system,arm,r,a,h,.035+.07*r,localThickness*(diffuse?1.8:.8),diffuse?.034:.016,47,band);
    }
    // Compact star-forming knots with a loosely bound outer population.
    for (let i=0;i<Math.ceil(184*mult);i++) {
      const arm=i%2;
      const r=clamp(knots[arm][i%10]+normal()*.038,.13,1.12);
      const a=[.64,3.61][arm]+form.winding*(3.55*Math.log(1+4*r)-3.03)+.12*Math.sin(8.4*r+arm*2.6)+normal()*.084;
      add('dust',system,arm,r,a,.038*Math.sin(a*2)+normal()*.034,.026+.024*r,.017,.020,38,47+Math.floor(random()*17));
    }
  }
  // Sparse tidal streams physically connect the edge of the disk to its companions.
  for (let side=0;side<2;side++) {
    for (let i=0;i<56;i++) {
      const u=(i+random())/56, s=systems[side+1], sign=side===0?1:-1;
      const x=(1-u)*(.52*sign)+u*s.x+.047*normal();
      const y=(1-u)*(.31*sign)+u*s.y+Math.sin(u*Math.PI)*.38*sign+.04*normal();
      const a=Math.atan2(y,x);
      add('stream',0,side,Math.hypot(x,y),a,u*s.z+.035*normal(),.048,.032,.029,17,41+Math.floor(random()*23));
    }
  }
  const positions=new Float32Array(count*3), velocities=new Float32Array(count*3);
  const local=new Float32Array(count*3), scatter=new Float32Array(count*3);
  // Four immutable appearance attributes: palette entry, diameter in model
  // units, luminosity, and material (star / gas / diffraction-bright star).
  const look=new Float32Array(count*4);
  for (const q of parcels) {
    for (let j=q.start;j<q.end;j++) {
      const k=j*3, v=j*4, size=systems[q.system].size;
      local[k]=normal()*q.length; local[k+1]=normal()*q.width; local[k+2]=normal()*q.height;
      const shell=.48+random()**1.9*1.68;
      scatter[k]=normal()*.73*shell; scatter[k+1]=normal()*.78*shell;scatter[k+2]=normal()*.95*shell;
      let hue;
      const tint=random();
      if (q.kind==='core') hue=tint<.50?0:tint<.83?1:6;
      else if (q.system===1) hue=tint<.54?4:tint<.80?5:6;
      else if (q.system===2) hue=tint<.45?2:tint<.76?3:1;
      else if (q.kind==='dust') hue=tint<.42?4:tint<.7?6:2;
      else {
        const warmth=.42+.30*Math.sin(q.a*1.9+q.r*4+q.arm)+.16*Math.cos(q.r*13);
        hue=tint<.56*(1-q.r)**2?1:tint<warmth?2:tint<.74?3:4;
        if(random()<.11) hue=6;
      }
      const kind=random(), gas=kind<.125, bright=kind>.9981 && q.kind!=='core';
      look[v]=hue;
      look[v+1]=(gas?(.031+.063*random()):bright?(.022+.018*random()):(.0011+.0056*random()**3))*Math.max(.52,Math.sqrt(size));
      look[v+2]=(gas?(q.kind==='core'?.040:.048)*(.55+random()):bright?.84:(.20+.63*random()**1.7))*(q.system?.84:1);
      look[v+3]=gas?1:bright?2:0;
    }
  }
  // 64 logarithmic frequency bands and three broad-band envelopes are springs.
  // A fast attack adds momentum. Silence removes the force and the grains settle.
  const nBands=67, force=new Float32Array(nBands), rate=new Float32Array(nBands);
  const slow=new Float32Array(nBands), previous=new Float32Array(nBands);
  let flow=0, initialized=false, resting=false, restTime=0;
  function update(dt,bands,levels,motion=1) {
    dt=clamp(dt,.001,.07);
    const steps=Math.ceil(dt/.015), h=dt/steps;
    let energy=0;
    for(let i=0;i<nBands;i++) {
      const input=i<64?bands[i]/255:levels[i-64];
      const v=clamp((input-.018)*1.6,0,1.2);
      energy=Math.max(energy,v);
      slow[i]+=(v-slow[i])*(1-Math.exp(-dt*2.1));
      const target=motion*(v*.72+Math.max(0,v-slow[i])*.72);
      rate[i]+=motion*Math.max(0,v-previous[i])*3.0; previous[i]=v;
      for(let s=0;s<steps;s++) {
        rate[i]+=(target-force[i])*99*h;
        rate[i]*=Math.exp(-10*h); force[i]+=rate[i]*h;
      }
    }
    restTime=energy<.0001?restTime+dt:0;
    if(resting && restTime>1.85) return false;
    const settle=restTime>1.85 || !initialized;
    if(settle) { force.fill(0); rate.fill(0); }
    resting=restTime>1.85;
    const low=Math.max(0,force[64]), mid=Math.max(0,force[65]), high=Math.max(0,force[66]);
    flow+=dt*(low*.24+mid*1.15+high*.72);
    // Analytic critically damped response to a moving equilibrium, stable even
    // if the browser drops frames. Grains carry momentum across onsets.
    const stiffness=15, decay=Math.exp(-stiffness*dt);
    const posCarry=(1+stiffness*dt)*decay, velCarry=dt*decay;
    const rebound=-stiffness*stiffness*dt*decay, drag=(1-stiffness*dt)*decay;
    for(const q of parcels) {
      const g=systems[q.system], localEnergy=Math.max(0,force[q.band]);
      const core=q.kind==='core', dust=q.kind==='dust'||q.kind==='stream';
      const root=low*(.46+.54*Math.exp(-q.r*3));
      const drive=q.mobility*(core?.36*localEnergy+.64*low:.64*localEnergy+.36*mid);
      const dissipation=dust?.75*localEnergy+.85*high:.20*high*(.25+q.r);
      const outward=core?1+1.20*drive:1+.13*root+.16*drive-.12*mid*q.r;
      const winding=g.winding*(q.arm===1?.79:1);
      // Each arm uncoils differentially along its length. The companion
      // disks have distinct local planes and independent centers of motion.
      const angle=q.a+winding*(core?drive*.40:drive*(.12+1.08*q.r)+mid*.22*q.r*q.r);
      const ca=Math.cos(angle), sa=Math.sin(angle);
      const rr=q.r*outward, sway=Math.sin(q.a*1.6+flow+q.arm);
      const vertical=q.z*(1+drive*(core?2.7:.65))+mid*.12*q.r*sway+(dust?.09*dissipation*Math.sin(q.seed+flow):0);
      const tangent=angle+winding*(core?.9:1.19), ct=Math.cos(tangent), st=Math.sin(tangent);
      const stretch=1+(core?.65:.91)*drive+dissipation*.52;
      const width=1+(core?.90:-.14)*drive+dissipation*.82;
      const loft=1+(core?2.1:1.05)*drive+dissipation;
      const scatterSize=core?.012*drive:.012*drive+dissipation*(dust?.176:.076);
      const spin=q.lean+flow*(dust?.93:.36);
      const cs=Math.cos(spin), ss=Math.sin(spin);
      const centerX=g.x+(q.system?mid*.10*Math.sign(g.x):0);
      const centerY=g.y+(q.system?mid*.09*Math.sin(q.system+flow):0);
      const centerZ=g.z+(q.system?low*.045*q.system:0);
      const cg=Math.cos(g.angle),sg=Math.sin(g.angle),ci=Math.cos(g.incline),si=Math.sin(g.incline);
      for(let j=q.start;j<q.end;j++) {
        const k=3*j, u=local[k]*stretch, v=local[k+1]*width;
        const du=scatter[k]*scatterSize, dv=scatter[k+1]*scatterSize;
        const px=rr*ca+ct*u-st*v+cs*du-ss*dv;
        const py=rr*sa+st*u+ct*v+ss*du+cs*dv;
        const pz=vertical+local[k+2]*loft+scatter[k+2]*scatterSize;
        const inclinedY=py*ci-pz*si;
        const x=centerX+g.size*(cg*px-sg*inclinedY);
        const y=centerY+g.size*(sg*px+cg*inclinedY);
        const z=centerZ+g.size*(py*si+pz*ci);
        if(settle) {
          positions[k]=x; positions[k+1]=y; positions[k+2]=z;
          velocities[k]=velocities[k+1]=velocities[k+2]=0;
        } else {
          const dx=positions[k]-x,dy=positions[k+1]-y,dz=positions[k+2]-z;
          positions[k]=x+dx*posCarry+velocities[k]*velCarry;
          positions[k+1]=y+dy*posCarry+velocities[k+1]*velCarry;
          positions[k+2]=z+dz*posCarry+velocities[k+2]*velCarry;
          velocities[k]=dx*rebound+velocities[k]*drag;
          velocities[k+1]=dy*rebound+velocities[k+1]*drag;
          velocities[k+2]=dz*rebound+velocities[k+2]*drag;
        }
      }
    }
    initialized=true;
    return true;
  }
  update(.016,new Uint8Array(64),new Float32Array(3));
  resting=true;restTime=2;
  return {count,positions,look,update};
}
