function createScene(stage, initialCanvas, sky) {
  const TAU = Math.PI * 2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let canvas = initialCanvas;
  let w = 0, h = 0, ratio = 1, radius = 1, cx = 0, cy = 0;
  let rotation = 0, lean = 0, drift = 0, clock = 0, palette = 0, pointer = null;
  let gpu = null, fallback = null, dirty = true;
  const picture = new Image();
  const themes = ['none', 'hue-rotate(284deg) saturate(1.18)', 'sepia(.72) saturate(1.85)'];
  function paintSky() {
    sky.width = Math.round(w * ratio); sky.height = Math.round(h * ratio);
    const ctx = sky.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    let seed = 5781;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const count = Math.max(270, Math.round(w*h/780));
    for (let i=0; i<count; i++) {
      const x=rand()*w, y=rand()*h, size=.22+rand()**3*1.0;
      const hue=rand(), alpha=.21+rand()*.48;
      ctx.fillStyle=hue<.28 ? 'rgba(248,208,192,'+alpha+')' : 'rgba(210,208,247,'+alpha+')';
      ctx.beginPath(); ctx.arc(x,y,size,0,TAU); ctx.fill();
      if (size>1.13 && hue<.5) {
        const glow=ctx.createRadialGradient(x,y,0,x,y,5.5);
        glow.addColorStop(0,'#e9d7ff99'); glow.addColorStop(.23,'#ceb8ee38'); glow.addColorStop(1,'#bea8e600');
        ctx.fillStyle=glow; ctx.fillRect(x-6,y-6,12,12);
        ctx.strokeStyle='#ebd8fb80'; ctx.lineWidth=.5;
        ctx.beginPath(); ctx.moveTo(x-3.3,y); ctx.lineTo(x+3.3,y); ctx.moveTo(x,y-3.3);ctx.lineTo(x,y+3.3);ctx.stroke();
      }
    }
  }
  const vertex = 'attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}';
  const fragment = `
    precision highp float;
    uniform sampler2D plate, spectrum;
    uniform vec2 screen, center;
    uniform float scale, tilt, turn, roll, time, theme, motion;
    uniform vec3 levels;
    mat2 rotate(float a) {float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float hash(vec2 p) {return fract(sin(mod(dot(p,vec2(127.1,311.7)), 6.2831))*43758.5453);}
    void main() {
      vec2 p=(vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y)-center)/scale;
      vec2 plane=rotate(-roll)*p;
      plane.y/=tilt;
      float r=length(plane), bass=levels.x, mid=levels.y, high=levels.z;
      float energy=texture2D(spectrum,vec2(clamp(.04+r*.84,.015,.99),.5)).r;
      float wave=sin(22.*r-time*2.35)*energy;
      float expansion=(.115*bass*exp(-4.*r)+.027*wave)*motion;
      vec2 disk=rotate(-turn-(.12*mid*sin(9.*r-time*.65)+.064*wave)*motion)*plane/(1.+expansion);
      vec2 uv=disk/2.64+.5;
      vec3 gas=texture2D(plate,clamp(uv,0.,1.)).rgb;
      float luma=dot(gas,vec3(.27,.52,.21));
      gas=max(vec3(0.),mix(vec3(luma),gas,1.38));
      vec3 halo=vec3(.98,.46,.27), flareColor=vec3(1.,.77,.55);
      if(theme>.5 && theme<1.5){
        gas=vec3(.57*gas.b+.12*gas.r,.83*gas.r+.22*gas.g,.88*gas.g+.28*gas.b);
        halo=vec3(.22,.82,.80); flareColor=vec3(.78,1.,.96);
      } else if(theme>1.5){
        gas=vec3(1.12*gas.r+.28*gas.b,.65*gas.g+.20*gas.r,.40*gas.b+.12*gas.g);
        halo=vec3(1.,.36,.13); flareColor=vec3(1.,.82,.54);
      }
      float core=exp(-r*r*49.);
      float crest=pow(.5+.5*cos(r*36.-time*3.5+.7*sin(2.*atan(disk.y,disk.x))),7.);
      float intensity=1.03+.58*bass*core+.30*mid*(1.-core)+(.16+.98*crest)*energy;
      vec3 color=gas*intensity;
      float spark=exp(-dot(p,p)/( .00045*(1.+1.5*bass)));
      color+=halo*(.17+.28*bass)*exp(-dot(p,p)*52.) + flareColor*spark*(.65+.55*bass);
      color+=flareColor*.13*exp(-abs(p.y+.035*p.x)*590.-abs(p.x)*12.)*(1.+bass);
      vec2 grid=disk*173.;
      vec2 id=floor(grid), pos=fract(grid)-.18-.64*vec2(hash(id),hash(id+19.));
      float twinkle=.45+.55*sin(time*2.4+6.28*hash(id+9.));
      float stars=exp(-dot(pos,pos)*74.)*step(.86,hash(id+3.))*smoothstep(.025,.21,luma);
      color+=vec3(.92,.84,1.)*stars*high*(.7+twinkle);
      float orbit=abs(r-1.036);
      float ring=exp(-orbit*scale*1.25)*.068;
      ring*=.40+.60*smoothstep(-.26,.81,cos(atan(plane.y,plane.x)-.9));
      color+=vec3(.83,.69,.92)*ring;
      color/=1.+max(0.,max(color.r,max(color.g,color.b))-.83)*.38;
      gl_FragColor=vec4(color,1.);
    }`;
  function startGpu() {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if (!gl) return null;
    function shader(type,source) {
      const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const point=gl.getAttribLocation(program,'point'); gl.enableVertexAttribArray(point); gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    const loc={};
    for (const name of 'plate spectrum screen center scale tilt turn roll time theme levels motion'.split(' ')) loc[name]=gl.getUniformLocation(program,name);
    for (const [unit,key] of ['plate','spectrum'].entries()) {
      gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.uniform1i(loc[key],unit);
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,64,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array(64));
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    return function drawGPU(bands,levels,tilt,roll) {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,1,gl.LUMINANCE,gl.UNSIGNED_BYTE,bands);
      gl.uniform2f(loc.screen,canvas.width,canvas.height); gl.uniform2f(loc.center,cx*ratio,cy*ratio);
      gl.uniform1f(loc.scale,radius*ratio); gl.uniform1f(loc.tilt,tilt); gl.uniform1f(loc.roll,roll);
      gl.uniform1f(loc.turn,drift+rotation); gl.uniform1f(loc.theme,palette); gl.uniform1f(loc.time,clock);
      gl.uniform1f(loc.motion,reduced.matches?.12:1.); gl.uniform3fv(loc.levels,levels);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  function useFallback() {
    if (fallback) return;
    const copy=canvas.cloneNode(false); canvas.replaceWith(copy); canvas=copy;
    gpu=null; fallback=canvas.getContext('2d'); dirty=true; bindPointer();
  }
  function resize() {
    w=stage.clientWidth; h=stage.clientHeight;
    ratio=Math.min(devicePixelRatio || 1,1.6,Math.sqrt(2200000/Math.max(1,w*h)));
    canvas.width=Math.max(1,Math.round(w*ratio)); canvas.height=Math.max(1,Math.round(h*ratio));
    cx=w*(w<=650?.50:.536); cy=h*(w<=650?.54:.51);
    radius=Math.min(w*(w<=650?.55:.47),h*(w<=650?.73:.74));
    dirty=true;
    paintSky();
  }
  function reset() { rotation=0; drift=0; lean=0; dirty=true; }
  function changeTilt(delta) { lean=Math.max(-.31,Math.min(.36,lean+delta)); }
  function bindPointer() {
    canvas.addEventListener('pointerdown',e=>{
      if (e.button!==0 || pointer) return;
      canvas.setPointerCapture(e.pointerId); pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    canvas.addEventListener('pointermove',e=>{
      if (pointer?.id!==e.pointerId) return;
      rotation+=(e.clientX-pointer.x)*.006; changeTilt((e.clientY-pointer.y)*.0026); dirty=true;
      pointer.x=e.clientX; pointer.y=e.clientY;
    });
    const release=e=>{if (pointer?.id===e.pointerId) pointer=null;};
    canvas.addEventListener('lostpointercapture',release); canvas.addEventListener('pointerup',release);
    canvas.addEventListener('pointercancel',release);
    canvas.addEventListener('dblclick',reset);
    canvas.addEventListener('keydown',e=>{
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key)) return;
      e.preventDefault(); dirty=true;
      if (e.key==='Home') reset();
      if (e.key==='ArrowLeft') rotation-=.13;
      if (e.key==='ArrowRight') rotation+=.13;
      if (e.key==='ArrowUp') changeTilt(.04);
      if (e.key==='ArrowDown') changeTilt(-.04);
    });
  }
  bindPointer(); resize(); new ResizeObserver(resize).observe(stage);
  picture.onload=()=>{
    dirty=true;
    try { gpu=startGpu(); } catch (error) { console.warn('使用 Canvas 星系渲染',error.message); }
    if (!gpu) useFallback();
    else canvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); useFallback();});
  };
  picture.src=galaxyImage;
  return {
    reset,
    setPalette(value) {palette=value; dirty=true;},
    draw(dt,bands,levels,playing) {
      if (!gpu && !fallback) return;
      if (!playing && !dirty && levels[0]+levels[1]+levels[2]<.0001) return;
      dirty=false;
      clock+=reduced.matches?0:dt;
      if (playing && !pointer && !reduced.matches) drift+=dt*(.032+levels[1]*.035);
      const tilt=(w<=650?.75:.55)+lean, roll=w<=650?-.49:-.30;
      if (gpu) { gpu(bands,levels,tilt,roll); return; }
      if (!fallback) return;
      const ctx=fallback, [bass,mid,high]=levels;
      ctx.setTransform(ratio,0,0,ratio,0,0); ctx.clearRect(0,0,w,h);
      ctx.save(); ctx.translate(cx,cy); ctx.rotate(roll); ctx.scale(1,tilt);
      ctx.rotate(rotation+drift+mid*(reduced.matches?.01:.09));
      const side=2.64*radius*(1+bass*(reduced.matches?.01:.065));
      ctx.filter=themes[palette]; ctx.drawImage(picture,-side/2,-side/2,side,side);
      if (playing) {
        ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=.26*mid+.20*high; ctx.drawImage(picture,-side/2,-side/2,side,side);
        ctx.globalAlpha=.55*bass; const glow=ctx.createRadialGradient(0,0,0,0,0,side*.085);
        glow.addColorStop(0,'#ffe6c1'); glow.addColorStop(1,'#ffb48100');
        ctx.fillStyle=glow; ctx.fillRect(-side*.09,-side*.09,side*.18,side*.18);
      }
      ctx.restore();
    }
  };
}
