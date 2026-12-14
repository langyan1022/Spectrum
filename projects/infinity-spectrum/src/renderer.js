import { InfinityRenderer, VS_FULL, startProgram } from './infinity-neural.js';
import vertex from './flow.vert?raw';
import fragment from './light.frag?raw';
import resolve from './resolve.frag?raw';
import taijiVertex from './taiji.vert?raw';
import taijiFragment from './taiji.frag?raw';
import shape from './taiji-shape.glsl?raw';

function link(gl, bundle) {
  const {prog,vs,fs,name} = bundle;
  if (!gl.getProgramParameter(prog,gl.LINK_STATUS)) {
    throw new Error([name,gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs),gl.getProgramInfoLog(prog)].join(' '));
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const uniforms = {};
  for (let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++) {
    const key = gl.getActiveUniform(prog,i).name;
    uniforms[key] = gl.getUniformLocation(prog,key);
  }
  return {prog, uniforms};
}

function basis(yaw,pitch,roll,m) {
  const a=Math.cos(yaw), b=Math.sin(yaw);
  const c=Math.cos(pitch),d=Math.sin(pitch);
  const e=Math.cos(roll), f=Math.sin(roll);
  m.set([a*e-b*d*f,a*f+b*d*e,-b*c,
         -c*f,c*e,d,b*e+a*d*f,b*f-a*d*e,a*c]);
}

export function createRenderer(gl) {
  const canvas=gl.canvas;
  const original = new InfinityRenderer(canvas,'standalone',gl);
  const vs=startProgram(gl, vertex+'\n'+shape, fragment,'粒子');
  const combine=startProgram(gl,VS_FULL,resolve,'合成');
  const taiji=startProgram(gl,taijiVertex+'\n'+shape,taijiFragment,'太极');
  const detail = canvas.clientWidth < 690 ? .58 : 1;
  const matrix=new Float32Array(9);
  const lens=new Float32Array(4);
  const targets=new Float32Array(6+2*49*3);
  const stars=targets.subarray(0,6);
  const arm=new Float32Array(3);
  const p=link(gl,vs);
  const f=link(gl,combine);
  const fish=link(gl,taiji);
  const eye=new Float32Array(3);
  if(!original.checkReady(true)) throw Error('无法编译正无穷着色器');
  const view=gl.createVertexArray();
  const stream=gl.createBuffer();
  const motes=gl.createVertexArray();
  gl.bindVertexArray(motes);
  gl.bindBuffer(gl.ARRAY_BUFFER,stream);
  for (let i=0;i<2;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
    gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(view);
  const forces=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,forces);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,64,2);
  const units=['sceneTex','b1','b2','b3','b4','b5','b6'];
  function bind(tex,unit,location){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(location,unit);
  }
  function common(u,v,s) {
    const w=canvas.width,h=canvas.height;
    gl.uniform2f(u.screen,w,h);
    gl.uniform4fv(u.lens,lens);
    gl.uniform4f(u.config,v.aura,v.binary,original.hdr ? 1 : .33,detail);
    gl.uniformMatrix3fv(u.camera,false,matrix);
    gl.uniform4fv(u.sound,s.energy);
    if (u.clock) gl.uniform4f(u.clock,s.time,s.travel,v.prism,s.impulses[2]);
    if (u.taiji) {
      const t=s.fish;
      if (t) {
        gl.uniformMatrix3fv(u.tide,false,t.frame);
        gl.uniform4f(u.taiji,v.taiji,t.angle,t.current,t.light);
        gl.uniform2fv(u['surges[0]'],t.pulses);
      } else gl.uniform4f(u.taiji,0,0,0,0);
    }
  }
  // 星核的点击范围和粒子着色器共用投影矩阵，坐标以画布宽高为单位。
  function project(star,i) {
    const [x,y,z]=star;
    const m=matrix;
    const depth=m[2]*x+m[5]*y+m[8]*z;
    const scale=lens[2]*lens[3]/(lens[3]-depth);
    targets[i]=(lens[0]+scale*(m[0]*x+m[3]*y+m[6]*z))/canvas.width;
    targets[i+1]=1-(lens[1]+scale*.89*(m[1]*x+m[4]*y+m[7]*z))/canvas.height;
    targets[i+2]=.32*scale/canvas.width;
  }
  function draw(group, count, samples=1, primitive=gl.POINTS) {
    gl.uniform1i(p.uniforms.layer,group);
    gl.uniform1i(p.uniforms.steps,samples);
    gl.drawArrays(primitive,0,count*samples);
  }
  function drawFish(v,s) {
    const u=fish.uniforms;
    const m=s.fish.frame;
    gl.useProgram(fish.prog);
    gl.bindVertexArray(view);
    common(u,v,s);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(u.layer,0);
    gl.uniform1i(u.steps,184);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,370,192);
    const group=(id,lanes,n)=>{
      gl.uniform1i(u.layer,id);
      gl.uniform1i(u.steps,n);
      gl.drawArraysInstanced(gl.POINTS,0,n,lanes*2);
    };
    group(1,1,Math.round(55700*detail));
    group(2,56,620);
    group(3,8,810);
    group(4,20,Math.round(780*detail));
    group(6,14,690);
    group(5,1,1);
    if (v.taiji>.5) {
      for (let i=0;i<2;i++) {
        for (let k=0;k<3;k++) eye[k]=m[3+k]*(.5-i);
        project(eye,i*3);
      }
      for(let j=0;j<98;j++) {
        const phase=.224+.682*(j%49)/48;
        const u=Math.PI*(.435+phase+Math.floor(j/49));
        const x=Math.cos(u), y=Math.sin(2*u);
        arm[0]=4.6*x;
        arm[1]=1.95*y;
        arm[2]=1.8*y*x;
        const offset=6+3*j;
        project(arm,offset);
        targets[offset+2]=phase;
      }
    }
  }
  function originalFrame(v,s) {
    const {width:w,height:h} = canvas;
    const stages = [1,9,18,27,36,49,64];
    let high=-1,index=0;
    for (let i=0;i<6;i++) {
      let peak=0;
      for(let j=stages[i];j<stages[i+1];j++) peak=Math.max(peak,s.drive[j*4]);
      original.hot[i]=peak/255;
      if (peak>high) { index=i; high=peak; }
    }
    original.flash=s.energy[3];
    original.scenePass(w,h,{
      style:v.kind, ambient:!v.playing, activeStageIdx:index,
      timeSec:s.classicTime,yaw:v.yaw,pitch:v.pitch,zoom:9.65,
      focal:Math.min(w/10.1,h/5.4)*7.5*v.zoom
    });
    original.passBloom();
    original.composite(false,v.kind);
  }
  return function render(v,s) {
    const {width:w,height:h} = canvas;
    original.resize(w,h);
    if (v.classic) return originalFrame(v,s);
    gl.bindFramebuffer(gl.FRAMEBUFFER,original.scene.fbo);
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.bindVertexArray(view);
    gl.useProgram(p.prog);
    const u=p.uniforms;
    basis(v.yaw,v.pitch,v.roll,matrix);
    lens[0]=v.x*w;
    lens[1]=v.y*h;
    lens[2]=v.scale*(1+.017*s.energy[0]+.012*s.energy[3]);
    // 太极使用平行投影，让阴阳鱼和两翼围绕同一个圆心旋转。
    lens[3]=14/Math.max(.0001,1.-v.taiji);
    common(u,v,s);
    const pair=s.pair;
    gl.uniform4fv(u.gold,pair.gold);
    gl.uniform4fv(u.ice,pair.ice);
    gl.uniform4f(u.orbit,pair.phase,pair.speed,pair.pressure,pair.fraction);
    const linked=v.binary>.001;
    if (linked) {
      gl.uniform3fv(u['wake[0]'],pair.trail);
      gl.uniform2fv(u['packets[0]'],pair.packets);
      gl.uniform2f(u.link,pair.crossing,pair.exchange);
    }
    bind(forces,0,u.spectrum);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,2,gl.RGBA,gl.UNSIGNED_BYTE,s.drive);
    draw(0,9300);
    draw(1,44,(linked || s.fish) && detail===1 ? 5800 : 2900);
    draw(2,48,Math.round(6140*detail));
    draw(3,33,Math.round(1750*detail));
    draw(4,linked ? 57 : 38,217);
    draw(5,linked || s.fish ? 6+pair.packets.length : 6);
    if (linked) {
      draw(6,2);
      draw(7,2,Math.round(15800*detail));
      draw(8,2,Math.round(7300*detail));
      gl.bindVertexArray(motes);
      gl.bindBuffer(gl.ARRAY_BUFFER,stream);
      gl.bufferData(gl.ARRAY_BUFFER,pair.dust,gl.DYNAMIC_DRAW);
      gl.uniform1i(u.layer,9);
      gl.drawArraysInstanced(gl.POINTS,0,10,pair.dust.length/8);
    }
    if (s.fish) drawFish(v,s);
    gl.disable(gl.BLEND);
    original.passBloom();
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.useProgram(f.prog);
    common(f.uniforms,v,s);
    bind(original.scene.tex,0,f.uniforms.sceneTex);
    original.targets.forEach(([target],k)=>bind(target.tex,k+1,f.uniforms[units[k+1]]));
    gl.drawArrays(gl.TRIANGLES,0,3);
    if (v.taiji>.5) return targets;
    if (v.binary>.5) {
      project(pair.gold,0);
      project(pair.ice,3);
      return stars;
    }
  };
}
