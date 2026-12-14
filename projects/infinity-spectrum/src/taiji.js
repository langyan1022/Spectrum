// 阴阳鱼、鱼眼和两侧光流共享一个随音乐旋转的局部坐标系。
export function createTaiji() {
  const frame = new Float32Array(9);
  const pulses = new Float32Array(12);
  const state = {frame, pulses, angle: -.38, current: 0, light: 0};
  let spark = 0, speed = .24, slot = 0, age = 1;

  function advance(dt, sound, rate, reduced, tapped, strike) {
    const step = reduced ? 0 : dt * rate;
    age+=step;
    // 光点从鱼眼或点按的外环位置出发，穿过鱼尾，绕到对面的鱼眼。
    if (step>0 && (tapped!==null || (strike>.19 && age>.31))) {
      pulses[slot]=tapped ?? 0;
      pulses[slot+1]=tapped===null ? Math.min(1,strike) : 1.42;
      if (tapped===0) spark=1;
      slot=(slot+2)%pulses.length;
      age=0;
    }
    spark *= Math.exp(-step * 2.85);
    for (let i=0;i<pulses.length;i+=2) {
      if (!pulses[i+1]) continue;
      pulses[i]+=step*(.61+.12*sound.energy[0]);
      if (pulses[i]>=1) {
        spark=Math.max(spark,Math.min(1,pulses[i+1]*.68));
        pulses[i]-=1;
        pulses[i+1]=pulses[i+1]>1 ? .85 : 0;
      }
    }
    const [bass,mid] = sound.energy;
    const beat = sound.pair.pressure;
    const target = .24 + .39*bass*bass + .18*mid + 1.06*beat + 2.1*spark;
    speed += (target-speed)*(1-Math.exp(-dt*8));
    state.angle = (state.angle + step*speed) % (2*Math.PI);
    state.current += step*(.87 + .72*mid + .82*beat + 1.67*spark);
    state.light = Math.min(1,beat+.19*bass+spark);

    const time=state.current;
    const pitch=.23+.16*Math.sin(.48*time+.6);
    const yaw=.29*Math.cos(.38*time+.53);
    const c=Math.cos(state.angle), s=Math.sin(state.angle);
    const a=Math.cos(yaw), b=Math.sin(yaw), h=Math.cos(pitch), k=Math.sin(pitch);
    const size=1.32+.036*Math.sin(.86*time)+.045*bass+.064*state.light;
    const height=size*1.095;
    frame[0]=size*(a*c+b*k*s);
    frame[1]=height*h*s;
    frame[2]=size*(-b*c+a*k*s);
    frame[3]=size*(-a*s+b*k*c);
    frame[4]=height*h*c;
    frame[5]=size*(b*s+a*k*c);
    frame[6]=size*b*h;
    frame[7]=-height*k;
    frame[8]=size*a*h;
    return state;
  }
  return {advance};
}
