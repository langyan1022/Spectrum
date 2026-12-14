const tau = 2*Math.PI;
const ease = (dt, t) => 1 - Math.exp(-dt/t);
const trailPeriod = 1/34;
const ratio = 1.14;
const crossing = .14;

// 轨道相位仅通过角速度积分。共享这两个位置，光束和星尘才能跟上同一对移动的恒星。
export function createBinary(count) {
  const gold = new Float32Array(4), ice = new Float32Array(4);
  const trail = new Float32Array(36*3);
  const dust = new Float32Array(count*8);
  // 每次起音只保存一份进度和强度，两束光用同一时刻的进度沿相反方向出发。
  const packets = new Float32Array(12);
  let slot = 0, sinceTap = 10;
  const age = new Float32Array(count);
  const lifetime = new Float32Array(count);
  let phase = .36, speed = .81, impulse = 0, pressure = 0;
  let held = 0, elapsed = 0, seed = 0x1658fc23;
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const state = { gold, ice, trail, dust, packets, crossing, phase, speed, pressure, fraction: 0, exchange: 0 };

  function propagate(dt, hit) {
    if (dt>0 && hit>.08) {
      packets[slot] = 0;
      packets[slot+1] = Math.min(1.32,hit);
      slot = (slot+2)%packets.length;
    }
    let exchange=0;
    for (let i=0;i<packets.length;i+=2) {
      if (!packets[i+1]) continue;
      const t=packets[i]+=dt*(.84+.22*held);
      if (t>1.1) {
        packets[i+1]=0;
        continue;
      }
      // 穿过另一颗恒星和沿外圈回到星面时，两个星核同时发亮。
      const dist=Math.min(t,Math.abs(t-crossing),Math.abs(t-1));
      exchange+=packets[i+1]*Math.exp(-dist*dist*860);
    }
    state.exchange=Math.min(1,exchange);
  }

  function position(angle, pulse, out, i) {
    const e = .095;
    const anomaly = angle + e*Math.sin(angle) + e*e*.5*Math.sin(2*angle);
    const x = Math.cos(anomaly)-e, y = .9955*Math.sin(anomaly);
    const recoil=sinceTap<2 ? Math.sin(12*sinceTap)*Math.exp(-3.7*sinceTap) : 0;
    const r = -.822*(1-.078*pulse-.36*recoil);
    out[i]   = (.94*x-.259*y)*r;
    out[i+1] = (.342*x+.713*y)*r;
    out[i+2] = .652*y*r;
  }
  function locate() {
    position(phase,pressure,gold,0);
    for(let j=0;j<3;j++) ice[j] = -ratio*gold[j];
  }
  function feed(k, warmup) {
    const i = k*8;
    const side = k%2;
    const sign = 2*side-1;
    const x = warmup ? .22+2.65*rand() : 1.97+1.06*rand();
    const slope = Math.sqrt(1-(x/4.6)**2);
    const y = (3.9/4.6)*x*slope;
    const v = 1.12+1.42*rand();
    const drift = rand()-.5;
    dust[i] = sign*x+drift*.17;
    dust[i+1] = y+drift*.81+.17*(rand()-.5);
    dust[i+2] = sign*1.8*y*x/(1.95*4.6)+(rand()-.5)*.75;
    dust[i+3] = warmup ? .3 : 0;
    dust[i+4] = -sign*v + (rand()-.5)*.62;
    dust[i+5] = -v*(.51+.57*rand());
    dust[i+6] = -sign*v*.39+(rand()-.5)*.62;
    dust[i+7] = side;
    lifetime[k] = 1.56+1.64*rand();
    age[k] = warmup ? .17 + .44*rand() : 0;
  }
  // 三维引力随距离衰减。接近星面时限制加速度，掠过的粒子仍保留切向速度。
  function integrate(h, air) {
    const ax=gold[0], ay=gold[1], az=gold[2];
    const bx=ice[0], by=ice[1], bz=ice[2];
    const gravity = 2.28 + 1.86*pressure;
    let hitA=0, hitB=0;
    for (let k=0,i=0; k<count; k++,i+=8) {
      age[k]+=h;
      const x=dust[i], y=dust[i+1], z=dust[i+2];
      const dx=ax-x, dy=ay-y, dz=az-z, ex=bx-x, ey=by-y, ez=bz-z;
      const a=dx*dx+dy*dy+dz*dz, b=ex*ex+ey*ey+ez*ez;
      const r2=x*x+y*y+z*z;
      if (a<.023 || b<.019) {
        const star = a<b ? gold : ice;
        if (a<b) hitA++; else hitB++;
        // 部分入射离子沿公转切线抛出，其余由两端的光流补充。
        if (rand()<.18+.32*pressure) {
          const u=rand()-.5;
          const vx=-star[1]+star[2]*.25+.58*u;
          const vy=star[0]-.42*u;
          const vz=star[0]*.62+1.2*u;
          const inv=1/Math.sqrt(vx*vx+vy*vy+vz*vz+.001);
          const vel=(4.2+2.8*rand()+1.05*pressure)*inv;
          dust[i]=star[0]+.18*vx*inv;
          dust[i+1]=star[1]+.18*vy*inv;
          dust[i+2]=star[2]+.18*vz*inv;
          dust[i+3]=1;
          dust[i+4]=vx*vel;
          dust[i+5]=vy*vel;
          dust[i+6]=vz*vel;
          dust[i+7]=a<b ? 0 : 1;
          age[k]=.16;
          lifetime[k]=.6+.42*rand();
        } else feed(k,false);
        continue;
      }
      if (age[k]>=lifetime[k] || r2>20) {
        feed(k,false);
        continue;
      }
      const sa=a+.041, sb=b+.041;
      const fa=gravity*ratio/(sa*Math.sqrt(sa)), fb=gravity/(sb*Math.sqrt(sb));
      const vx=dust[i+4]+h*(fa*dx+fb*ex);
      const vy=dust[i+5]+h*(fa*dy+fb*ey);
      const vz=dust[i+6]+h*(fa*dz+fb*ez);
      dust[i+4]=vx; dust[i+5]=vy; dust[i+6]=vz;
      dust[i]=x+h*vx; dust[i+1]=y+h*vy; dust[i+2]=z+h*vz;
      const near=Math.min(a,b);
      const fade=Math.min(1,age[k]*6,(lifetime[k]-age[k])*3,(20-r2)*.18);
      dust[i+3]=fade*(.11+.56/(1+near*2.75)+.14*air+.22*pressure);
      dust[i+7]+=((a<b ? 0 : 1)-dust[i+7])*Math.min(1,h*2.35/(.08+near));
    }
    const decay=Math.exp(-h*8.2);
    const charge=17/count;
    gold[3] = Math.min(1,gold[3]*decay + hitA*charge);
    ice[3] = Math.min(1,ice[3]*decay + hitB*charge);
  }
  function advance(dt, strike, energy, settings, reduced, active, tapped=false) {
    if (reduced) return state;
    const hit = tapped ? 1.32 : Math.min(1.16,strike*settings.response);
    if (tapped) sinceTap=0;
    impulse=Math.min(1.22,impulse+hit);
    const rate=settings.rotation;
    const steps=Math.max(1,Math.ceil(dt*Math.max(1,rate)*115));
    const h=dt/steps;
    for(let j=0;j<steps;j++) {
      impulse*=Math.exp(-h/.187);
      pressure+=(impulse-pressure)*ease(h,impulse>pressure ? .031 : .082);
      const cruise=.81+.62*energy[0]**2+.29*energy[1];
      held+=(cruise-.81-held)*ease(h,.42);
      speed=.81+held+4.65*pressure;
      const step=h*rate;
      phase=(phase+step*speed)%tau;
      if (!step) continue;
      sinceTap+=step;
      locate();
      elapsed+=step;
      if(elapsed>=trailPeriod) {
        elapsed-=trailPeriod;
        trail.copyWithin(3,0,trail.length-3);
        position(phase-speed*elapsed,pressure,trail,0);
      }
      if (active) integrate(step,energy[2]);
    }
    state.phase=phase;
    state.speed=speed*rate;
    state.pressure=pressure;
    state.fraction=elapsed/trailPeriod;
    propagate(dt*rate,active ? hit : 0);
    return state;
  }
  locate();
  for(let i=0;i<trail.length;i+=3) position(phase-speed*(i/3)*trailPeriod,0,trail,i);
  for(let k=0;k<count;k++) feed(k,true);
  return { advance, state };
}
