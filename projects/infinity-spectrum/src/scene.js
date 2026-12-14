import { createRenderer } from './renderer.js';
import { createSound } from './sound.js';
import { createBinary } from './binary.js';
import { createTaiji } from './taiji.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const tau = 2 * Math.PI;
const wrap = angle => angle - Math.round(angle / tau) * tau;

export function createScene(stage, canvas, orbit, center=location.hash.slice(1)) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const config = {
    response: 1, rotation: 1, center: 'flow', classic: false,
    aura: Number(document.documentElement.dataset.mode === 'aura')
  };
  const gl = canvas.getContext('webgl2', {
    powerPreference: 'high-performance', alpha: false, antialias: false, depth: false, stencil: false
  });
  const notice = document.querySelector('#notice');
  if (!gl) {
    notice.textContent = '请在开启硬件加速、支持 WebGL 2 的浏览器中打开。';
    notice.hidden = false;
    return { reset() {}, adjust() {}, draw() {} };
  }
  let render = createRenderer(gl);
  const signal = createSound();
  const pair = createBinary(stage.clientWidth<690 ? 1740 : 3540);
  const fish = createTaiji();
  let yaw = 0, pitch = 0, zoom = 1, targetX = 0, targetY = 0, targetZoom = 1;
  let velocityX = 0, velocityY = 0, manual = false, lastMove = 0;
  let orbiting = false, blend = config.aura, wide = 0;
  let binary = Number(center === 'binary'), prism = Number(center === 'prism');
  let taiji = Number(center === 'taiji');
  const touches = new Map();
  let targets, pendingTap = null, hover = null;
  const interactive = () => !config.classic && (config.center==='binary' || config.center==='taiji')
    && config.rotation>0 && !reduced.matches;
  function pulseAt(x,y) {
    if (!targets || !interactive()) return null;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    let phase=null;
    for (let i=0;i<6;i+=3) {
      const d=Math.hypot(targets[i]*w-x,targets[i+1]*h-y);
      if (d<Math.max(23,targets[i+2]*w)) return 0;
    }
    if (config.center==='taiji') {
      let nearest=Math.max(20,targets[2]*w*1.74);
      for (let i=6;i<targets.length;i+=3) {
        const d=Math.hypot(targets[i]*w-x,targets[i+1]*h-y);
        if (d<nearest) {
          nearest=d;
          phase=targets[i+2];
        }
      }
    }
    return phase;
  }
  function resize() {
    const w = Math.max(1,stage.clientWidth), h = Math.max(1,stage.clientHeight);
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3800000 / (w*h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  function setOrbit(on) {
    orbiting = on;
    orbit.setAttribute('aria-pressed', String(on));
    orbit.title = on ? '停止环绕（O）' : '自动环绕（O）';
    velocityX = velocityY = 0;
    manual = true;
  }
  function reset() {
    setOrbit(false);
    manual = false;
    targetX = yaw - wrap(yaw);
    targetY = pitch - wrap(pitch);
    targetZoom = 1;
  }
  function span() {
    const [a,b] = touches.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function turn(dx,dy) {
    targetX += dx;
    targetY += dy;
  }
  orbit.addEventListener('click', () => orbiting ? reset() : setOrbit(true));
  canvas.onpointerdown = e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    hover=null;
    for (const prev of touches.values()) prev.tap=null;
    const tap=touches.size ? null : pulseAt(e.offsetX,e.offsetY);
    touches.set(e.pointerId, {x:e.clientX, y:e.clientY, tap});
    lastMove = performance.now();
    velocityX = velocityY = 0;
  };
  canvas.onpointermove = e => {
    const prev = touches.get(e.pointerId);
    if (!prev) {
      if (e.pointerType==='mouse') hover={x:e.offsetX,y:e.offsetY};
      return;
    }
    if (prev.tap!==null && Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<7) return;
    prev.tap=null;
    const old = touches.size === 2 ? span() : 0;
    const dx = (e.clientX-prev.x) * .0052, dy = (e.clientY-prev.y) * .0048;
    prev.x = e.clientX;
    prev.y = e.clientY;
    if (old) {
      targetZoom = clamp(targetZoom * span() / old, .48, 3.2);
      return;
    }
    if (orbiting) setOrbit(false);
    manual = true;
    const now = performance.now(), speed = 1000 / Math.max(16, now-lastMove);
    lastMove = now;
    turn(dx,dy);
    velocityX = clamp(dx * speed, -2, 2);
    velocityY = clamp(dy * speed, -1.5, 1.5);
  };
  canvas.onpointerleave = () => {hover=null;};
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    const prev=touches.get(e.pointerId);
    if (e.type==='pointerup' && prev && prev.tap!==null && Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<7)
      pendingTap=prev.tap;
    touches.delete(e.pointerId);
    if (performance.now() - lastMove > 72) velocityX = velocityY = 0;
  };
  canvas.ondblclick = reset;
  canvas.onwheel = e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    targetZoom = clamp(targetZoom * Math.exp(-.00085 * e.deltaY),.48,3.2);
  };
  canvas.onkeydown = e => {
    const axes = {ArrowLeft:[-.17,0],ArrowRight:[.17,0],ArrowUp:[0,.17],ArrowDown:[0,-.17]};
    if (e.key === 'Enter' && interactive()) {
      if (!e.repeat) pendingTap=0;
    } else if (e.key === 'Home') reset();
    else if (axes[e.key]) { setOrbit(false); turn(...axes[e.key]); }
    else return;
    e.preventDefault();
  };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    notice.textContent = '正在恢复图形设备…';
    notice.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    render = createRenderer(gl);
    notice.hidden = true;
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  function draw(dt, bands, levels, playing, strike) {
    if (gl.isContextLost()) return;
    const still = reduced.matches;
    const s = signal.advance(dt,bands,levels,config,still);
    const follow = still ? 1 : 1 - Math.exp(-dt*12);
    if (orbiting && !touches.size) {
      turn(dt * .24, dt * .12);
    } else if (!touches.size && !still) {
      velocityX *= Math.exp(-dt*6);
      velocityY *= Math.exp(-dt*6);
      turn(dt * velocityX, dt * velocityY);
    }
    if (!manual) {
      const drift=config.center==='taiji' && !config.classic ? .22 : 1;
      targetX = targetX - wrap(targetX) + drift*((config.classic ? .24 : .049) + .105*Math.sin(s.time*.149));
      targetY = targetY - wrap(targetY) + drift*((config.classic ? .17 : .04) + .086*Math.sin(s.time*.217));
    }
    yaw += (targetX-yaw) * follow;
    pitch += (targetY-pitch) * follow;
    zoom += (targetZoom-zoom) * follow;
    const fade = still ? 1 : 1 - Math.exp(-dt*7);
    binary += (Number(config.center==='binary')-binary)*fade;
    taiji += (Number(config.center==='taiji')-taiji)*fade;
    const tapped=interactive() ? pendingTap : null;
    s.pair = pair.advance(dt,strike,s.energy,config,still,binary>.002 && !config.classic,tapped!==null && config.center==='binary');
    if (taiji>.001 && !config.classic)
      s.fish=fish.advance(dt,s,config.rotation,still,config.center==='taiji' ? tapped : null,strike*config.response);
    pendingTap=null;
    prism += (Number(config.center==='prism')-prism)*fade;
    blend += clamp(config.aura - blend, still ? -1 : -dt*1.08, still ? 1 : dt*1.08);
    const immersed = document.fullscreenElement && stage.parentElement.classList.contains('immersed');
    wide += (Number(immersed)-wide) * (still ? 1 : 1-Math.exp(-dt*4));
    const {width:w, height:h} = canvas;
    const portrait = w/h < .84;
    const shape = blend*blend*(3-2*blend);
    const scale = Math.min(w * (portrait ? .083 : .077 + wide*.004), h * (.142 + .033*wide - .015*taiji*(1-wide))) * zoom;
    const roll = (.016 + (portrait ? .11 : .017)*Math.sin(.13*s.time) + .008*shape)*(1-.87*taiji);
    targets=render({
      yaw:wrap(yaw),pitch:wrap(pitch),zoom,roll,scale,
      x: .5, y: .5 + (1-taiji)*(1-wide)*(portrait ? .033 : .047),
      classic:config.classic, binary, prism, taiji, playing, aura:shape,
      kind:config.aura ? 'aura' : 'beam'
    },s);
    canvas.toggleAttribute('data-pulse',!!hover && pulseAt(hover.x,hover.y)!==null);
  }
  return {reset, draw, pulse(){if(interactive())pendingTap=0}, adjust(key,value){ config[key] = value; }};
}
