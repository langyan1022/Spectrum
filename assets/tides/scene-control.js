function createScene(stage,initialCanvas,sky) {
  let canvas=initialCanvas;
  let gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  const density=gl?(stage.clientWidth<650?.49:1):(stage.clientWidth<650?.41:.62);
  const field=makeClusterField(density), ejecta=makeStellarEjecta(field);
  const spin=makeGalacticMotion(field.systems);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const view={matrix:new Float32Array(9),bodies:spin.bodies,cx:0,cy:0,scale:1,dpr:1,exposure:1};
  let dirty=true,yaw=0,pitch=.62,palette=0,pointer=null,drawCloud;
  function useCanvas() {
    if(gl) {
      const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;gl=null;
      pointer=null;bindPointer();
    }
    drawCloud=canvasCloud(canvas,field,ejecta);dirty=true;
  }
  if(gl) {
    try {
      drawCloud=gpuCloud(canvas,gl,field,ejecta);
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();useCanvas();});
    } catch(error) {console.warn('切换到 Canvas 粒子渲染',error.message);useCanvas();}
  } else useCanvas();

  function drawSky(w,h) {
    const ctx=sky.getContext('2d');const dpr=view.dpr;
    sky.width=Math.round(w*dpr);sky.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    let seed=7865;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<Math.max(160,w*h/1550);i++) {
      const x=rand()*w,y=rand()*h,size=.24+.72*rand()**3;
      ctx.globalAlpha=.24+.38*rand();ctx.fillStyle=rand()<.25?'#edd0bf':'#d7d5f4';
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
      if(size>.92) {ctx.fillRect(x-2.8,y-.24,5.6,.48);ctx.fillRect(x-.24,y-2.8,.48,5.6);}
    }
    ctx.globalAlpha=1;
  }
  function resize() {
    const w=stage.clientWidth,h=stage.clientHeight;
    view.dpr=Math.min(devicePixelRatio||1,gl?2.75:2,Math.sqrt(7200000/Math.max(1,w*h)));
    canvas.width=Math.max(1,Math.round(w*view.dpr));canvas.height=Math.max(1,Math.round(h*view.dpr));
    view.cx=w*(w<650?.495:.535);view.cy=h*(w<650?.545:.52);
    view.scale=Math.min(w*(w<650?.415:.38),h*(w<650?.67:.70));
    view.exposure=.56;
    drawSky(w,h);dirty=true;
  }
  function camera() {
    const roll=stage.clientWidth<650?-.53:-.28;
    const c=Math.cos(yaw),s=Math.sin(yaw),e=Math.sin(pitch),f=Math.cos(pitch),a=Math.cos(roll),b=Math.sin(roll);
    view.matrix.set([a*c-b*e*s,b*c+a*e*s,f*s, -a*s-b*e*c,-b*s+a*e*c,f*c, b*f,-a*f,e]);
  }
  function reset() {yaw=0;pitch=.62;dirty=true;}
  function turn(dx,dy) {yaw+=dx;pitch=Math.max(-1.42,Math.min(1.42,pitch+dy));dirty=true;}
  function bindPointer() {
    canvas.onpointerdown=e=>{
      if(e.button!==0 || pointer) return;
      canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    };
    canvas.onpointermove=e=>{
      if(pointer?.id!==e.pointerId) return;
      turn((e.clientX-pointer.x)*.006,(e.clientY-pointer.y)*.004);
      pointer.x=e.clientX;pointer.y=e.clientY;
    };
    const release=e=>{if(pointer?.id===e.pointerId) pointer=null;};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
    canvas.ondblclick=reset;
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)) return;
      e.preventDefault();
      if(e.key==='Home') reset();
      else turn(e.key==='ArrowLeft'?-.13:e.key==='ArrowRight'?.13:0,e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0);
    };
  }
  bindPointer();resize();new ResizeObserver(resize).observe(stage);
  return {
    reset,
    setPalette(value) {palette=value;dirty=true;},
    draw(dt,bands,levels,playing) {
      const hadTrails=ejecta.count>0;
      const changed=field.update(dt,bands,levels,reduced.matches?.22:1);
      ejecta.update(dt,bands,levels,playing,reduced.matches?.22:1);
      const rotating=spin.advance(dt,levels,reduced.matches);
      if(!dirty && !changed && !rotating && !hadTrails && !ejecta.count)return;
      camera();spin.compose(view.matrix);drawCloud(view,palette,changed);dirty=false;
    }
  };
}
