import {T,seeds,attributes,random} from './stage.js'

// 点的位置和附加参数分开保存，动画始终沿用每一粒星尘的初始坐标。
export function particles(seed=158){
  const rand=random(seed),p=[],d=[]
  function dot(x,y,z,part,a=0,b=0,c=0,w=rand()){
    p.push(x,y,z,part);d.push(a,b,c,w)
  }
  function emit(ctx,source,options={}){
    const geometry=attributes(new T.BufferGeometry(),{place:[p,4],aSeed:[d,4]})
    geometry.setDrawRange(0,p.length/4)
    return ctx.points(p.length/4,'in vec4 place;\n'+source,{geometry,...options})
  }
  return {rand,dot,emit}
}
export const glow=`
  float spark(float n){return pow(.5+.5*sin(5.1*time+853.2*n),10.);}
  float crest(float t,float length,float rise){return ramp(0.,rise,t)*ramp(length,length-rise,t);}
  void shine(vec3 p,float size,vec3 color){
    gl_Position=project(p);
    float zoom=clamp(15./max(1.,gl_Position.w),.44,3.5);
    gl_PointSize=clamp(size*pixels*zoom,.88,16.);
    tint=color*ramp(.2,1.75,gl_Position.w);
  }
`
export function filaments(ctx,count,code,order=9){
  const g=new T.BufferGeometry()
  g.setDrawRange(0,count*2)
  return ctx.add(g,ctx.material('out vec3 tint;\n'+code,
    'in vec3 tint;out vec4 rgba;void main(){rgba=vec4(tint,1.);}'),ctx.scene,T.LineSegments,order)
}
export function flickers(ctx,color,count=2900,spread=26){
  ctx.points(count,glow+`
    void main(){
      float t=fract(aSeed.y+.024*pathTime*(.41+aSeed.z));
      float x=(aSeed.x-.5)*${spread.toFixed(1)}+1.46*sin(t*5.+aSeed.z*19.);
      float y=(t-.5)*15.;
      float k=spark(aSeed.w);
      vec3 p=vec3(x,y,(aSeed.z-.5)*14.);
      shine(p,1.+k*2.5,(${color})*(.05+.49*k+.11*level(aSeed.z*64.))*sin(t*PI));
    }`,{seed:432,order:18})
}
export function pole(ctx,count,rows,vert,options={}){
  const g=new T.InstancedBufferGeometry().copy(seeds(count,252))
  g.instanceCount=rows
  return ctx.points(count,vert,{geometry:g,...options})
}
