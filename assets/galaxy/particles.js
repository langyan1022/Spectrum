// Polar stellar populations. Each grain keeps a material, height and orbital phase.
function buildUniverse(detail) {
  let seed = 827173;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const spread = () => (random() + random() + random() + random() - 2) * 1.732;
  const tau = 2 * Math.PI;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const amount = (n) => Math.round(n * detail);
  const records = new Float32Array((amount(608000) + 42000) * 12);
  const groups = [];
  let offset = 0;
  function group(name) {
    const start = offset / 12;
    const previous = groups.at(-1);
    if (previous) previous.count = start - previous.start;
    groups.push({ name, start, count: 0 });
  }
  function emit(r, angle, z, kind, color, size, energy, arm, phase, loose, extra) {
    records[offset++] = r;
    records[offset++] = angle;
    records[offset++] = z;
    records[offset++] = kind;
    records[offset++] = color[0] * energy;
    records[offset++] = color[1] * energy;
    records[offset++] = color[2] * energy;
    records[offset++] = size;
    records[offset++] = arm;
    records[offset++] = phase;
    records[offset++] = loose;
    records[offset++] = extra;
  }
  function tint(a, b, t) {
    t = clamp(t);
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
  }
  const ice = [0.092, 0.29, 1.09],
    azure = [0.18, 0.69, 1.12],
    white = [0.82, 0.96, 1.14];
  const amber = [1.23, 0.4, 0.086],
    sun = [1.3, 0.81, 0.38],
    rose = [1.13, 0.125, 0.093],
    violet = [0.42, 0.27, 1.06];
  function ridge(r, arm) {
    return (
      arm * Math.PI +
      5.55 * Math.log((r + 0.16) / 0.65) +
      1.45 +
      0.103 * Math.sin(8 * r + arm * 2.8) +
      0.04 * Math.sin(19 * r + arm * 4)
    );
  }
  // Turbulence follows the emitting material, so the folds and their shadows
  // move with the arm rather than sliding across the image.
  const noise = Float32Array.from({ length: 256 * 256 }, () => random() * 2 - 1);
  function sample(x, y) {
    let ix = Math.floor(x),
      iy = Math.floor(y),
      u = x - ix,
      v = y - iy;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    const i = ix & 255,
      k = (ix + 1) & 255,
      j = (iy & 255) << 8,
      l = ((iy + 1) & 255) << 8;
    return (
      (1 - v) * (noise[j + i] * (1 - u) + noise[j + k] * u) + v * (noise[l + i] * (1 - u) + noise[l + k] * u)
    );
  }
  function grain(r, a, z, arm, bright, scatter, material, phase) {
    const u = random();
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    const fold = sample(7 * x, 7 * y) * 0.68 + sample(18 * x, 18 * y) * 0.27 + sample(46 * x, 46 * y) * 0.14;
    const clouds =
      0.52 * sample(9 * x + 9, 9 * y) +
      0.39 * sample(22 * x, 22 * y) +
      0.28 * sample(49 * x, 49 * y) +
      0.2 * sample(110 * x, 110 * y) +
      0.15 * sample(218 * x, 218 * y);
    a += 0.128 * fold + 0.018 * clouds;
    z += 0.028 * fold + 0.008 * clouds;
    const armHue =
      arm === 0
        ? tint(ice, azure, 0.44 + 0.5 * Math.sin(12 * r + 1.2))
        : tint(rose, amber, 0.58 + 0.46 * Math.sin(11 * r - 0.8));
    const t = clamp((r - 0.19) * 3.7 + 0.33 * (random() - 0.5));
    let color = tint(tint(amber, sun, random() * 0.71), armHue, t);
    if (material !== 1 && u < 0.3) color = tint(color, white, 0.35 + random() * 0.59);
    if (r > 0.28 && u > 0.87) color = tint(color, arm === 0 ? violet : rose, 0.59);
    color = tint(color, arm === 0 ? rose : violet, clamp((fold - 0.22) * 1.2));
    const variability =
      0.72 +
      0.28 * Math.sin(26 * r + arm * 4.2) +
      0.15 * Math.sin(60 * r - 3 * a) +
      0.09 * Math.cos(139 * r + 4 * a);
    const e =
      bright *
      Math.max(0.16, variability) *
      (0.47 + 0.98 * random()) *
      Math.min(2.7, Math.exp(2.32 * clouds - 0.44));
    const width =
      material === 1
        ? 11 + random() ** 2 * 37
        : material === 2
          ? 12 + random() ** 2 * 32
          : 0.91 + random() ** 3 * 2.65;
    const strength =
      material === 1 ? 0.014 * e : material === 2 ? 3.4 * e : e * (0.37 + 1.29 * random() ** 3);
    emit(r, a, z, material, color, width, strength, arm, phase, scatter, random());
  }

  group('disk');
  for (let arm = 0; arm < 2; arm++) {
    // Broken ridges, inter-arm haze and narrow star-forming filaments.
    const knots = Array.from({ length: 84 }, () => ({
      r: 0.22 + random() * 0.87,
      a: spread() * 0.092,
      width: 0.0026 + 0.02 * random() ** 2,
      z: spread() * 0.009,
      brightness: 0.6 + 1.15 * random(),
    }));
    for (let i = 0; i < amount(120000); i++) {
      const population = random();
      const knot = population < 0.18 ? knots[Math.floor(random() * knots.length)] : null;
      const lane = population < 0.68 ? 0 : population < 0.8 ? 1 : population < 0.91 ? 2 : 3;
      const r = knot ? knot.r + knot.width * spread() : 0.115 + 1.15 * (0.51 * random() + 0.49 * random());
      if (r < 0.097 || r > 1.3) continue;
      const width = [0.125, 0.041, 0.08, 0.53][lane];
      const ridgeOffset = [
        0,
        0.4 + 0.13 * Math.sin(8.2 * r + arm),
        -0.52 + 0.2 * Math.cos(11 * r - arm),
        0.09,
      ][lane];
      const seedOffset = knot ? knot.a + knot.width * 1.5 * spread() : ridgeOffset + width * spread();
      const ripple = 0.024 * Math.sin(61 * r + 3 * arm + 4 * seedOffset) + 0.012 * Math.sin(118 * r + arm);
      const angle = ridge(r, arm) + seedOffset + ripple;
      const density = knot ? knot.brightness : [0.88, 0.67, 0.63, 0.32][lane];
      const h = knot ? knot.z + spread() * 0.0032 : (0.004 + 0.011 * r + 0.061 * (lane === 3)) * spread();
      const z =
        h + 0.016 * Math.sin(3.8 * r + arm * 3.4) * r + 0.012 * r * Math.sin(9 * r + seedOffset * 1.7);
      const falloff = clamp((1.24 - r) * 3.6) * (0.66 + 0.45 * (1 - r));
      const pick = random(),
        material = pick < 0.13 ? 1 : pick > 0.99825 ? 2 : pick > 0.885 ? 3 : 0;
      const loose = material === 3 ? 0.34 + 0.66 * random() : lane === 3 ? 0.17 : 0.03;
      grain(r, angle, z, arm, falloff * density, loose, material, random());
    }
    // Distinct, continuously curved ribs survive at a grazing camera angle.
    for (let band = 0; band < 15; band++) {
      const origin = 0.16 + random() * 0.42,
        length = 0.3 + random() * 0.43;
      const side = band % 2 === 0 ? -1 : 1;
      const lean = side * (0.23 + 0.48 * random()),
        seed = 6 * random();
      for (let i = 0; i < amount(1820); i++) {
        const progress = random(),
          r = origin + progress * length;
        const offset =
          lean +
          0.052 * Math.sin(9 * r + seed) +
          0.006 * Math.sin(54 * r + seed) +
          spread() * (0.0015 + 0.0055 * progress);
        const a = ridge(r, arm) + offset;
        const z = 0.018 * Math.sin(7 * r + seed) + 0.006 * Math.sin(19 * r + seed) + spread() * 0.0018;
        const bright = 0.21 + 0.78 * Math.sin(Math.PI * progress);
        grain(r, a, z, arm, bright, 0.055, random() < 0.055 ? 1 : 0, random());
      }
    }
    // Tidal branches, split by the dust lane ahead of the primary ridge.
    for (let i = 0; i < amount(43000); i++) {
      const r = 0.18 + random() * 0.94;
      const a =
        ridge(r, arm) + 1.31 + 0.44 * Math.sin(r * 5 + arm * 1.8) + spread() * (0.12 + 0.19 * random());
      const z = spread() * 0.016 + 0.033 * Math.sin(a + arm * 2);
      const brightness = (0.59 + 0.28 * Math.cos(16 * r + arm)) * clamp((1.08 - r) * 4);
      grain(r, a, z, arm, brightness, 0.11, random() < 0.17 ? 1 : 0, random());
    }
    // Tidal tails peel off into the outer field.
    for (let i = 0; i < amount(15000); i++) {
      const p = random(),
        r = 0.67 + p * 0.89;
      const angle = ridge(0.67, arm) + p * 2.37 - 0.17 + spread() * (0.025 + 0.075 * p);
      const z = 0.065 * Math.sin(p * 5.2 + arm * 3.14) + 0.012 * spread();
      grain(r, angle, z, arm, 0.47 * (1 - p) ** 1.65, 0.18, random() < 0.06 ? 1 : 3, random());
    }
  }

  // Compact fast-moving plasma around the central dark body.
  for (let i = 0; i < amount(73000); i++) {
    const u = random();
    const r = 0.077 + 0.365 * u ** 1.87;
    const a = random() * tau;
    const filament = Math.sin(176 * r - 4 * a + 0.43 * Math.sin(34 * r + a * 3));
    const z = (0.0018 + 0.017 * u * u) * spread() + 0.0033 * Math.sin(a * 2 + r * 36);
    const energy = (0.47 + 0.4 * filament + 0.21 * random()) * (1 - u * 0.83);
    const gas = random() < 0.12;
    const color = tint(sun, amber, clamp(u * 1.7 + 0.15 * spread()));
    emit(
      r,
      a,
      z,
      gas ? 1 : 4,
      color,
      gas ? 10 + random() * 12 : 1 + random() * 1.1,
      energy * (gas ? 0.022 : 0.79),
      a < Math.PI ? 0 : 1,
      random(),
      0.01,
      random()
    );
  }

  // Stars in the thick halo and the diffuse outer volume.
  for (let i = 0; i < amount(21000); i++) {
    const r = 0.17 + 1.43 * random(),
      a = random() * tau;
    const bright = random() > 0.988;
    const color = random() < 0.4 ? sun : random() < 0.6 ? white : ice;
    emit(
      r,
      a,
      0.14 * spread(),
      bright ? 2 : 3,
      color,
      bright ? 9 + random() * 28 : 1.2 + random() ** 3 * 2.3,
      (bright ? 1.29 : 0.24) * (0.22 + random()) * clamp((1.62 - r) * 1.8),
      i % 2,
      random(),
      0.85,
      random()
    );
  }

  for (let system = 0; system < 2; system++) {
    group(system ? 'cinder' : 'frost');
    for (let i = 0; i < amount(15800); i++) {
      const r = 0.014 + random() ** 1.46 * 0.98,
        arm = i % 2;
      const a = arm * Math.PI + Math.log(1 + r * 4) * 3.5 + spread() * (0.105 + 0.11 * r);
      const color = tint(sun, system ? rose : azure, clamp(r * 2.3));
      const gas = random() < 0.1;
      emit(
        r,
        a,
        spread() * 0.029,
        gas ? 1 : 0,
        color,
        gas ? 7 + random() * 9 : 0.8 + random() * 0.9,
        (gas ? 0.008 : 0.21) * (1 - r * 0.78),
        arm,
        random(),
        0.05,
        random()
      );
    }
  }
  group('sky');
  for (let i = 0; i < amount(14400); i++) {
    const radius = 0.04 + Math.sqrt(random()) * 2.46,
      angle = random() * tau;
    const foreground = random() > 0.975,
      rare = random() > 0.991;
    const z = foreground ? 0.45 + random() * 1.32 : -1 - random() * 2.6;
    const color = random() < 0.66 ? white : random() < 0.6 ? azure : sun;
    emit(
      radius,
      angle,
      z,
      rare ? 2 : 0,
      color,
      rare ? 7 + random() * 22 : 1 + random() ** 4 * (foreground ? 3.8 : 1.42),
      (rare ? 1.53 : foreground ? 0.47 : 0.31) * (0.2 + 0.81 * random()),
      i % 2,
      random(),
      0.2,
      random()
    );
  }
  group('jets');
  for (let i = 0; i < amount(3400); i++) {
    const jet = random() < 0.48,
      t = random(),
      arm = i % 2;
    const r = jet ? 0.003 + random() ** 2 * 0.013 : 0.48 + 0.45 * random();
    const a = jet ? random() * tau : ridge(r, arm) + 0.028 * spread();
    emit(
      r,
      a,
      spread() * 0.012,
      jet ? 5 : 6,
      jet ? tint(amber, sun, random()) : tint(azure, white, random()),
      1.3 + random() ** 3 * 2.75,
      0.21 + 0.74 * random(),
      arm,
      t,
      spread(),
      random()
    );
  }
  // Narrow streams of individual grains run along the actual spiral ridges.
  // A seed selects a concert of neighbouring frequencies for each stream.
  group('streams');
  const steps = amount(760);
  for (let i = 0; i < 48; i++) {
    const arm = i % 2,
      phase = random(),
      offset = spread() * 0.31,
      height = 0.027 * spread();
    const color = tint(arm ? sun : azure, white, random() * 0.58);
    for (let j = 0; j < steps; j++) {
      const f = j / steps,
        radius = 0.21 + 1.09 * f;
      const angle =
        ridge(radius, arm) + offset + 0.068 * Math.sin(radius * 13 + phase * 27) + 0.0019 * spread();
      const z = height + 0.028 * Math.sin(8 * radius + phase * 31) + 0.0014 * spread();
      emit(
        radius,
        angle,
        z,
        7,
        color,
        1.1 + 1.45 * random(),
        0.48 + random() * 0.74,
        arm,
        phase,
        f,
        random()
      );
    }
  }
  groups.at(-1).count = offset / 12 - groups.at(-1).start;
  if (offset > records.length) throw Error('Particle capacity exceeded');
  return { data: records.slice(0, offset), groups, detail };
}
