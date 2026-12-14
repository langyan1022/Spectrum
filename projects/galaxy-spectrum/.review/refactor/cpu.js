// The software path projects the same polar samples and propagating arm
// envelopes. A small separable footprint keeps sub-pixel stars visible.
function cpuRenderer(canvas, field) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let frame, pixels, base;
  const points = field.data;
  const glowCanvas = document.createElement('canvas');
  const glowPen = glowCanvas.getContext('2d', { alpha: false });
  function deposit(offset, r, g, b, strength) {
    pixels[offset] += r * strength;
    pixels[offset + 1] += g * strength;
    pixels[offset + 2] += b * strength;
  }
  function project(view, s) {
    const { scale, camera: m, colors: c, distance } = view,
      w = canvas.width,
      h = canvas.height;
    if (!frame || frame.width !== w || frame.height !== h) {
      frame = ctx.createImageData(w, h);
      pixels = frame.data;
      base = new Uint32Array(pixels.buffer);
      glowCanvas.width = Math.ceil(w / 8);
      glowCanvas.height = Math.ceil(h / 8);
      glowPen.imageSmoothingQuality = 'medium';
    }
    base.fill(0xff0a0503);
    const clusterX = Math.cos(s.orbit),
      clusterY = Math.sin(s.orbit);
    const reducedStep = field.detail > 0.4 ? 3 : 1;
    for (let layer = 0; layer < field.groups.length; layer++) {
      const group = field.groups[layer];
      const left = layer === 2;
      const tilt = left ? 0.27 : 0.38,
        orient = left ? 0.55 : -0.46;
      const ca = Math.cos(orient),
        sa = Math.sin(orient),
        ct = Math.cos(tilt),
        st = Math.sin(tilt);
      const cx = left ? -1.12 : 0.99,
        cy = left ? 0.45 : -0.23;
      for (let i = group.start * 12; i < (group.start + group.count) * 12; i += 12 * reducedStep) {
        let r = points[i],
          angle = points[i + 1],
          z = points[i + 2];
        const kind = points[i + 3],
          arm = points[i + 8],
          seed = points[i + 9],
          loose = points[i + 10],
          grain = points[i + 11];
        const index = Math.floor(Math.max(0, Math.min(63, (r - 0.09) * 57))) * 4;
        const melody = s.texture[index + arm] / 255,
          bass = s.texture[index + 2] / 255,
          high = s.texture[index + 3] / 255;
        let gain = 1,
          x,
          y;
        if (layer === 3) {
          x = r * Math.cos(angle) + 0.04 * m[1];
          y = r * Math.sin(angle) + 0.04 * m[4];
        } else {
          angle += (layer === 1 ? -1.41 : layer === 2 ? 1.17 : 1) * s.spin + s.orbit;
          angle += melody * (0.11 + 0.61 * r) + Math.sin(13 * seed) * loose * high * 0.13;
          r *= 1 + bass * (r < 0.24 ? 0.14 : 0.04) + melody * 0.058 * r;
          z +=
            melody * 0.085 * r * Math.sin(angle * 1.65 + s.clock * 0.57) +
            high * loose * 0.14 * Math.sin(seed * 35 + s.clock * 0.66);
          if (kind === 7) {
            const front = (seed + s.clock * (0.093 + 0.12 * seed) + s.spin * 0.37) % 1;
            const trail = front - loose;
            if (trail < 0 || trail > 0.13) continue;
            gain = (1 - trail / 0.13) * (0.24 + 1.7 * melody);
          } else if (kind === 5) {
            const t = s.age[0] * 1.16 + seed * 0.41;
            if (t < 0.38 || t >= 1) continue;
            z = (arm * 2 - 1) * (t - 0.38) * (0.6 + 0.68 * grain);
            r = 0.005 + 0.045 * (t - 0.38);
            angle = t * 15 + grain * 2;
            gain = (1 - t) * 2;
          } else if (kind === 6) {
            const t = s.age[2] * 1.6 + 0.34 * seed;
            if (t < 0.26 || t >= 1.25) continue;
            r += t * (0.12 + 0.43 * grain);
            angle += t * (0.48 + 0.47 * grain);
            gain = 1 - t * 0.76;
          }
          x = r * Math.cos(angle);
          y = r * Math.sin(angle);
          if (layer === 1 || layer === 2) {
            const size = left ? 0.151 : 0.171;
            const yy = y * ct - z * st,
              xx = x;
            z = (y * st + z * ct) * size - (left ? 0.2 : 0.3);
            x = size * (ca * xx - sa * yy) + clusterX * cx - clusterY * cy;
            y = size * (sa * xx + ca * yy) + clusterX * cy + clusterY * cx;
          }
          const a = m[0] * x + m[3] * y + m[6] * z,
            b = m[1] * x + m[4] * y + m[7] * z;
          z = m[2] * x + m[5] * y + m[8] * z;
          x = a;
          y = b;
          gain *= 0.94 + 0.39 * melody + 0.45 * bass + (kind === 3 ? high * 2 : 0);
        }
        if (z > distance - 0.22) continue;
        const factor = (scale * distance) / (distance - z);
        const px = view.x + x * factor,
          py = h - view.y - y * factor;
        if (px < 5 || py < 5 || px >= w - 6 || py >= h - 6) continue;
        const ix = Math.floor(px),
          iy = Math.floor(py),
          fx = px - ix,
          fy = py - iy;
        const dst = (iy * w + ix) * 4;
        const red = points[i + 4],
          green = points[i + 5],
          blue = points[i + 6];
        const R = c[0] * red + c[3] * green + c[6] * blue,
          G = c[1] * red + c[4] * green + c[7] * blue,
          B = c[2] * red + c[5] * green + c[8] * blue;
        const diameter = (points[i + 7] * factor) / 590;
        const energy = (230 * gain * reducedStep) / field.detail;
        if (kind === 1) {
          const radius = Math.min(4, Math.ceil(diameter * 0.22));
          const k = energy * Math.min(4, (diameter * diameter * 0.17) / (radius * radius));
          for (let dy = -radius; dy <= radius; dy++)
            for (let dx = -radius; dx <= radius; dx++) {
              const taper = 1 - (dx * dx + dy * dy) / (radius * radius);
              if (taper > 0) deposit(dst + (dy * w + dx) * 4, R, G, B, k * taper * taper);
            }
        } else {
          const k = kind === 2 ? 240 : energy * Math.min(2, diameter * diameter * 0.28);
          deposit(dst, R, G, B, k * (1 - fx) * (1 - fy));
          deposit(dst + 4, R, G, B, k * fx * (1 - fy));
          deposit(dst + 4 * w, R, G, B, k * (1 - fx) * fy);
          deposit(dst + 4 * w + 4, R, G, B, k * fx * fy);
          if (kind === 2)
            for (let j = 1; j < 5; j++) {
              const a = (k * 0.4) / (j * j);
              deposit(dst + 4 * j, R, G, B, a);
              deposit(dst - 4 * j, R, G, B, a);
              deposit(dst + 4 * w * j, R, G, B, a);
              deposit(dst - 4 * w * j, R, G, B, a);
            }
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
    glowPen.drawImage(canvas, 0, 0, glowCanvas.width, glowCanvas.height);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.64;
    ctx.drawImage(glowCanvas, 0, 0, w, h);
    ctx.restore();
    const radius = scale * (0.059 + 0.003 * s.energy[0]);
    ctx.save();
    ctx.translate(view.x, h - view.y);
    ctx.rotate(-view.roll);
    const gold = [
      c[0] + c[3] * 0.52 + c[6] * 0.15,
      c[1] + c[4] * 0.52 + c[7] * 0.15,
      c[2] + c[5] * 0.52 + c[8] * 0.15,
    ]
      .map((v) => Math.round(v * 242))
      .join(',');
    const glow = ctx.createRadialGradient(0, 0, radius * 0.8, 0, 0, radius * 3.7);
    for (const [p, alpha] of [
      [0, 1],
      [0.095, 0.96],
      [0.2, 0.35],
      [0.6, 0.08],
      [1, 0],
    ])
      glow.addColorStop(p, 'rgba(' + gold + ',' + alpha + ')');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow;
    ctx.fillRect(-4 * radius, -4 * radius, 8 * radius, 8 * radius);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#03040b';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgb(' + gold + ')';
    ctx.lineWidth = Math.max(1, radius * 0.034);
    ctx.stroke();
    ctx.strokeStyle = '#fff6d8';
    ctx.beginPath();
    ctx.moveTo(-1.6 * radius, 0);
    ctx.quadraticCurveTo(0, 0.29 * radius, 1.6 * radius, 0);
    ctx.stroke();
    ctx.restore();
  }
  return project;
}
