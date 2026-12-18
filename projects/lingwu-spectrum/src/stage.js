import prelude from './shared.glsl?raw'
import body from './figure.frag?raw'
import points from './stardust.vert?raw'
import sparks from './stardust.frag?raw'
import finish from './lake.frag?raw'
import crossing from './crossing.glsl?raw'
import {weather} from './weather.js'
import {createPassage} from './passage.js'
import contacts from '../media/contacts.json'
import outline from '../media/outline.json'
import fox from '../media/fox-center.json'
import trio from '../media/trio-center.json'
import fan from '../media/fan-center.json'
import feet from '../media/trio-feet.json'

const plane='out vec2 tex;void main(){tex=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(tex*2.-1.,0.,1.);}'
const start='#version 300 es\nprecision highp float;\nprecision highp int;\n'
function program(gl,vert,frag){
  const p=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,start+prelude+'\n'+code)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p,s)
    gl.deleteShader(s)
  }
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const ids={}
  gl.useProgram(p)
  for(let n=0;n<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);n++){
    const name=gl.getActiveUniform(p,n).name
    ids[name.split('[')[0]]=gl.getUniformLocation(p,name)
  }
  for(const [i,key] of ['dance','sky','grain','light'].entries())if(ids[key])gl.uniform1i(ids[key],i)
  return {p,ids}
}

export function createStage(canvas,image){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'})
  if(!gl)throw Error('请在 Chrome 或 Edge 中开启图形加速并重新打开页面。')
  const cloth=program(gl,plane,body),field=program(gl,crossing+'\n'+points,sparks),lake=program(gl,plane,finish)
  function texture(i,wrap=gl.CLAMP_TO_EDGE){
    const tex=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,tex)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    return tex
  }
  let videoTexture=texture(0),heldTexture=texture(0)
  const passage=createPassage()
  let held,lastPose,previousFlight=0
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  texture(1)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  texture(2,gl.REPEAT)
  const random=Uint8Array.from({length:256*256*4},()=>Math.floor(Math.random()*256))
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,random)
  const screen=texture(3)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const fbo=gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,screen,0)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  gl.blendFunc(gl.ONE,gl.ONE)
  const trace=new Float32Array(28*4),env=weather(),levels=new Float32Array(64)
  const palette=new Float32Array(3)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed=0,phase=0,aspect=1,scale=1,foot=.18,w=0,h=0,quality=1,frames=0,slow=0,now,previousFrame=-1
  let x=0,y=0,aimX=0,aimY=0,zoom=1,currentZoom=1,accumulated=0
  canvas.addEventListener('pointermove',e=>{
    aimX=e.clientX/innerWidth-.5;aimY=e.clientY/innerHeight-.5
  })
  canvas.addEventListener('pointerleave',()=>{aimX=aimY=0})
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom=Math.max(.76,Math.min(1.33,zoom*Math.exp(-e.deltaY*.0009)))
  },{passive:false})
  function restoreView(){
    zoom=1
    aimX=aimY=0
    env.clear()
  }
  canvas.addEventListener('dblclick',restoreView)
  function draw(item,mode,audio,dt,transition=0){
    accumulated+=dt
    if(accumulated<1/85&&now===item&&!item.dirty)return
    dt=accumulated
    accumulated=0
    // 新舞步尚未解码时，上一帧的纹理仍然有效，舞台照常绘制。
    if(now&&now!==item&&(item.video.readyState<2||item.video.seeking)){
      item=now
      mode=now.mode
      transition=null
    }
    const {video}=item
    const motion=reduce.matches ? .22 : 1
    if(!now&&(video.readyState<2||video.seeking))return
    const initial=!now,changed=!initial&&now!==item
    if(changed&&!passage.leaving){
      // 换用另一张纹理上传新舞步，上一帧留在 GPU 上，快速连续切换时仍从原姿态出发。
      const old=videoTexture
      videoTexture=heldTexture
      heldTexture=old
      held=lastPose
    }
    const flight=passage.step(changed,transition,audio,dt)
    gl.activeTexture(gl.TEXTURE0)
    if((now!==item||item.dirty)&&video.readyState>=2&&!video.seeking){
      gl.bindTexture(gl.TEXTURE_2D,videoTexture)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
      item.dirty=false
      item.mode=mode
      if(now!==item)previousFrame=-1
      now=item
      lastPose={item,mode,n:Math.min(item.clip.count-1,Math.max(0,Math.floor(item.frame)))}
    }
    const pose=passage.leaving?held:lastPose
    gl.bindTexture(gl.TEXTURE_2D,passage.leaving?heldTexture:videoTexture)
    item=pose.item
    mode=pose.mode
    const {clip}=item,n=pose.n
    const fade=initial?1:1-Math.exp(-dt*5.1)
    for(let i=0;i<3;i++)palette[i]+=((mode===i?1:0)-palette[i])*fade
    elapsed+=dt*motion
    phase+=dt*(.72+audio.mid*.5+audio.bass*.65+audio.kick*.45)*motion
    const dpr=Math.min(2,devicePixelRatio,Math.sqrt(2260000/(innerWidth*innerHeight)))*quality
    const width=Math.max(2,Math.round(innerWidth*dpr)),height=Math.max(2,Math.round(innerHeight*dpr))
    if(w!==width||h!==height){
      canvas.width=w=width;canvas.height=h=height;aspect=w/h
      gl.viewport(0,0,w,h)
      gl.activeTexture(gl.TEXTURE3)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    }
    const cue=clip.cues[n]
    const speed=1-Math.exp(-dt*4.6)
    x+=(aimX*motion-x)*speed
    y+=(aimY*motion-y)*speed
    currentZoom+=(zoom-currentZoom)*speed
    const fit=Math.min(1,aspect/(.753+.242*palette[1]))
    const vertical=innerHeight<525 ? .914 : 1
    scale=currentZoom*fit*vertical
    foot=.188+.286*(1-fit)+.04*(1-vertical)+.018*Math.min(0,currentZoom-1)
    const centers=[fox,trio,fan][mode][n]
    for(let i=0;i<28;i++){
      const c=clip.cues[Math.max(0,n-Math.round(i*clip.fps/38))]
      for(let k=0;k<4;k+=2){
        trace[i*4+k]=(c[3+k]-c[0])*clip.aspect*c[2]*scale
        trace[i*4+k+1]=(c[1]-c[4+k])*c[2]*scale+foot
      }
    }
    for(let i=0;i<64;i++)levels[i]=Math.min(1,audio.levels[i]*.54+audio.bands[i]*1.2)
    if(previousFlight>.32&&flight<=.32&&flight>=0&&!reduce.matches){
      // 光点返回各个脚下时，水面从相同的位置泛开。
      for(const [cx,cy] of mode===1?[0,2,4].map(i=>feet[n].slice(i,i+2)):[[cue[0],cue[1]]]){
        env.ripple((cx-cue[0])*clip.aspect*cue[2]*scale,foot+(cue[1]-cy)*cue[2]*scale,.62+.42*audio.bass)
      }
    }
    previousFlight=flight
    if(n>previousFrame&&n-previousFrame<clip.fps*.35&&audio.playing&&Math.abs(flight)<.32){
      for(const [when,cx,cy,amount] of contacts[item.id]){
        if(when<=previousFrame)continue
        if(when>n)break
        const point=clip.cues[when]
        env.ripple((cx-point[0])*clip.aspect*point[2]*scale,foot+(point[1]-cy)*point[2]*scale,.29+.68*amount+.17*audio.bass)
      }
    }
    previousFrame=n
    env.step(dt*motion,elapsed,aspect,foot,audio,palette[1])
    function use(program){
      gl.useProgram(program.p)
      const u=program.ids
      gl.uniform2f(u.res,w,h)
      gl.uniform3fv(u.paletteWeights,palette)
      gl.uniform2f(u.look,x,y)
      gl.uniform4f(u.tune,audio.bass,audio.mid,audio.air,audio.kick)
      gl.uniform4f(u.stage,elapsed,phase,aspect,foot)
      gl.uniform4f(u.crop,cue[0],cue[1],cue[2]*scale,clip.aspect)
      gl.uniform2f(u.dims,clip.width,clip.height)
      gl.uniform3fv(u.neck,outline[item.id][n])
      if(u.centers)gl.uniform2fv(u.centers,centers)
      gl.uniform1i(u.mode,mode)
      gl.uniform1f(u.surge,env.surge)
      gl.uniform1f(u.flight,flight)
      gl.uniform1f(u.motion,motion)
      if(u.bins)gl.uniform1fv(u.bins,levels)
      return u
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.clearColor(0,0,0,1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    use(cloth)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.enable(gl.BLEND)
    const u=use(field)
    gl.uniform4fv(u.trail,trace)
    gl.uniform4fv(u.falling,env.falling)
    const count=mode===1?202000:162000
    const density=Math.min(1,.94*scale*scale+.06)
    const stars=Math.round(56200*quality*Math.min(1,.24+aspect*.59))
    const people=Math.round(count*quality*density)
    gl.uniform1i(u.stars,stars)
    gl.uniform1i(u.people,people)
    const total=Math.abs(flight)>.92?stars:Math.max(people,flight?stars:0)
    const calls=[total,Math.round(51400*quality*Math.min(1,aspect*.87+.18)),8700,362,env.falling.length/4,1850]
    for(let layer=0;layer<calls.length;layer++){
      gl.uniform1i(u.layer,layer)
      gl.drawArrays(gl.POINTS,0,calls[layer])
    }
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.activeTexture(gl.TEXTURE3)
    gl.generateMipmap(gl.TEXTURE_2D)
    const f=use(lake)
    if(mode===1)gl.uniform2fv(f.feet,feet[n])
    gl.uniform4fv(f.rings,env.rings)
    gl.uniform4fv(f.streak,env.streak)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(!document.hidden&&audio.playing){
      frames++
      if(dt>.041)slow++
      if(frames>=36){
        if(slow>19&&quality>.66)quality*=.84
        frames=slow=0
      }
    }
  }
  return {draw,burst:(a,b)=>env.burst((a-.5)*aspect,1-b),reset:env.clear,restoreView}
}
