import * as T from 'three'
import common from './common.glsl?raw'
import resolve from './resolve.frag?raw'

export function shader(vert,frag,uniforms,extra={}){
  return new T.RawShaderMaterial({
    glslVersion:T.GLSL3, uniforms,
    vertexShader:common+vert,fragmentShader:common+frag,
    transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,...extra
  })
}

export function seeds(n,salt=123){
  const array=new Float32Array(n*4)
  for(let i=0;i<array.length;i++){
    salt=Math.imul(1664525,salt)+1013904223|0
    array[i]=(salt>>>0)/4294967296
  }
  const g=new T.BufferGeometry()
  g.setAttribute('aSeed',new T.BufferAttribute(array,4))
  g.setDrawRange(0,n)
  return g
}

export const quadVertex=`
in vec3 position;
out vec2 uv;
void main(){
  uv=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`

const downsample=`
in vec2 uv;
out vec4 rgba;
uniform sampler2D source;
uniform vec2 stepUV;
void main(){
  vec2 d=stepUV;
  vec3 sum=texture(source,uv).rgb*4.;
  sum+=texture(source,uv+d).rgb+texture(source,uv-d).rgb;
  sum+=texture(source,uv+vec2(d.x,-d.y)).rgb+texture(source,uv+vec2(-d.x,d.y)).rgb;
  sum+=2.*(texture(source,uv+vec2(0,d.y)).rgb+texture(source,uv-vec2(0,d.y)).rgb);
  sum+=2.*(texture(source,uv+vec2(d.x,0)).rgb+texture(source,uv-vec2(d.x,0)).rgb);
  rgba=vec4(sum*.0625,1.);
}`

export function lighting(canvas,U){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false})
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error(gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)+gl.getProgramInfoLog(program))
  }
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const levels=[1,2,4,8,16].map(()=>new T.WebGLRenderTarget(8,8,{
    depthBuffer:true,type:hdr?T.HalfFloatType:T.UnsignedByteType
  }))
  const plane=new T.PlaneGeometry(2,2)
  const passes=levels.slice(1).map((_,i)=>shader(quadVertex,downsample,{
    source:{value:levels[i].texture},stepUV:{value:new T.Vector2()}
  },{transparent:false,blending:T.NoBlending}))
  const still=new T.WebGLRenderTarget(8,8,{depthBuffer:false})
  const dissolve={value:1}, previous={value:null}
  const composite=shader(quadVertex,resolve,{
    ...U,previous,dissolve,
    scene:{value:levels[0].texture},light1:{value:levels[1].texture},
    light2:{value:levels[2].texture},light3:{value:levels[3].texture},light4:{value:levels[4].texture}
  },{transparent:false,blending:T.NoBlending})
  const quad=new T.Mesh(plane,composite)
  quad.frustumCulled=false
  const post=new T.Scene()
  post.add(quad)
  function resize(width,height){
    dissolve.value=1
    renderer.setSize(width,height,false)
    levels.forEach((target,i)=>{
      target.setSize(Math.max(1,width>>i),Math.max(1,height>>i))
      if(i<4)passes[i].uniforms.stepUV.value.set(1.2/target.width,1.2/target.height)
    })
  }
  function snapshot(camera){
    previous.value=null
    dissolve.value=1
    still.setSize(levels[0].width,levels[0].height)
    renderer.setRenderTarget(still)
    quad.material=composite
    renderer.render(post,camera)
    previous.value=still.texture
    dissolve.value=0
  }
  function render(world,camera,dt){
    dissolve.value=Math.min(1,dissolve.value+dt*1.48)
    renderer.setRenderTarget(levels[0])
    renderer.render(world,camera)
    for(let i=0;i<4;i++){
      renderer.setRenderTarget(levels[i+1])
      quad.material=passes[i]
      renderer.render(post,camera)
    }
    renderer.setRenderTarget(null)
    quad.material=composite
    renderer.render(post,camera)
  }
  // 长镜头中的物体会依次入场。趁首帧前的目标只有 8×8，提前编译并提交一次几何数据。
  async function warmup(world,camera){
    renderer.setRenderTarget(levels[0])
    try{
      await renderer.compileAsync(world,camera)
      renderer.render(world,camera)
    }finally{
      renderer.setRenderTarget(null)
    }
  }
  return {render,resize,snapshot,warmup}
}
