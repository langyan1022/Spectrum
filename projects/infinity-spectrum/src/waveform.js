// 单独生成波形预览，播放器和频谱分析仍然使用原始采样率。
export function createTimeline(canvas, slider) {
  const pen = canvas.getContext('2d');
  let aura = false;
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
    const gradient = pen.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, aura ? '#ffc16c' : '#ff7966');
    gradient.addColorStop(.55, aura ? '#fff7be' : '#f1ddff');
    gradient.addColorStop(1, aura ? '#5afaea' : '#3dceff');
    for (const [x, length] of points) {
      const t = x / w;
      pen.strokeStyle = t < played ? gradient : t < hover ? '#e4efff' : 'rgba(199,215,233,.42)';
      pen.beginPath();
      pen.moveTo(x, (h - length) / 2);
      pen.lineTo(x, (h + length) / 2);
      pen.stroke();
    }
    pen.fillStyle = '#f0f7ff';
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
      /* 浏览器可以直接播放时保留时间轴。 */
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
    tint(mode) { aura = mode === 'aura'; paint(); },
    progress(fraction) {
      played = fraction;
      paint();
    },
  };
}

export function paintAlbum(canvas, index) {
  const ctx = canvas.getContext('2d'),
    n = canvas.width;
  const frame = ctx.createImageData(n, n);
  const [hot, cold] = [
    [[1,.092,.08],[.04,.54,1]],
    [[1,.54,.10],[.08,1,.74]],
    [[1,.56,.25],[.48,.24,.91]]
  ][index % 3];
  let seed = 826 + index;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u=x/n-.5, v=y/n-.5;
      const stars = random() > .966 ? random()**3 : 0;
      const a = .16*Math.sin(5.6*u+index*.85)+.14*u;
      const b = .19*Math.sin(5.1*u-index*.66)+.29*u;
      const w = Math.abs(v-a), z = Math.abs(v+b-.02);
      const density = .7+.6*random();
      const ribbon = t => Math.exp(-11*t)*(.49+.96*Math.sin(127*t+u*2.6)**8) + 1.1*Math.exp(-92*t);
      const red = ribbon(w), blue = ribbon(z);
      const k = 4 * (y * n + x);
      for (let c = 0; c < 3; c++) {
        const light = (hot[c]*red+cold[c]*blue)*density + .49*(red*blue);
        frame.data[k + c] = [10, 14, 24][c] + 245 * (1 - Math.exp(-light)) + 154 * stars;
      }
      frame.data[k + 3] = 255;
    }
  ctx.putImageData(frame, 0, 0);
}
