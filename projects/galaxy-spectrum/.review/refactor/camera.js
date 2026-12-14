const themes = [
  { name: '日冕', colors: [1, 0, 0, 0, 1, 0, 0, 0, 1], sky: [0.15, 0.31, 0.51] },
  { name: '冰潮', colors: [0.09, 0.59, 0.83, 0.16, 0.5, 0.61, 0.3, 0.33, 1.03], sky: [0.08, 0.42, 0.58] },
  { name: '绛紫', colors: [0.87, 0.14, 0.51, 0.45, 0.67, 0.43, 0.35, 0.21, 0.89], sky: [0.4, 0.19, 0.48] },
];
function createScene(stage, initialCanvas) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const options = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  };
  let canvas = initialCanvas,
    gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  const small = stage.clientWidth < 700;
  const field = buildUniverse(gl ? (small ? 0.56 : 1) : 0.29);
  const dynamics = makeDynamics();
  const view = {
    camera: new Float32Array(9),
    colors: new Float32Array(themes[0].colors),
    backdrop: new Float32Array(themes[0].sky),
  };
  let draw,
    pitch = 0.51,
    yaw = 0,
    zoom = 1,
    palette = 0,
    flying = false,
    flyTime = 0,
    blend = 0;
  let inertiaX = 0,
    inertiaY = 0,
    targetPitch = pitch,
    targetYaw = yaw,
    targetZoom = zoom;
  const pointers = new Map();
  let pinch = 0,
    lastPointer = 0;
  const optionsScale = { response: 1, rotation: 1 };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const ease = (x) => x * x * (3 - 2 * x);
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const ratio = Math.min(
      devicePixelRatio || 1,
      gl ? 2 : 1.3,
      Math.sqrt((gl ? 3300000 : 1450000) / Math.max(1, w * h))
    );
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  function software() {
    if (gl) {
      const copy = canvas.cloneNode(false);
      canvas.replaceWith(copy);
      canvas = copy;
      gl = null;
      pointers.clear();
      bindInput();
    }
    draw = cpuRenderer(canvas, field);
    resize();
  }
  if (gl) {
    try {
      if (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) throw Error('Vertex sampling unavailable');
      draw = createRenderer(canvas, field, gl);
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        software();
      });
    } catch (error) {
      console.warn('切换为软件绘制', error.message);
      software();
    }
  } else software();

  const flyButton = document.getElementById('fly');
  function setFlight(active) {
    flying = active;
    if (active) {
      flyTime = 0;
      targetPitch = 0.51;
      targetYaw = 0;
      targetZoom = 1;
      inertiaX = inertiaY = 0;
    }
    flyButton.setAttribute('aria-pressed', String(active));
    flyButton.querySelector('span').textContent = active ? '退出穿行' : '穿行';
    flyButton.title = active ? '退出穿行' : '沿星盘飞行';
  }
  function reset() {
    targetPitch = 0.51;
    targetYaw = 0;
    targetZoom = 1;
    inertiaX = inertiaY = 0;
    setFlight(false);
  }
  function turn(x, y) {
    targetYaw += x;
    targetPitch = clamp(targetPitch + y, -1.5, 1.5);
  }
  function distance() {
    const [a, b] = Array.from(pointers.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function bindInput() {
    canvas.onpointerdown = (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      inertiaX = inertiaY = 0;
      lastPointer = performance.now();
      if (pointers.size === 2) pinch = distance();
    };
    canvas.onpointermove = (e) => {
      const pt = pointers.get(e.pointerId);
      if (!pt) return;
      const x = e.clientX - pt.x,
        y = e.clientY - pt.y;
      pt.x = e.clientX;
      pt.y = e.clientY;
      if (pointers.size === 2) {
        const next = distance();
        targetZoom = clamp((targetZoom * next) / Math.max(pinch, 1), 0.55, 2.1);
        pinch = next;
        return;
      }
      const now = performance.now(),
        dt = Math.max(12, now - lastPointer) / 1000;
      lastPointer = now;
      const dx = x * 0.0055,
        dy = y * 0.004;
      turn(dx, dy);
      inertiaX = clamp(dx / dt, -1.8, 1.8);
      inertiaY = clamp(dy / dt, -1, 1);
    };
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (performance.now() - lastPointer > 85) inertiaX = inertiaY = 0;
    };
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = end;
    canvas.ondblclick = reset;
    canvas.onwheel = (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      targetZoom = clamp(targetZoom * Math.exp(-e.deltaY * 0.0008), 0.55, 2.1);
    };
    canvas.onkeydown = (e) => {
      const keys = {
        ArrowLeft: [-0.13, 0],
        ArrowRight: [0.13, 0],
        ArrowUp: [0, 0.09],
        ArrowDown: [0, -0.09],
      };
      if (e.key === 'Home') reset();
      else if (keys[e.key]) turn(...keys[e.key]);
      else return;
      e.preventDefault();
    };
  }
  function frame(dt, s) {
    const w = canvas.width,
      h = canvas.height,
      portrait = w / h < 0.91;
    const follow = reduced.matches ? 1 : 1 - Math.exp(-dt * 14);
    if (!pointers.size && !reduced.matches) {
      inertiaX *= Math.exp(-dt * 6.4);
      inertiaY *= Math.exp(-dt * 6.4);
      turn(inertiaX * dt, inertiaY * dt);
    }
    pitch += (targetPitch - pitch) * follow;
    yaw += (targetYaw - yaw) * follow;
    zoom += (targetZoom - zoom) * follow;
    blend = clamp(blend + (flying ? 1 : -1) * dt * (reduced.matches ? 4 : 0.48), 0, 1);
    const mix = ease(blend);
    if (flying && !reduced.matches) flyTime += dt;
    const phase = flyTime * 0.26;
    const bank = Math.sin(phase),
      glide = 0.5 - 0.5 * Math.cos(phase);
    const attitude = pitch + mix * (-0.314 + 0.102 * bank);
    const turnAngle = yaw + mix * (0.49 * Math.sin(phase * 0.87) + 0.13 * bank);
    const roll = (portrait ? 0.52 : 0.25) + mix * (-0.26 + 0.15 * bank);
    const c = Math.cos(turnAngle),
      sn = Math.sin(turnAngle),
      a = Math.cos(roll),
      b = Math.sin(roll);
    const e = Math.sin(attitude),
      f = Math.cos(attitude);
    view.camera.set([
      a * c - b * e * sn,
      b * c + a * e * sn,
      -f * sn,
      -a * sn - b * e * c,
      -b * sn + a * e * c,
      -f * c,
      -b * f,
      a * f,
      e,
    ]);
    view.pitch = attitude;
    view.roll = roll;
    view.distance = 3.9 - mix * (2.38 + 0.36 * glide);
    const stageScale = Math.min(w * (portrait ? 0.57 : 0.39), h * (portrait ? 0.49 : 0.654));
    const push = 1 + 0.017 * s.energy[0] + 0.019 * s.impulses[0];
    view.scale = stageScale * zoom * (1 + mix * (0.52 + 0.46 * glide)) * push;
    view.x = w * (0.5 + 0.089 * mix * bank);
    view.y = h * ((portrait ? 0.546 : 0.53) + mix * (0.072 + 0.035 * Math.cos(phase)));
    for (let i = 0; i < 9; i++) view.colors[i] += (themes[palette].colors[i] - view.colors[i]) * follow;
    for (let i = 0; i < 3; i++) view.backdrop[i] += (themes[palette].sky[i] - view.backdrop[i]) * follow;
    try {
      draw(view, s);
    } catch (error) {
      if (!gl) throw error;
      console.warn('图形设备无法绘制星盘，已启用软件绘制', error.message);
      software();
      draw(view, s);
    }
  }
  flyButton.addEventListener('click', () => setFlight(!flying));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && flying) setFlight(false);
  });
  bindInput();
  resize();
  new ResizeObserver(resize).observe(stage);
  return {
    reset,
    setPalette(index) {
      palette = index;
    },
    adjust(key, value) {
      optionsScale[key] = value;
    },
    draw(dt, bands, levels) {
      frame(dt, dynamics.step(dt, bands, levels, !reduced.matches, optionsScale));
    },
  };
}
