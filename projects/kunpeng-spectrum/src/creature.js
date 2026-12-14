import * as T from 'three'
import {shader,seeds} from './light.js'
import {plumage} from './motion.js'
import shape from './shape.glsl?raw'
import skin from './skin.frag?raw'
import fleck from './fleck.frag?raw'
import stars from './stars.vert?raw'
import wake from './wake.vert?raw'

const vertex=shape+`
in vec4 part;
in vec2 uv;
out vec2 st;
out vec3 eyeSpace;
flat out vec4 key;
flat out float intensity;
void main(){
  key=part;
  st=uv;
  intensity=levels[int(part.w)];
  vec3 p=location3D(uv,part,intensity);
  vec4 eyePoint=modelViewMatrix*vec4(p,1.);
  eyeSpace=eyePoint.xyz;
  gl_Position=projectionMatrix*eyePoint;
}`

// 轮廓曲线控制头部、颈部、胸腹及尾柄，单位沿脊线归一化。
function profile(){
  const knots=[
    [0,0,0,0,0],[.009,.138,.083,.054,.048],[.023,.206,.14,.088,.087],
    [.049,.276,.19,.124,.128],[.081,.327,.243,.143,.147],
    [.13,.365,.287,.148,.152],[.194,.393,.33,.143,.151],
    [.253,.411,.371,.177,.193],[.332,.398,.386,.238,.242],
    [.43,.35,.354,.233,.216],[.56,.271,.272,.21,.188],
    [.65,.196,.211,.174,.168],[.77,.121,.141,.128,.108],
    [.86,.078,.108,.099,.084],[.945,.066,.072,.089,.062],[1,.048,.042,.001,.001]
  ]
  const data=new Float32Array(1024*4)
  const fit=new T.CubicInterpolant(knots.map(x=>x[0]),new Float32Array(knots.flatMap(x=>x.slice(1))),4)
  for(let i=0;i<1024;i++)data.set(fit.evaluate(i/1023),4*i)
  const tex=new T.DataTexture(data,1024,1,T.RGBAFormat,T.HalfFloatType)
  tex.image.data=Uint16Array.from(data,x=>T.DataUtils.toHalfFloat(x))
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
export function creature(root,U,lite){
  U.outline={value:profile()}
  const surfaces=[[],[]]
  function patch(kind,slices,rows,side=1,id=0,band=id){
    surfaces[kind===3||kind===9?1:0].push({slices,rows,part:[kind,side,id,band]})
  }
  patch(0,222,128)
  patch(5,42,18)
  patch(7,29,21)
  for(const side of [-1,1]){
    patch(1,88,38,side)
    patch(2,84,30,side)
    patch(6,20,20,side)
    for(let i=0;i<11;i++)patch(4,26,7,side,i,2*i+21)
    for(let i=0;i<8;i++)patch(8,29,5,side,i,2*i+20)
    for(let i=0;i<5;i++)patch(9,106,4,side,i,3*i+17)
    for(let i=0;i<20;i++)patch(12,19,6,side,i,2*i+16)
    for(let i=0;i<25;i++){
      patch(10,24,8,side,i,i*2+1)
      patch(11,23,8,side,i,i*2)
    }
  }
  for(const f of plumage)patch(3,32,8,f.side,f.index,f.band)
  for(const [pass,patches] of surfaces.entries()){
    const geo=new T.BufferGeometry(),uv=[],ids=[],tri=[]
    for(const {slices,rows,part} of patches){
      for(let i=0;i<=slices;i++)for(let j=0;j<=rows;j++){
        const a=uv.length/2,b=a+rows+1
        if(i<slices&&j<rows)tri.push(a,a+1,b,b,a+1,b+1)
        uv.push(i/slices,j/rows)
        ids.push(...part)
      }
    }
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('part',new T.Float32BufferAttribute(ids,4))
    geo.setIndex(tri)
    const extra=pass===0?{depthWrite:true,transparent:false,blending:T.NoBlending}:
      {depthWrite:true,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}
    const mesh=new T.Mesh(geo,shader(vertex,skin,U,extra))
    mesh.frustumCulled=false
    mesh.renderOrder=pass
    root.add(mesh)
  }
  const motes=new T.Points(seeds(lite?71200:152000,55),shader(shape+stars,fleck,U))
  motes.frustumCulled=false
  motes.renderOrder=3
  root.add(motes)
  const mist=new T.Points(seeds(lite?28600:63900,441),shader(shape+wake,fleck,U))
  mist.frustumCulled=false
  mist.renderOrder=4
  root.add(mist)
}
