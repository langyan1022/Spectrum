// Polar stellar populations. Each grain keeps a material, height and orbital phase.
function buildUniverse(detail) {
  let seed = 827173;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
  const spread = () => (random()+random()+random()+random()-2)*1.732;
  const tau = 2*Math.PI;
  const clamp = n => Math.max(0,Math.min(1,n));
  const amount = n => Math.round(n*detail);
  const records = new Float32Array((amount(530000)+2000)*12);
  const groups = [];
  let offset=0;
  function group(name) {
    const start = offset / 12;
    const previous = groups.at(-1);
    if (previous) previous.count = start-previous.start;
    groups.push({name,start,count:0});
  }
  function emit(r,angle,z,kind,color,size,energy,arm,phase,loose,extra) {
    records[offset++]=r; records[offset++]=angle; records[offset++]=z; records[offset++]=kind;
    records[offset++]=color[0]*energy; records[offset++]=color[1]*energy;
    records[offset++]=color[2]*energy; records[offset++]=size;
    records[offset++]=arm; records[offset++]=phase; records[offset++]=loose; records[offset++]=extra;
  }
  function tint(a,b,t) {
    t=clamp(t);
    return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
  }
  const ice=[.048,.46,1.15], azure=[.12,.78,1.12], white=[.82,.96,1.14];
  const amber=[1.23,.38,.047], sun=[1.3,.81,.38], rose=[1.13,.16,.095], violet=[.42,.27,1.06];
  function ridge(r,arm) {
    return arm*Math.PI + 4.64*Math.log((r+.16)/.65) + 1.01
      + .103*Math.sin(8*r+arm*2.8)+.04*Math.sin(19*r+arm*4);
  }
  function grain(r,a,z,arm,bright,scatter,material,phase) {
    const u=random();
    const armHue = arm===0 ? tint(ice,azure,.44+.5*Math.sin(12*r+1.2)) :
      tint(rose,amber,.58+.46*Math.sin(11*r-.8));
    const t=clamp((r-.19)*3.7+.33*(random()-.5));
    let color=tint(tint(amber,sun,random()*.71),armHue,t);
    if (material!==1 && u<.20) color=tint(color,white,.35+random()*.59);
    if (r>.38 && u>.91) color=tint(color,arm===0?violet:rose,.56);
    const variability=.72+.28*Math.sin(26*r+arm*4.2)+.15*Math.sin(60*r-3*a)+.09*Math.cos(139*r+4*a);
    const e=bright*Math.max(.15,variability)*(.47+.98*random());
    const width=material===1 ? 11+random()**2*37 : material===2 ? 12+random()**2*32 : .91+random()**3*2.65;
    const strength=material===1 ? .019*e : material===2 ? 3.9*e : e*(.43+1.21*random()**3);
    emit(r,a,z,material,color,width,strength,arm,phase,scatter,random());
  }

  group('disk');
  for(let arm=0;arm<2;arm++) {
    // Broken ridges, inter-arm haze and narrow star-forming filaments.
    const knots=Array.from({length:84},()=>({
      r:.22+random()*.87, a:spread()*.092, width:.0026+.020*random()**2,
      z:spread()*.009, brightness:.6+1.15*random()
    }));
    for(let i=0;i<amount(120000);i++){
      const population=random();
      const knot=population<.18 ? knots[Math.floor(random()*knots.length)] : null;
      const lane=population<.68 ? 0 : population<.80 ? 1 : population<.91 ? 2 : 3;
      const r=knot ? knot.r+knot.width*spread() : .115+1.15*(.51*random()+.49*random());
      if (r<.097 || r>1.30) continue;
      let width=[.074,.027,.041,.34][lane];
      const ridgeOffset=[0,.24+.08*Math.sin(8.2*r+arm),-.31+.14*Math.cos(11*r-arm),.09][lane];
      const seedOffset=knot ? knot.a + knot.width*1.5*spread() : ridgeOffset+width*spread();
      const ripple=.024*Math.sin(61*r+3*arm+4*seedOffset)+.012*Math.sin(118*r+arm);
      const angle=ridge(r,arm)+seedOffset+ripple;
      const density=knot ? knot.brightness : [1.08,.81,.57,.38][lane];
      const h=knot ? knot.z+spread()*.0032 : (.004+.011*r+.061*(lane===3))*spread();
      const z=h+.016*Math.sin(3.8*r+arm*3.4)*r+.012*r*Math.sin(9*r+seedOffset*1.7);
      const falloff=clamp((1.24-r)*3.6)*(.66+.45*(1-r));
      const pick=random(),material=pick<.13?1:pick>.99825?2:pick>.885?3:0;
      const loose=material===3 ? .34+.66*random() : lane===3 ? .17 : .03;
      grain(r,angle,z,arm,falloff*density,loose,material,random());
    }
    // Distinct, continuously curved ribs survive at a grazing camera angle.
    for(let band=0;band<15;band++){
      const origin=.16+random()*.42, length=.30+random()*.43;
      const side=band%2===0 ? -1 : 1;
      const lean=side*(.12+.21*random()), seed=6*random();
      for(let i=0;i<amount(1820);i++){
        const progress=random(), r=origin+progress*length;
        const offset=lean+.052*Math.sin(9*r+seed)+.006*Math.sin(54*r+seed)+spread()*(.0015+.0055*progress);
        const a=ridge(r,arm)+offset;
        const z=.018*Math.sin(7*r+seed)+.006*Math.sin(19*r+seed)+spread()*.0018;
        const bright=.18+.51*Math.sin(Math.PI*progress);
        grain(r,a,z,arm,bright,.055,random()<.055?1:0,random());
      }
    }
    // Tidal tails peel off into the outer field.
    for(let i=0;i<amount(15000);i++){
      const p=random(),r=.67+p*.89;
      const angle=ridge(.67,arm)+p*2.37-.17+spread()*(.025+.075*p);
      const z=.065*Math.sin(p*5.2+arm*3.14)+.012*spread();
      grain(r,angle,z,arm,.47*(1-p)**1.65,.18,random()<.06?1:3,random());
    }
  }

  // Compact fast-moving plasma around the central dark body.
  for(let i=0;i<amount(73000);i++) {
    const u=random();
    const r=.077+.365*u**1.87;
    const a=random()*tau;
    const filament=Math.sin(176*r-4*a+.43*Math.sin(34*r+a*3));
    const z=(.0018+.017*u*u)*spread()+.0033*Math.sin(a*2+r*36);
    const energy=(.57+.39*filament+.21*random())*(1-u*.75);
    const gas=random()<.12;
    const color=tint(sun,amber,clamp(u*1.7+.15*spread()));
    emit(r,a,z,gas?1:4,color,gas?10+random()*12:1+random()*1.1,
      energy*(gas?.022:.79),a<Math.PI?0:1,random(),.01,random());
  }

  // Stars in the thick halo and the diffuse outer volume.
  for(let i=0;i<amount(21000);i++){
    const r=.17+1.43*random(),a=random()*tau;
    const bright=random()>.988;
    const color=random()<.4?sun:random()<.6?white:ice;
    emit(r,a,.14*spread(),bright?2:3,color,bright?9+random()*28:1.2+random()**3*2.3,
      (bright?1.62:.39)*(.22+random())*clamp((1.62-r)*1.8),i%2,random(),.85,random());
  }

  for(let system=0;system<2;system++){
    group(system?'cinder':'frost');
    for(let i=0;i<amount(15800);i++){
      const r=.014+random()**1.46*.98, arm=i%2;
      const a=arm*Math.PI+Math.log(1+r*4)*3.5+spread()*(.105+.11*r);
      const color=tint(sun,system?rose:azure,clamp(r*2.3));
      const gas=random()<.1;
      emit(r,a,spread()*.029,gas?1:0,color,gas?7+random()*9:.8+random()*.9,
        (gas?.008:.21)*(1-r*.78),arm,random(),.05,random());
    }
  }
  group('sky');
  for(let i=0;i<amount(14400);i++){
    const radius=.04+Math.sqrt(random())*2.46,angle=random()*tau;
    const foreground=random()>.975, rare=random()>.991;
    const z=foreground?.45+random()*1.32:-1-random()*2.6;
    const color=random()<.66?white:random()<.60?azure:sun;
    emit(radius,angle,z,rare?2:0,color,rare?7+random()*22:1+random()**4*(foreground?3.8:1.42),
      (rare?1.53:foreground?.47:.31)*(.2+.81*random()),i%2,random(),.2,random());
  }
  group('jets');
  for(let i=0;i<amount(3400);i++){
    const jet=random()<.48, t=random(),arm=i%2;
    const r=jet?.003+random()**2*.013:.48+.45*random();
    const a=jet?random()*tau:ridge(r,arm)+.028*spread();
    emit(r,a,spread()*.012,jet?5:6,jet?tint(amber,sun,random()):tint(azure,white,random()),
      1.3+random()**3*2.75,.21+.74*random(),arm,t,spread(),random());
  }
  groups.at(-1).count=offset/12-groups.at(-1).start;
  if(offset>records.length)throw Error('Particle capacity exceeded');
  return {data:records.slice(0,offset),groups,detail};
}
