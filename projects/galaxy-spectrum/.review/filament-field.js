// Radiance-stratified material samples from the original spiral. Each entry
// becomes a moving 3D grain. The renderer receives coordinates and radiance.
function makeClusterField(density) {
  let seed=764301;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const normal=()=>rand()+rand()+rand()+rand()-2;
  const table=atob(starSeeds);
  const mainCount=Math.floor(table.length/7*density);
  const homes=[[-.045,.015,0,1,.06,.085],[.995,-.17,.08,.218,-.38,-.62],[-.99,.28,-.045,.158,-.67,.78]];
  const fractions=[1,.067,.042], capacity=fractions.reduce((n,f)=>n+Math.floor(f*mainCount),0);
  const systems=[];
  const parcels=[], offsets=new Float32Array(capacity*6), data=new Float32Array(capacity*4), anchors=[];
  let total=0;
  for(let system=0;system<3;system++) {
    const groups=new Map(), frac=fractions[system], start=total;
    const n=Math.floor(mainCount*frac);
    const home=homes[system],tilt=home[4],orientation=home[5];
    systems.push({first:start,count:n,center:home.slice(0,3),
      axis:[Math.sin(orientation)*Math.sin(tilt),-Math.cos(orientation)*Math.sin(tilt),Math.cos(tilt)]});
    for(let i=0;i<n;i++) {
      const j=((i+[0,19873,30187][system])%(table.length/7))*7;
      const x=((table.charCodeAt(j)+256*table.charCodeAt(j+1))/65535-.5)*2.64;
      const y=((table.charCodeAt(j+2)+256*table.charCodeAt(j+3))/65535-.5)*2.64*(system===1?-1:1);
      const r=Math.hypot(x,y), a=Math.atan2(y,x);
      const dust=r>.20 && rand()<.116;
      const kind=r<.195?'core':dust?'dust':'arm';
      const ri=Math.floor(r*60), ai=Math.min(63,Math.floor((a+Math.PI)*64/(2*Math.PI)));
      const key=(ri*64+ai)*3+(kind==='core'?0:dust?2:1);
      let group=groups.get(key);
      if(!group) {
        group={kind,system,ri,ai,ids:[],r:(ri+.5)/60,a:(ai+.5)*2*Math.PI/64-Math.PI};
        groups.set(key,group);
      }
      group.ids.push(i);
      const layer=rand();
      const z=normal()*(dust?.029:layer<.17?.012:.0017)+.012*Math.sin(2*a+r*4)*r;
      const R=table.charCodeAt(j+4)/255,G=table.charCodeAt(j+5)/255,B=table.charCodeAt(j+6)/255;
      const flare=layer>.99952 && r>.19;
      const k=(start+i)*6;
      offsets[k]=x;offsets[k+1]=y;offsets[k+2]=z;offsets[k+3]=normal();offsets[k+4]=normal();offsets[k+5]=normal();
      const gain=(dust?1.08:1)*(system?homes[system][3]**2/frac:1);
      const rgb=system===1?[.40*R+.26*B,.55*R+.43*G,.42*G+.65*B]:
                system===2?[R*.91+B*.17,G*.66+R*.12,B*.82+G*.15]:[R,G,B];
      const localDensity=Math.max(.24,Math.max(R,G,B)**2);
      const width=flare?-(.024+rand()*.031):dust||layer<.115?.0024:.0070/(localDensity*Math.sqrt(density));
      const v=(start+i)*4;
      const luma=.26*rgb[0]+.53*rgb[1]+.21*rgb[2];
      const cool=.13*Math.max(0,Math.min(1,(r-.25)*2))*Math.max(0,Math.cos(2*a+.8));
      data[v]=Math.max(0,luma+(rgb[0]-luma)*1.32-cool*rgb[0])*gain;
      data[v+1]=Math.max(0,luma+(rgb[1]-luma)*1.32+.19*cool)*gain;
      data[v+2]=Math.max(0,luma+(rgb[2]-luma)*1.32+cool*.58)*gain;
      data[v+3]=width*(system?homes[system][3]/Math.sqrt(frac):1);
    }
    for(const q of groups.values()) {
      q.start=total;q.end=total+q.ids.length;q.sourceOffset=start;
      parcels.push(q);total=q.end;
    }
  }
  const count=total, positions=new Float32Array(3*count), look=new Float32Array(4*count);
  const local=new Float32Array(3*count), rest=new Float32Array(3*count), scatter=new Float32Array(3*count);
  const lattice=new Map();
  function node(system,ri,ai) {
    ai=(ai+64)%64;
    const key=(system*100+ri)*64+ai;
    if(lattice.has(key))return lattice.get(key);
    const r=ri/60,a=ai*Math.PI/32-Math.PI,home=homes[system];
    const q={r,a,system,core:Math.exp(-Math.pow(r/.235,2)),bass:3+13*Math.min(1,r/.28),
      middle:19+23*Math.min(1,r)+2.3*Math.sin(2*a),high:48+12*(.5+.5*Math.cos(2*a-3*r)),
      ca:Math.cos(a),sa:Math.sin(a),cs:Math.cos(home[5]),sn:Math.sin(home[5]),ci:Math.cos(home[4]),si:Math.sin(home[4]),
      pose:new Float32Array(5),velocity:new Float32Array(5)};
    const azimuth=system===1?-a:a;
    q.armMix=.5+.5*Math.cos(azimuth-4.9*Math.log(r+.17)+.24);
    const radialBin=Math.min(7.999,r*7.5);
    q.armBin=Math.floor(radialBin);q.armFraction=radialBin-q.armBin;
    lattice.set(key,q);return q;
  }
  for(const q of parcels) {
    const h=homes[q.system],ca=Math.cos(h[5]),sa=Math.sin(h[5]),ci=Math.cos(h[4]),si=Math.sin(h[4]);
    q.corners=[node(q.system,q.ri,q.ai),node(q.system,q.ri+1,q.ai),
      node(q.system,q.ri,q.ai+1),node(q.system,q.ri+1,q.ai+1)];
    q.axis=[sa*si,-ca*si,ci];q.scale=h[3];
    for(let i=0;i<q.ids.length;i++) {
      const id=q.sourceOffset+q.ids[i],j=q.start+i,k=3*j,x=offsets[6*id],y=offsets[6*id+1],z=offsets[6*id+2];
      local[k]=Math.hypot(x,y)*60-q.ri;local[k+1]=(Math.atan2(y,x)+Math.PI)*32/Math.PI-q.ai;local[k+2]=z*h[3];
      const iy=y*ci-z*si;
      rest[k]=h[0]+h[3]*(ca*x-sa*iy);rest[k+1]=h[1]+h[3]*(sa*x+ca*iy);rest[k+2]=h[2]+h[3]*(y*si+z*ci);
      scatter[k]=offsets[6*id+3];scatter[k+1]=offsets[6*id+4];scatter[k+2]=offsets[6*id+5];
      for(let a=0;a<4;a++)look[4*j+a]=data[4*id+a];
    }
    if(!q.system && q.kind==='dust' && q.r>.63 && q.r<1.06 && q.ids.length>=3) anchors.push(q.start);
    delete q.ids; delete q.sourceOffset;
  }
  const nodes=[...lattice.values()];
  const force=new Float32Array(67), speed=new Float32Array(67), slow=new Float32Array(67), prev=new Float32Array(67);
  const target=new Float32Array(5), coeff=new Float32Array(20), drive=new Float32Array(3);
  const armWaves=[new Float32Array(9),new Float32Array(9)];
  const armBands=[[19,36],[36,54]];
  function advanceArms(dt,bands,motion) {
    // A chain of damped responses carries a spectral change from root to tip.
    const follow=1-Math.exp(-dt/.085);
    for(let arm=0;arm<2;arm++){
      const wave=armWaves[arm],[lo,hi]=armBands[arm];
      let power=0,peak=0;
      for(let i=lo;i<hi;i++){const x=bands[i]/255;power+=x*x;peak=Math.max(peak,x);}
      const input=motion*Math.min(1.15,.84*Math.sqrt(power/(hi-lo))+.55*peak);
      for(let i=wave.length-1;i>0;i--)wave[i]+=(wave[i-1]-wave[i])*follow;
      wave[0]+=(input-wave[0])*(1-Math.exp(-dt/.065));
    }
  }
  const read=k=>{const j=Math.floor(k);return force[j]+(force[j+1]-force[j])*(k-j);};
  let flow=0,ready=false,quiet=0,asleep=false;
  function update(dt,bands,levels,motion=1) {
    dt=Math.max(.001,Math.min(.075,dt));
    const steps=Math.ceil(dt/.014),h=dt/steps,attenuation=Math.exp(-11*h);
    let max=0;
    for(let i=0;i<67;i++) {
      const input=i<64?bands[i]/255:levels[i-64];
      const v=Math.max(0,Math.min(1.25,(input-.018)*1.6));
      max=Math.max(max,v);slow[i]+=(v-slow[i])*(1-Math.exp(-2.4*dt));
      const t=motion*(.7*v+.65*Math.max(0,v-slow[i]));
      speed[i]+=motion*2.8*Math.max(0,v-prev[i]);prev[i]=v;
      for(let s=0;s<steps;s++){speed[i]=(speed[i]+(t-force[i])*125*h)*attenuation;force[i]+=speed[i]*h;}
    }
    quiet=max<.0001?quiet+dt:0;
    if(asleep && quiet>1.85) return false;
    const settle=!ready||quiet>1.85;
    if(settle){force.fill(0);speed.fill(0);for(const arm of armWaves)arm.fill(0);}
    else advanceArms(dt,bands,motion);
    asleep=quiet>1.85;
    const low=force[64],mid=force[65],high=force[66];
    drive.set([low,mid,high]);
    flow+=dt*(.23*low+.72*mid+.52*high);
    const spring=19,d=Math.exp(-spring*dt),carry=(1+spring*dt)*d,tCarry=dt*d,kick=-spring*spring*dt*d,drag=(1-spring*dt)*d;
    // Neighbouring cells share their corner springs. Interpolating the
    // displacement (rather than snapping grains to a band or tile) keeps a
    // bright filament continuous through a strong kick or a narrow note.
    for(const q of nodes) {
      const size=homes[q.system][3], core=q.core;
      const bass=.85*low+.15*read(q.bass);
      const middle=.73*mid+.13*read(q.middle)+.07*read(q.middle-2)+.07*read(q.middle+2);
      const highLocal=.65*high+.35*read(q.high);
      const bin=q.armBin,frac=q.armFraction;
      const w0=armWaves[0][bin]+frac*(armWaves[0][bin+1]-armWaves[0][bin]);
      const w1=armWaves[1][bin]+frac*(armWaves[1][bin+1]-armWaves[1][bin]);
      const bend=w1+(w0-w1)*q.armMix;
      const turn=(q.system===1?-1:1)*((middle*(.13+.53*q.r)+bend*.75*q.r)*(1-core)+bass*core*.19);
      const rad=1+.53*bass/(1+(q.r/.22)**2)+.06*low*(1-core)+.042*middle*q.r;
      const cs=Math.cos(turn),sn=Math.sin(turn);
      const dx=q.r*(rad*(q.ca*cs-q.sa*sn)-q.ca),dy=q.r*(rad*(q.sa*cs+q.ca*sn)-q.sa);
      const lift=(middle*.060+bend*.050)*q.r*Math.sin(2*q.a+flow)*(1-core);
      target[0]=size*(q.cs*dx-q.sn*(dy*q.ci-lift*q.si))+(q.system?.062*mid*Math.sign(homes[q.system][0]):0);
      target[1]=size*(q.sn*dx+q.cs*(dy*q.ci-lift*q.si));
      target[2]=size*(dy*q.si+lift*q.ci)+(q.system?.022*low:0);
      target[3]=core*bass*1.7+.17*middle;
      target[4]=size*highLocal;
      const m=q.pose,vel=q.velocity;
      if(settle){m.set(target);vel.fill(0);}
      else for(let l=0;l<5;l++){const err=m[l]-target[l];m[l]=target[l]+err*carry+vel[l]*tCarry;vel[l]=err*kick+vel[l]*drag;}
    }
    const cs=Math.cos(flow),sn=Math.sin(flow);
    for(const q of parcels){
      const p=q.corners;
      for(let a=0;a<5;a++){
        const v=p[0].pose[a],du=p[1].pose[a]-v,dv=p[2].pose[a]-v;
        coeff[a*4]=v;coeff[a*4+1]=du;coeff[a*4+2]=dv;coeff[a*4+3]=p[3].pose[a]-du-dv-v;
      }
      const loose=q.kind==='dust'?.195:.00072,axis=q.axis;
      for(let j=q.start*3;j<q.end*3;j+=3){
        const u=local[j],v=local[j+1],uv=u*v;
        const z=local[j+2]*(coeff[12]+u*coeff[13]+v*coeff[14]+uv*coeff[15]);
        const drift=loose*(coeff[16]+u*coeff[17]+v*coeff[18]+uv*coeff[19]);
        positions[j]=rest[j]+coeff[0]+u*coeff[1]+v*coeff[2]+uv*coeff[3]+z*axis[0]+drift*(cs*scatter[j]-sn*scatter[j+1]);
        positions[j+1]=rest[j+1]+coeff[4]+u*coeff[5]+v*coeff[6]+uv*coeff[7]+z*axis[1]+drift*(sn*scatter[j]+cs*scatter[j+1]);
        positions[j+2]=rest[j+2]+coeff[8]+u*coeff[9]+v*coeff[10]+uv*coeff[11]+z*axis[2]+drift*scatter[j+2];
      }
    }
    ready=true;return true;
  }
  update(.016,new Uint8Array(64),new Float32Array(3));asleep=true;quiet=2;
  return {count,positions,look,update,mainCount,anchors,drive,systems};
}
