// Peak envelopes are generated once per selection. Local files are decoded
// in a low-rate mono context for the timeline, never for the playback path.
function createTimeline(canvas, slider) {
  const pen = canvas.getContext('2d');
  let peaks = null,
    hover = -1,
    request = 0,
    stroke,
    points = [],
    played = 0;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.floor(w / (w < 540 ? 3.4 : 4.1));
    points = [];
    const stride = w / count;
    for (let i = 0; i < count; i++) {
      let peak = 0;
      if (peaks) {
        const begin = Math.floor((i * peaks.length) / count),
          end = Math.ceil(((i + 1) * peaks.length) / count);
        for (let j = begin; j < end; j++) peak = Math.max(peak, peaks[j]);
      }
      const height = Math.max(2, Math.min(1, peak) * (h - 6));
      points.push([(i + 0.5) * stride, height]);
    }
    stroke = Math.max(1.25, Math.min(2.35, stride * 0.54));
    paint();
  }
  function paint() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    pen.clearRect(0, 0, w, h);
    pen.lineWidth = stroke;
    pen.lineCap = 'round';
    for (const [x, length] of points) {
      const t = x / w;
      pen.strokeStyle = t < played ? '#ffbd79' : t < hover ? '#f6e1c3' : 'rgba(220,224,238,.43)';
      pen.beginPath();
      pen.moveTo(x, (h - length) / 2);
      pen.lineTo(x, (h + length) / 2);
      pen.stroke();
    }
    pen.fillStyle = '#ffcb8b';
    pen.fillRect(Math.max(0, Math.min(w - 2, played * w - 1)), 0, 2, h);
    if (hover >= 0) {
      pen.fillStyle = '#f0ebdf';
      pen.fillRect(w * hover, 1, 1, h - 2);
    }
  }
  const cache = new WeakMap();
  async function load(file, key) {
    const id = ++request;
    peaks = cache.get(key) || null;
    hover = -1;
    played = 0;
    resize();
    if (peaks || file.size > 48 * 1024 * 1024) return;
    try {
      const decoder = new OfflineAudioContext(1, 1, 8000);
      const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
      if (id !== request) return;
      const samples = buffer.getChannelData(0),
        bins = Math.min(2200, samples.length);
      const data = new Float32Array(bins);
      let max = 0;
      for (let i = 0; i < bins; i++) {
        let power = 0;
        const start = Math.floor((samples.length * i) / bins),
          end = Math.floor((samples.length * (i + 1)) / bins);
        for (let j = start; j < end; j += 3) power += samples[j] ** 2;
        data[i] = Math.sqrt((3 * power) / Math.max(1, end - start));
        max = Math.max(max, data[i]);
      }
      if (max > 0) for (let i = 0; i < bins; i++) data[i] = Math.pow(data[i] / max, 0.84);
      peaks = data;
      cache.set(key, data);
      resize();
    } catch {
      /* The media element can still stream the track using the plain progress ruler. */
    }
  }
  slider.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const rect = slider.getBoundingClientRect();
    hover = (e.clientX - rect.left) / rect.width;
    paint();
  });
  slider.addEventListener('pointerleave', () => {
    hover = -1;
    paint();
  });
  new ResizeObserver(resize).observe(canvas);
  return {
    load,
    progress(fraction) {
      played = fraction;
      paint();
    },
  };
}

function paintAlbum(canvas, index) {
  const ctx = canvas.getContext('2d'),
    n = canvas.width;
  const frame = ctx.createImageData(n, n);
  const colors = [
    [1, 0.58, 0.24],
    [0.28, 0.72, 1],
    [0.85, 0.33, 0.61],
  ][index % 3];
  let seed = 826 + index;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n - 0.29,
        v = y / n - 0.71,
        d = Math.hypot(u, v),
        r = 0.49;
      const side = Math.max(0, (u - v) / Math.max(0.02, d * 1.414));
      const halo = side ** 4 * (Math.exp(-Math.abs(d - r) * 13) + 2.6 * Math.exp(-Math.abs(d - r) * 135));
      const ring = Math.abs(v + 0.51 * u - 0.03);
      const stars = (random() > 0.988 ? random() ** 2 : 0) * (d > r ? 1 : 0);
      const glow = (halo + side * 0.067) * (0.86 + 0.18 * random());
      const streaks = Math.exp(-ring * 14) * (0.46 + 0.38 * Math.sin(ring * 205) + 0.19 * random());
      const k = 4 * (y * n + x);
      for (let c = 0; c < 3; c++) {
        const light = colors[c] * (glow * 1.42 + streaks * 0.98);
        frame.data[k + c] = [10, 14, 24][c] + 245 * (1 - Math.exp(-light)) + 154 * stars;
      }
      frame.data[k + 3] = 255;
    }
  ctx.putImageData(frame, 0, 0);
}
