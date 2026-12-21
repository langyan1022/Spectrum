import {T,group,score,point,uniforms,attributes,seeds,random} from './space.js'
import data from './drawings.txt?raw'

// 分件图只解包一次。每个运动单元合并绘制，线和流光共享同一对端点。
let plans
export function unpack(data){
  const [header,raw]=data.trim().split('\n')
  const {index,jets}=JSON.parse(header)
  const binary=atob(raw),bytes=new Uint8Array(binary.length)
  for(let j=0;j<bytes.length;j++)bytes[j]=binary.charCodeAt(j)
  const library={jets}
  let off=0
  function take(Type,n){const a=new Type(bytes.buffer,off,n);off+=2*n;return a}
  for(const [study,name,v,e,f] of index){
    const model=library[study]??={}
    model[name]={p:Float32Array.from(take(Int16Array,v),x=>x/512),e:take(Uint16Array,e),f:take(Uint16Array,f)}
  }
  return library
}

// 将线段扩成屏幕上的窄带，边缘做半像素抗锯齿。宽度不受显卡的 1px 线宽限制。
const signals=score+`
  uniform float lightness,detail;
  uniform vec3 origin;
  uniform vec4 axis;
  vec3 connect(vec3 p,vec3 info,out float flow,out float band){
    vec3 q=p-origin;
    float phi=mix(atan(q.z,q.x+.00001),atan(q.z,q.y+.00001),axis.x);
    float h=dot(q,axis.xyz)*axis.w;
    float section=fract(.5+phi/TAU+.19*h);
    band=level(64.*section);
    float trace=fract(h-travel*.41+section*.21);
    float arc=fract(section-.21*travel);
    flow=bell((trace-.48)*28.)*(.46+.81*kick)+bell((arc-.5)*21.)*(.32+.76*band);
    vec3 alloy=mix(vec3(.046,.35,.76),vec3(.74,.933,1.),sat(1.+info.x));
    vec3 heat=mix(vec3(1.36,.234,.022),vec3(1.38,.91,.37),sat(info.x));
    vec3 col=info.x>0.?heat:alloy;
    col=mix(col,vec3(.71,1.,1.21),flow*.25);
    return col*lightness*(.55+.74*pow(info.z,2.))*(.54+.48*band+.15*rise+.29*burst+flow);
  }
  float locality(float w){
    return min(1.,length(modelViewMatrix[0].xyz)*detail/max(.1,w));
  }
`

const wireVertex=signals+`
  in vec3 start,end,ink;
  in vec2 position;
  out vec3 color;
  out float dist,thickness;
  void main(){
    vec4 a=project(hinge(start)),b=project(hinge(end));
    if(min(a.w,b.w)<.12){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec2 len=(b.xy/b.w-a.xy/a.w)*viewport*.5;
    vec2 side=vec2(-len.y,len.x)/max(.001,length(len));
    float t=position.x,flow,band;
    vec4 pos=mix(a,b,t);
    vec3 col=connect(mix(start,end,t),ink,flow,band);
    float lit=locality(pos.w);
    float radius=ink.y*(.42+.09*band+.15*flow+.08*attack)*(.32+.68*pixels);
    thickness=max(.28,min(2.35,radius))*mix(.52,1.,lit)+.155*portrait;
    float pad=thickness+.72;
    dist=position.y*pad;
    pos.xy+=side*dist*2.*pos.w/viewport;
    pos.z-=.00018;
    gl_Position=pos;
    color=col*min(1.,length(len)*1.02)*(.25+.75*lit)*(.72+.28*lit)*(1.+.79*portrait);
  }`
const wireFragment=`
  in vec3 color;
  in float dist,thickness;
  uniform float exposure;
  out vec4 rgba;
  void main(){
    float alpha=clamp(thickness+.5-abs(dist),0.,1.);
    rgba=vec4(color*alpha*exposure,1.);
  }`

// 让光点沿每一根真实的棱线走，少量电离微粒会被强拍从结构上剥离。
const grains=point+signals.slice(score.length)+`
  in vec3 start,end,ink;
  void main(){
    float phase=fract(aSeed.x+travel*(.23+.61*aSeed.y));
    vec3 p=mix(hinge(start),hinge(end),phase);
    float flow,band;
    vec3 col=connect(p,ink,flow,band);
    float spark=pow(aSeed.w,6.);
    float strength=rise*.35+burst+attack*.26;
    float t=fract(aSeed.y+travel*.37);
    vec3 offset=normalize(vec3(cos(64.*aSeed.z),aSeed.x*1.36-.45,sin(64.*aSeed.z)));
    p+=offset*(.006+.069*sq(aSeed.w)+.74*t*t*strength*spark)*(28./detail);
    float s=locality(project(p).w);
    float amp=(.11+.23*band+.48*flow+1.78*spark)*s;
    emit(p,col*amp*(.59+.78*sin(PI*phase)),(.89+1.81*spark+.73*flow+.84*kick*spark)*(.36+.69*s));
    gl_Position.z-=.00029;
  }`

// [色调, 线宽]。负数从钴蓝到银白，正数从赤铜到金色。
export function draft(ctx,parent,study,parts,{detail=42,axis=[0,1,0,.113],origin=[0,0,0],
  gain=.76,ghost=.06,dust=2,extra=[],panels=[],shade=.46,move='vec3 hinge(vec3 p){return p;}'}={}){
  const root=group(parent)
  const model=typeof study==='string'?(plans??=unpack(data))[study]:study
  const u=uniforms({lightness:gain,detail,origin:new T.Vector3(...origin),axis:new T.Vector4(...axis)})
  const rand=random(1419),starts=[],ends=[],tones=[],verts=[],faces=[]
  const line=(a,b,c=-.45,w=1)=>{
    starts.push(...a);ends.push(...b);tones.push(c,w,rand())
  }
  for(const [id,[tone,width]] of Object.entries(parts)){
    const {p,e,f}=model[id]
    const base=verts.length/3
    if(f.length){
      verts.push(...p)
      for(const x of f)faces.push(x+base)
    }
    for(let j=0;j<e.length;j+=2){
      const a=e[j]*3,b=e[j+1]*3
      line(p.subarray(a,a+3),p.subarray(b,b+3),tone,width)
    }
  }
  for(const edge of extra)line(...edge)
  for(const panel of panels){
    const base=verts.length/3
    for(const p of panel)verts.push(...p)
    for(let i=2;i<panel.length;i++)faces.push(base,base+i-1,base+i)
  }
  if(faces.length){
    const mesh=attributes(new T.BufferGeometry(),{position:[verts,3]})
    mesh.setIndex(faces)
    // 遮挡面只压低透过来的环境亮度，保留天体和背面次线。
    ctx.add(mesh,ctx.material(move+`
      in vec3 position;
      void main(){gl_Position=project(hinge(position));gl_Position.z+=.00015;}`,`
      uniform float shade;out vec4 rgba;
      void main(){rgba=vec4(.002,.008,.018,shade);}`,
      {depthWrite:true,depthTest:true,blending:T.NormalBlending},uniforms({shade})),root,T.Mesh,1)
  }
  const edges=starts.length/3
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array([0,-1,0,1,-1,0,1,1,0,0,1,0]),3))
  g.setIndex([0,1,2,0,2,3])
  g.instanceCount=edges
  const arrays={start:starts,end:ends,ink:tones}
  for(const [name,a] of Object.entries(arrays))g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(a),3))
  const stroke=(amount,depthFunc,order)=>ctx.add(g,ctx.material(move+wireVertex,wireFragment,
    {depthTest:true,depthFunc},{...u,...uniforms({exposure:amount})}),root,T.Mesh,order)
  if(ghost)stroke(ghost,T.GreaterDepth,3)
  stroke(1,T.LessEqualDepth,4)
  if(dust){
    const count=Math.round(edges*dust),dots=seeds(count,731)
    for(const [name,a] of Object.entries(arrays)){
      const pos=new Float32Array(3*count)
      for(let i=0;i<pos.length;i++)pos[i]=a[i%a.length]
      attributes(dots,{[name]:[pos,3]})
    }
    ctx.points(count,move+grains,{geometry:dots,parent:root,extra:u,order:6})
  }
  return {root,gain:u.lightness}
}

export function outlets(){
  plans??=unpack(data)
  return plans.jets
}
