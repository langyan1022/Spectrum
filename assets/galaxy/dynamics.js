// Keep one physical timebase for the orbit, transients and travelling envelopes.
function makeDynamics() {
  const width = 64,
    texture = new Uint8Array(width * 2 * 4);
  const response = Array.from({ length: 4 }, () => new Float32Array(12));
  const velocity = response.map(() => new Float32Array(12));
  const smoothBins = new Float32Array(width);
  const memory = new Float32Array(3);
  const impulses = new Float32Array(3);
  const age = [5, 5, 5];
  let spin = 0,
    orbit = 0,
    clock = 0,
    speed = 1;
  function step(dt, bands, levels, animated, settings) {
    const scaled = levels.map((value) => Math.min(1, value * settings.response));
    const [bass, mid, air] = scaled;
    const activity = animated ? 1 : 0.18;
    for (let i = 0; i < width; i++) {
      const v = Math.min(1, (bands[i] * settings.response) / 255);
      const prev = smoothBins[i];
      smoothBins[i] += (v - prev) * (1 - Math.exp(-dt * (v > prev ? 19 : 8)));
      texture[width * 4 + i * 4] = Math.round(255 * smoothBins[i]);
      texture[width * 4 + i * 4 + 1] = Math.min(255, Math.round(1150 * Math.max(0, v - prev)));
    }
    for (let i = 0; i < 3; i++) {
      const level = scaled[i],
        delta = level - memory[i];
      age[i] += dt;
      memory[i] += delta * (1 - Math.exp(-dt * (i === 0 ? 4.2 : 6.3)));
      impulses[i] *= Math.exp(-dt * (i === 0 ? 4.1 : 6.7));
      const threshold = Math.max(0.03, memory[i] * (i === 0 ? 0.115 : 0.089));
      if (animated && delta > threshold && age[i] > (i === 0 ? 0.29 : 0.16)) {
        age[i] = 0;
        impulses[i] = Math.min(1, delta * 4.6 + 0.32 * level);
      }
    }
    function energy(lo, hi) {
      let power = 0,
        peak = 0;
      for (let i = lo; i < hi; i++) {
        const x = smoothBins[i];
        power += x * x;
        peak = Math.max(peak, x);
      }
      return Math.min(1, Math.sqrt(power / (hi - lo)) * 0.79 + peak * 0.64);
    }
    const input = [
      energy(17, 33),
      energy(33, 52),
      bass * 0.67 + impulses[0] * 0.74,
      air * 0.72 + impulses[2] * 0.85,
    ];
    // Integrate from the arm roots out with a fixed maximum step, also on slower GPUs.
    const n = Math.ceil(dt / 0.012),
      h = dt / n;
    for (let arm = 0; arm < 4; arm++) {
      const nodes = response[arm],
        v = velocity[arm];
      for (let sub = 0; sub < n; sub++) {
        for (let i = nodes.length - 1; i >= 0; i--) {
          const target = i ? nodes[i - 1] : Math.min(1, input[arm]) * activity;
          const spring = arm === 2 ? 56 : arm === 3 ? 48 : 31;
          v[i] += ((target - nodes[i]) * spring * spring - 2 * spring * v[i]) * h;
          nodes[i] += v[i] * h;
        }
      }
      for (let i = 0; i < width; i++) {
        const f = (i * (nodes.length - 1)) / (width - 1),
          j = Math.min(10, Math.floor(f));
        texture[i * 4 + arm] = Math.round(255 * (nodes[j] + (nodes[j + 1] - nodes[j]) * (f - j)));
      }
    }
    const target = 1 + bass * bass * 2.4 + 0.44 * mid;
    speed += (target - speed) * (1 - Math.exp(-dt / (target > speed ? 0.64 : 2.3)));
    if (animated) {
      spin += dt * 0.046 * speed * settings.rotation;
      orbit += dt * 0.0105 * (1 + 0.28 * (speed - 1)) * settings.rotation;
      clock += dt;
    }
    return {
      texture,
      spin,
      orbit,
      clock,
      energy: [bass * activity, mid * activity, air * activity],
      impulses,
      age,
      animated,
    };
  }
  return { step };
}
