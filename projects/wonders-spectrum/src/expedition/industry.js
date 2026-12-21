import {T,v,group,score,uniforms,surface} from './space.js'

// 同类构件一次实例化绘制。三行仿射矩阵让梁、舱段与小灯都能绕父节点旋转。
export const iron=[.087,.133,.208],silver=[.57,.645,.7],copper=[.85,.291,.067],graphite=[.028,.05,.087]
export const lamp=[2.35,.805,.155],blue=[.176,1.225,2.66],white=[1.81,1.95,2.23]
const vert=score+`
  in vec3 position,normal;
  in vec2 uv;
  in vec4 rowX,rowY,rowZ,paint;
  out vec3 albedo,N,V,local;
  out vec2 st;
  out float power;
  void main(){
    mat3 m=transpose(mat3(rowX.xyz,rowY.xyz,rowZ.xyz));
    vec3 p=m*position+vec3(rowX.w,rowY.w,rowZ.w);
    N=normalize(mat3(modelMatrix)*m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    V=cameraPosition-(modelMatrix*vec4(p,1.)).xyz;
    power=level(paint.w);
    local=p;albedo=paint.rgb;st=uv;
    gl_Position=project(p);
  }`
const frag=score+`
  in vec3 albedo,N,V,local;
  in vec2 st;
  in float power;
  uniform float intensity,heat,winter;
  uniform vec3 sunlight;
  out vec4 rgba;
  void main(){
    vec3 n=normalize(N),v=normalize(V);
    vec2 e=min(st,1.-st);
    vec2 edge=1.-smoothstep(vec2(0.),fwidth(st)*.96,e);
    float rim=max(edge.x,edge.y);
    float exposure=sat(dot(n,sunlight));
    float along=abs(dot(v,n));
    float glint=pow(sat(dot(n,normalize(v+sunlight))),38.);
    float crown=pow(1.-along,3.);
    float plates=field(floor(st*vec2(4.,11.))+floor(local.x*2.));
    vec3 c=albedo*(.138+.182*plates+vec3(1.,.865,.672)*exposure*.79)*(.7+.3*along);
    c+=vec3(.45,.619,.86)*(.31*crown+.095*rim+.11*exposure*rim)+ivory*glint;
    c+=ice*heat*(.06+.12*crown);
    if(max(max(albedo.r,albedo.g),albedo.b)>1.){
      c=albedo*(.34+1.35*power+.68*kick+heat*1.21)*intensity;
    }
    if(winter>.5){
      vec2 wall=vec2(local.x+local.z,local.y);
      vec2 grid=wall*vec2(8.3,5.6);
      vec2 pane=abs(fract(grid)-.5);
      float inside=1.-ramp(.21,.39,max(pane.x,pane.y));
      float windowLight=hash2(floor(grid)+15.);
      c*=.72+inside*.41;
      c+=inside*step(.953,windowLight)*vec3(1.,.48,.19)*(.31+power);
      float rime=fb(wall*vec2(3.5,.78));
      float drift=field(wall*vec2(25.,3.5));
      float snow=sat(.28*n.y+.36*rime+.25*drift+.44*rim+.44*ramp(-1.,-3.6,local.y)-.19);
      c=mix(c,vec3(.53,.71,.86)*(.54+drift*.41),snow);
      float mist=ramp(14.,43.,length(V));
      c=mix(c,vec3(.268,.441,.588),.14+.78*mist);
    }
    rgba=vec4(c,1.);
  }`

export function kit(ctx,parent){
  const root=group(parent),boxes=[],pipes=[]
  const u=uniforms({intensity:1,heat:0,winter:0})
  const mat=ctx.material(vert,frag,{...surface,side:T.FrontSide},u)
  const q=new T.Quaternion(),e=new T.Euler(),mat4=new T.Matrix4(),up=v(0,1,0)
  function add(batch,center,size,color,key){
    const m=mat4.compose(center,q,size).elements
    batch.push(m[0],m[4],m[8],m[12],m[1],m[5],m[9],m[13],m[2],m[6],m[10],m[14],...color,key%64)
  }
  function box(x,y,z,w,h,d,color=iron,angle=0,key=0,rx=0,ry=0){
    q.setFromEuler(e.set(rx,ry,angle,'ZXY'))
    add(boxes,v(x,y,z),v(w,h,d),color,key)
  }
  function rod(a,b,r,color=iron,key=0){
    const span=v().subVectors(b,a),length=span.length()
    if(length<1e-5)return
    q.setFromUnitVectors(up,span.normalize())
    add(pipes,v().lerpVectors(a,b,.5),v(r,length,r),color,key)
  }
  function flush(){
    for(const [data,base] of [[boxes,new T.BoxGeometry()],[pipes,new T.CylinderGeometry(1,1,1,12)]]){
      if(!data.length)continue
      const geo=new T.InstancedBufferGeometry()
      geo.index=base.index
      for(const name in base.attributes)geo.setAttribute(name,base.attributes[name])
      const b=new T.InstancedInterleavedBuffer(new Float32Array(data),16)
      for(const [j,name] of ['rowX','rowY','rowZ','paint'].entries()){
        geo.setAttribute(name,new T.InterleavedBufferAttribute(b,4,j*4))
      }
      geo.instanceCount=data.length/16
      ctx.add(geo,mat,root,T.Mesh,1)
      data.length=0
    }
    return root
  }
  return {box,rod,flush,root,u}
}
