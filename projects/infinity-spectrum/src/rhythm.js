// 短窗专门检测起音，频谱显示沿用长窗。低音连奏时也能分辨下一次鼓点。
export function createRhythmMeter(ctx, input) {
  const node = ctx.createAnalyser();
  node.fftSize = 2048;
  node.smoothingTimeConstant = .09;
  input.connect(node);
  const binHz = ctx.sampleRate / node.fftSize;
  const db = new Float32Array(Math.min(node.frequencyBinCount, Math.ceil(5300/binHz)));
  const envelope = new Float32Array(db.length);
  let mean = 0, spread = 0, age = 1, peak = 0, previous = 0;
  function read(dt) {
    node.getFloatFrequencyData(db);
    let bass = 0, body = 0, edge = 0;
    for (let k = 1; k < db.length; k++) {
      const hz = k * binHz;
      const value = db[k] > -82 ? Math.pow(10, db[k] * .025) : 0;
      const rise = Math.max(0, value - envelope[k]);
      envelope[k] += (value-envelope[k])*(1-Math.exp(-dt/(rise>0 ? .034 : .077)));
      if (hz < 175) bass += rise*rise;
      else if (hz < 940) body += rise*rise;
      else edge += rise*rise;
    }
    const flux = Math.sqrt(bass + .29*body + .087*edge);
    const limit = .022 + mean + .95 * spread;
    const window = 1-Math.exp(-dt/.65);
    mean += (flux-mean)*window;
    spread += (Math.abs(flux-mean)-spread)*window;
    peak = Math.max(flux,peak*Math.exp(-dt/1.9));
    age += dt;
    const attack = flux > previous && flux > limit && age > .174;
    previous = flux;
    if (!attack) return 0;
    age = 0;
    const weight = Math.sqrt(bass + .64*body + .11*edge);
    return Math.min(1, (.2 + .9*flux/Math.max(.125,peak)) * Math.min(1, weight*5.5));
  }
  return { read };
}
