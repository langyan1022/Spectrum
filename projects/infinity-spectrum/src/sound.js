const slow = (t, tau) => 1 - Math.exp(-t / tau);

// 频率和时间分别占据两行。第一行是对数频带，第二行按声音到达轨道的时间排列。
export function createSound() {
  const bands = new Float32Array(64);
  const ages = new Float32Array(3).fill(2);
  const floor = new Float32Array(3);
  const echo = new Float32Array(3);
  const impulses = new Float32Array(3);
  const history = new Float32Array(64 * 4);
  const kernel = Array.from({length:17}, (_,i) => Math.exp(-.5*((i-8)/3.35)**2));
  const drive = new Uint8Array(64 * 2 * 4);
  const energy = new Float32Array(4);
  let speed = 1, time = 0, travel = 0, classicTime = 0, nextSample = 0;
  function advance(dt, spectrum, input, settings, reduced) {
    const tame = reduced ? .18 : 1;
    for (let k = 0; k < 3; k++) {
      const e = Math.min(1, settings.response * input[k]);
      const jump = Math.max(0, e - floor[k]);
      floor[k] += (e - floor[k]) * slow(dt, k ? .17 : .24);
      energy[k] = e * tame;
      ages[k] += dt;
      impulses[k] *= Math.exp(-dt * (k ? 7.1 : 5.8));
      if (!reduced && jump > .048 + .09 * floor[k] && ages[k] > (k ? .12 : .255)) {
        impulses[k] = Math.min(1, jump * 4.9 + e * .33);
        ages[k] = 0;
      }
      echo[k] += (e - echo[k]) * slow(dt, .12 + .042 * k);
    }
    energy[3] = impulses[0];
    for (let k = 0; k < 64; k++) {
      const target = Math.min(1, spectrum[k] * settings.response / 255);
      const delta = target - bands[k];
      bands[k] += delta * slow(dt, delta > 0 ? .044 : .145);
      drive[k * 4] = Math.round(255 * bands[k] * tame);
      drive[k * 4 + 1] = Math.min(255, Math.max(0, 980 * delta)) * tame;
    }
    // 固定时间间隔保存鼓点，屏幕刷新率不影响沿光束传播的速度。
    nextSample += dt;
    while (nextSample >= .0125) {
      nextSample -= .0125;
      history.copyWithin(4, 0, 252);
      history[0] = energy[3];
      history[1] = (.69 * echo[1] + .31 * impulses[1]) * tame;
      history[2] = impulses[2] * .8 + energy[2] * .2;
      history[3] = echo[0] * tame;
    }
    for (let t = 0; t < 64; t++) {
      let w = 0, beat = 0, band = 0, air = 0, low = 0;
      for (let j = Math.max(0,t-8); j <= Math.min(63,t+8); j++) {
        const k = kernel[j-t+8];
        beat += k * history[4*j];
        band += k * history[4*j+1];
        air += k * history[4*j+2];
        low += k * history[4*j+3];
        w += k;
      }
      const offset = 256+4*t;
      drive[offset] = Math.round(255 * beat / w);
      drive[offset+1] = Math.round(255 * band / w);
      drive[offset+2] = Math.round(255 * air / w);
      drive[offset+3] = Math.round(255 * low / w);
    }
    const target = 1 + 1.68 * energy[0] ** 2 + .58 * energy[1] + .6 * energy[3];
    speed += (target - speed) * slow(dt, target > speed ? .28 : .89);
    if (!reduced) {
      time += dt;
      travel += dt * speed * settings.rotation;
      classicTime += dt * settings.rotation * (.95 + energy[0] * 1.5 + energy[3]);
    }
    return { drive, energy, ages, impulses, time, travel, classicTime };
  }
  return { advance };
}
