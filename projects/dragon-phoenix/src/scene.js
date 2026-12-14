import {createFlight,focal} from './flight.js';
import {createSerpent} from './serpent.js';
import {createPhoenix} from './phoenix.js';
import {createSculptRenderer,vector as V,mix,smooth} from './sculpt.js';
import {createWake} from './wake.js';
import wakeVertex from './wake.vert?raw';
import depthFragment from './depth.frag?raw';
import nightURL from './art/cloudsea.png';
import windVertex from './wind.vert?raw';
import starFragment from './star.frag?raw';
import fullscreenVertex from './quad.vert?raw';
import softFragment from './soft.frag?raw';
import nightFragment from './night.frag?raw';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const {min,sin,exp}=Math;
function program(gl,vs,fs){
  const id=gl.createProgram();
  for(const [source,type] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(id,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(id);
  if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
    throw new Error(gl.getAttachedShaders(id).map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(id));
  }
  const uniforms={};
  for(let i=0;i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);i++){
    const key=gl.getActiveUniform(id,i).name.split('[')[0];
    uniforms[key]=gl.getUniformLocation(id,key);
  }
  return function use(){
    gl.useProgram(id);
    return uniforms;
  };
}
function texture(gl){
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  for(const type of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,type,gl.LINEAR);
  return tex;
}
function target(gl,width,height,hdr,zbuffer){
  const tex=texture(gl);
  const fb=gl.createFramebuffer();
  gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,width,height);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(zbuffer)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,zbuffer,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('帧缓冲区创建失败');
  return {fb,width,height,tex};
}

export async function createScene(canvas,mode,updateCalls){
  const gl=canvas.getContext('webgl2',{antialias:false,depth:false,alpha:false,powerPreference:'high-performance'});
  if(!gl)throw new Error('本页面需要 WebGL 2，请在浏览器中开启图形加速。');
  const hdr=!!gl.getExtension('EXT_color_buffer_float');
  const useWake=program(gl,wakeVertex,depthFragment);
  const flight=createFlight();
  const useWind=program(gl,windVertex,starFragment);
  const useSoft=program(gl,fullscreenVertex,softFragment);
  const useNight=program(gl,fullscreenVertex,nightFragment);
  const mountains=new Image();
  mountains.src=nightURL;
  const renderer=createSculptRenderer(gl,program);
  const actors=[0,1].map(bird=>({bird,wake:createWake(),tip:V(),mouth:V(),eye:V()}));
  actors[0].model=createSerpent(gl,program,renderer,actors[0]);
  actors[1].model=createPhoenix(renderer,actors[1]);
  await mountains.decode();
  const sky=texture(gl);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mountains);
  const compact=matchMedia('(max-width:650px) and (pointer:coarse)').matches;
  const glow=gl.createFramebuffer();
  let w=0,h=0,dpi=1,targets=[],zbuffer;
  function resize(){
    dpi=min(compact?1.7:2,Math.max(1,devicePixelRatio),Math.sqrt(3650000/(innerWidth*innerHeight)));
    canvas.width=w=Math.max(1,Math.round(innerWidth*dpi));
    canvas.height=h=Math.max(1,Math.round(innerHeight*dpi));
    for(const {tex,fb} of targets){
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
    }
    if(zbuffer)gl.deleteTexture(zbuffer);
    zbuffer=texture(gl);
    for(const type of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,type,gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,w,h);
    targets=[0,1,2,3,4,5].map(i=>target(gl,Math.max(1,w>>i),Math.max(1,h>>i),hdr,i===0?zbuffer:null));
    gl.bindFramebuffer(gl.FRAMEBUFFER,glow);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,targets[0].tex,0);
  }
  resize();
  window.addEventListener('resize',resize);
  const aim=[0,0],mouse=[0,0],spin=[0,0],turn=[0,0];
  let held=null,zoom=1,toZoom=1,impulse=10;
  function summon(){impulse=0}
  function reset(){toZoom=1;aim.fill(0);turn.fill(0)}
  function updateMouse(e){
    aim[0]=clamp(e.clientX/innerWidth*2-1,-1,1);
    aim[1]=clamp(e.clientY/innerHeight*2-1,-1,1);
    if(held&&mode!==1){
      turn[0]=held[2]+6.28*(e.clientX-held[0])/innerWidth;
      turn[1]=clamp(held[3]-3.21*(e.clientY-held[1])/innerHeight,-1.46,1.46);
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    held=[e.clientX,e.clientY,...turn];
    canvas.setPointerCapture(e.pointerId);
    updateMouse(e);
  });
  canvas.addEventListener('pointermove',updateMouse);
  canvas.addEventListener('pointerleave',()=>aim.fill(0));
  canvas.addEventListener('pointercancel',()=>{held=null;aim.fill(0)});
  canvas.addEventListener('pointerup',e=>{
    if(held&&Math.hypot(held[0]-e.clientX,held[1]-e.clientY)<8)summon();
    if(e.pointerType==='touch')aim.fill(0);
    held=null;
  });
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    toZoom=clamp(toZoom*exp(-e.deltaY*.00075),.72,1.7);
  },{passive:false});
  canvas.addEventListener('dblclick',reset);
  const weights=[0,1,2].map(i=>Number(i===mode));
  const seconds={flight:0,time:0};
  function common(u){
    gl.uniform2f(u.screen,w,h);
    gl.uniform1f(u.time,seconds.time);
    gl.uniform1f(u.flight,seconds.flight);
    gl.uniform2fv(u.mouse,mouse);
  }
  function sample(u,unit,tex){
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.uniform1i(u,unit);
  }
  function render(dt,s){
    const k=1-exp(-dt*6.3);
    for(let i=0;i<3;i++)weights[i]=mix(weights[i],+(mode===i),k);
    zoom=mix(zoom,toZoom,k);
    for(let i=0;i<2;i++){
      mouse[i]=mix(mouse[i],aim[i],k);
      spin[i]=mix(spin[i],turn[i],1-exp(-dt*12));
    }
    impulse+=dt;
    s.burst=(1-exp(-impulse*12))*exp(-impulse*1.65)*1.54;
    seconds.time+=dt*(.84+.49*s.bass+.58*s.kick+.73*s.burst);
    seconds.flight+=dt*(.61+s.bass*.64+.79*s.mid+.81*s.burst);
    const t=seconds.time;
    flight.advance(dt,s);
    const view=flight.frame(w,h,s,t,zoom,weights,mouse,spin);
    updateCalls(view);
    const {pos,pearl,scale,unit,orbit}=view;
    const radius=scale*(.028+.002*sin(t*2.)+.009*s.mid+.006*s.kick+.017*s.burst+.009*view.answer);
    function project(q){
      const mag=unit*focal/Math.max(.04,focal-q.z);
      return [w*.5+q.x*mag,h*.5+q.y*mag];
    }
    gl.viewport(0,0,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,targets[0].fb);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    // 三维网格仅写入深度。所有可见形体由体积粒子和流动的丝线绘制。
    gl.colorMask(false,false,false,false);
    for(const actor of actors){
      const state=pos[actor.bird];
      actor.configure=u=>{
        gl.uniform2f(u.screen,w,h);
        gl.uniform2f(u.camera,unit,focal);
        gl.uniform1f(u.time,t);
        gl.uniform1f(u.fade,state.fade);
        gl.uniform1f(u.burst,s.burst);
        gl.uniform1f(u.cry,state.cry||0);
        gl.uniform1f(u.orbit,orbit);
        gl.uniform4f(u.signal,s.bass,s.mid,s.air,s.kick);
        gl.uniform4fv(u.beats,s.beats);
        gl.uniform4fv(u.bands,s.bands);
        if(u.distanceMap)gl.uniform1i(u.distanceMap,5);
        return u;
      };
      actor.model.draw(view,s,dt,t,actor.configure);
      actor.origin=project(actor.mouth);
      actor.glint=project(actor.eye);
      actor.link=state.fade*(1-smooth((actor.mouth.z-.29)/.64)*orbit);
    }
    gl.colorMask(true,true,true,true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,glow);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D,zbuffer);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.depthMask(false);
    for(const actor of actors){
      const show=pos[actor.bird].fade;
      if(show>.002)actor.model.sparks(actor.configure,dpi);
      const fade=show*orbit;
      actor.wake.record(actor.tip,dt,fade);
      if(fade<.001)continue;
      gl.bindVertexArray(null);
      const u=useWake();
      common(u);
      gl.uniform1i(u.distanceMap,5);
      gl.uniform2f(u.camera,unit,focal);
      gl.uniform4fv(u.track,actor.wake.history);
      gl.uniform1f(u.bird,actor.bird);
      gl.uniform1f(u.dpi,dpi);
      gl.uniform1f(u.intensity,fade*(.62+s.mid*.88+s.kick*.52));
      gl.drawArrays(gl.POINTS,0,27100);
    }
    gl.bindVertexArray(null);
    const link=p=>{
      common(p);
      gl.uniform2fv(p.pearl,pearl);
      gl.uniform1f(p.radius,radius);
      gl.uniform2fv(p.eyeD,actors[0].glint);
      gl.uniform2fv(p.eyeP,actors[1].glint);
      gl.uniform2f(p.visibility,actors[0].link,actors[1].link);
      gl.uniform1f(p.orbit,orbit);
      gl.uniform4f(p.signal,s.bass,s.mid,s.air,s.kick);
      gl.uniform1f(p.burst,s.burst);
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER,targets[0].fb);
    gl.enable(gl.DEPTH_TEST);
    const v=useWind();
    link(v);
    gl.uniform2fv(v.mouthD,actors[0].origin);
    gl.uniform2fv(v.mouthP,actors[1].origin);
    gl.uniform2f(v.mouthZ,actors[0].mouth.z,actors[1].mouth.z);
    gl.uniform1f(v.answer,view.answer);
    gl.uniform2f(v.voices,pos[0].cry,pos[1].cry);
    gl.uniform1f(v.size,scale);
    gl.uniform1f(v.dpi,dpi);
    gl.drawArrays(gl.POINTS,0,20680);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const down=useSoft();
    for(let i=1;i<targets.length;i++){
      const dst=targets[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER,dst.fb);
      gl.viewport(0,0,dst.width,dst.height);
      sample(down.layer,0,targets[i-1].tex);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    const skyView=useNight();
    link(skyView);
    sample(skyView.layer,0,targets[0].tex);
    sample(skyView.sky,1,sky);
    sample(skyView.haloA,2,targets[1].tex);
    sample(skyView.haloB,3,targets[3].tex);
    sample(skyView.haloC,4,targets[5].tex);
    sample(skyView.distanceMap,5,zbuffer);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {render,reset,summon,select(index){mode=index;reset()}};
}
