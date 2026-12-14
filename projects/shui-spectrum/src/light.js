import * as T from 'three'
import common from './common.glsl?raw'
import resolve from './resolve.frag?raw'
import surface from './surface.frag?raw'
import panorama from './valley.png'

export function shader(vert,frag,uniforms,extra={}){
  return new T.RawShaderMaterial({
    glslVersion:T.GLSL3, uniforms,
    vertexShader:common+vert,fragmentShader:common+frag,
    transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthTest:true,depthWrite:false,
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

const quadVertex=`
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

export async function lighting(canvas,U){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false})
  renderer.setClearColor(0,0)
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
    throw Error(gl.getShaderInfoLog(vs)+gl.getShaderInfoLog(fs)+gl.getProgramInfoLog(program))
  }
  const loader=new T.TextureLoader()
  const sky=await loader.loadAsync(panorama)
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const levels=[1,2,4,8,16].map((_,i)=>new T.WebGLRenderTarget(8,8,{
    depthBuffer:i===0,type:hdr?T.HalfFloatType:T.UnsignedByteType
  }))
  const plane=new T.PlaneGeometry(2,2)
  const liquid=new T.WebGLRenderTarget(8,8,{depthBuffer:false,type:levels[0].texture.type})
  const lake=new T.WebGLRenderTarget(8,8,{type:levels[0].texture.type})
  const material=shader(quadVertex,surface,{
    ...U,volume:{value:liquid.texture},sky:{value:sky},ratio:{value:sky.image.width/sky.image.height}
  },{transparent:false,blending:T.NoBlending,depthTest:false})
  const passes=levels.slice(1).map((_,i)=>shader(quadVertex,downsample,{
    source:{value:levels[i].texture},stepUV:{value:new T.Vector2()}
  },{transparent:false,blending:T.NoBlending}))
  const composite=shader(quadVertex,resolve,{
    ...U,water:{value:lake.texture},volume:{value:liquid.texture},sky:{value:sky},ratio:{value:sky.image.width/sky.image.height},
    scene:{value:levels[0].texture},light1:{value:levels[1].texture},
    light2:{value:levels[2].texture},light3:{value:levels[3].texture},light4:{value:levels[4].texture}
  },{transparent:false,blending:T.NoBlending})
  const quad=new T.Mesh(plane,composite)
  quad.frustumCulled=false
  const post=new T.Scene()
  post.add(quad)
  function resize(width,height){
    liquid.setSize(width,height)
    lake.setSize(width>>1,height>>1)
    renderer.setSize(width,height,false)
    levels.forEach((target,i)=>{
      target.setSize(Math.max(1,width>>i),Math.max(1,height>>i))
      if(i<4)passes[i].uniforms.stepUV.value.set(1.2/target.width,1.2/target.height)
    })
  }
  function render(world,camera,stage){
    // 倒影沿水面翻转。主画面单独计算水滴厚度，光点在折射之后绘制。
    U.reflection.value=1
    stage.scale.y=-1
    camera.layers.enable(1)
    renderer.setRenderTarget(lake)
    renderer.render(world,camera)
    stage.scale.y=1
    U.reflection.value=0
    camera.layers.set(1)
    renderer.setRenderTarget(liquid)
    renderer.render(world,camera)
    camera.layers.set(0)
    renderer.setRenderTarget(levels[0])
    quad.material=material
    renderer.render(post,camera)
    renderer.autoClear=false
    renderer.render(world,camera)
    renderer.autoClear=true
    for(let i=0;i<4;i++){
      renderer.setRenderTarget(levels[i+1])
      quad.material=passes[i]
      renderer.render(post,camera)
    }
    renderer.setRenderTarget(null)
    quad.material=composite
    renderer.render(post,camera)
  }
  return {render,resize}
}
