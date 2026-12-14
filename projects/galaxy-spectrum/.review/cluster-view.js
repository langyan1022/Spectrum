const nebulaPalettes=[
  [[1,.81,.52],[1,.39,.15],[.98,.23,.49],[.49,.31,.97],[.23,.57,1],[.25,.82,.90],[.86,.89,1]],
  [[.76,1,.85],[.17,.84,.61],[.21,.76,.82],[.24,.41,.93],[.33,.64,1],[.46,.95,.82],[.85,.99,1]],
  [[1,.88,.59],[1,.48,.15],[1,.24,.14],[.78,.24,.42],[.85,.41,.32],[1,.70,.31],[1,.9,.78]]
];

function gpuCloud(canvas,gl,field) {
  const vertex=[
    'attribute vec3 position; attribute vec4 material;',
    'uniform mat3 camera; uniform vec2 viewport, origin; uniform float radius, dpr, pointLimit, exposure;',
    'uniform vec3 colors[7]; varying vec3 tint; varying float light, kind;',
    'void main(){',
    '  vec3 p=camera*position; float perspective=3.6/(3.6-.52*p.z);',
    '  vec2 screen=origin+p.xy*radius*perspective;',
    '  gl_Position=vec4(2.*screen.x/viewport.x-1.,1.-2.*screen.y/viewport.y,0.,1.);',
    '  float diameter=radius*perspective*material.y;',
    '  gl_PointSize=clamp(diameter,1.28*dpr,pointLimit);',
    '  tint=colors[int(material.x+.5)]; kind=material.w;',
    '  light=material.z*exposure*(kind<.5?clamp(diameter/(1.28*dpr),.46,1.):1.);',
    '}'
  ].join('\n');
  const fragment=[
    'precision mediump float; varying vec3 tint; varying float light, kind;',
    'void main(){',
    '  vec2 p=gl_PointCoord*2.-1.; float r2=dot(p,p);',
    '  if(r2>=1.) discard;',
    '  float mask=exp(-3.3*r2)*(1.-r2);',
    '  if(kind>.5 && kind<1.5) mask=exp(-3.6*r2)*(1.-r2);',
    '  if(kind>1.5){',
    '    float ray=exp(-44.*min(abs(p.x),abs(p.y)))*exp(-3.2*sqrt(r2));',
    '    mask=(exp(-19.*r2)+.31*ray+.20*exp(-3.9*r2))*(1.-r2);',
    '  }',
    '  gl_FragColor=vec4(tint*light*mask,1.);',
    '}'
  ].join('\n');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniforms={};
  for(const name of ['camera','viewport','origin','radius','dpr','pointLimit','exposure','colors[0]']) uniforms[name]=gl.getUniformLocation(program,name);
  function attribute(name,values,length,usage) {
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,values,usage);
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,length,gl.FLOAT,false,0,0);
    return b;
  }
  attribute('material',field.look,4,gl.STATIC_DRAW);
  const coords=attribute('position',field.positions,3,gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,1);
  gl.uniform1f(uniforms.pointLimit,gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
  let lastPalette=-1;
  return (view,palette,changed)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    if(changed) {
      gl.bindBuffer(gl.ARRAY_BUFFER,coords);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,field.positions);
    }
    if(lastPalette!==palette) {
      gl.uniform3fv(uniforms['colors[0]'],new Float32Array(nebulaPalettes[palette].flat()));
      lastPalette=palette;
    }
    gl.uniformMatrix3fv(uniforms.camera,false,view.matrix);
    gl.uniform2f(uniforms.viewport,canvas.width,canvas.height);
    gl.uniform2f(uniforms.origin,view.cx*view.dpr,view.cy*view.dpr);
    gl.uniform1f(uniforms.radius,view.scale*view.dpr);gl.uniform1f(uniforms.dpr,view.dpr);
    gl.uniform1f(uniforms.exposure,view.exposure);
    gl.drawArrays(gl.POINTS,0,field.count);
  };
}

function canvasCloud(canvas,field,density) {
  const ctx=canvas.getContext('2d');
  const stride=Math.max(1,Math.round(field.count/18000)), sprites=[];
  for(const colors of nebulaPalettes) {
    sprites.push(colors.map(rgb=>{
      const tile=document.createElement('canvas');tile.width=tile.height=40;
      const pen=tile.getContext('2d'), color=rgb.map(x=>Math.round(255*x)).join(',');
      const glow=pen.createRadialGradient(20,20,0,20,20,20);
      for(const [r,a] of [[0,1],[.25,.77],[.52,.30],[.8,.045],[1,0]]) glow.addColorStop(r,'rgba('+color+','+a+')');
      pen.fillStyle=glow;pen.fillRect(0,0,40,40);
      return tile;
    }));
  }
  return (view,palette)=>{
    const {matrix:m,scale,dpr}=view, pos=field.positions, look=field.look;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,canvas.width/dpr,canvas.height/dpr);
    ctx.globalCompositeOperation='lighter';
    const magnify=Math.sqrt(stride/density)*.88;
    for(let j=0;j<field.count;j+=stride) {
      const k=j*3,a=j*4,x=pos[k],y=pos[k+1],z=pos[k+2];
      const perspective=3.6/(3.6-.52*(m[2]*x+m[5]*y+m[8]*z));
      const s=scale*perspective;
      const sx=view.cx+(m[0]*x+m[3]*y+m[6]*z)*s,sy=view.cy+(m[1]*x+m[4]*y+m[7]*z)*s;
      const d=Math.max(1.25,look[a+1]*s*magnify);
      ctx.globalAlpha=Math.min(1,look[a+2]*1.22);
      ctx.drawImage(sprites[palette][look[a]],sx-d/2,sy-d/2,d,d);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  };
}

function createScene(stage,initialCanvas,sky) {
  let canvas=initialCanvas;
  let gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  const density=gl?(stage.clientWidth<650?.68:1):.26;
  const field=makeClusterField(density);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const view={matrix:new Float32Array(9),cx:0,cy:0,scale:1,dpr:1,exposure:1};
  let dirty=true,yaw=0,pitch=.62,palette=0,pointer=null,drawCloud;
  function useCanvas() {
    if(gl) {
      const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;gl=null;
      pointer=null;bindPointer();
    }
    drawCloud=canvasCloud(canvas,field,density);dirty=true;
  }
  if(gl) {
    try {
      drawCloud=gpuCloud(canvas,gl,field);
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
    view.dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2300000/Math.max(1,w*h)));
    canvas.width=Math.max(1,Math.round(w*view.dpr));canvas.height=Math.max(1,Math.round(h*view.dpr));
    view.cx=w*(w<650?.495:.535);view.cy=h*(w<650?.545:.52);
    view.scale=Math.min(w*(w<650?.395:.34),h*(w<650?.65:.68));
    view.exposure=1.18/Math.sqrt(density);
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
    draw(dt,bands,levels) {
      const changed=field.update(dt,bands,levels,reduced.matches?.22:1);
      if(!dirty && !changed) return;
      camera();drawCloud(view,palette,changed);dirty=false;
    }
  };
}
