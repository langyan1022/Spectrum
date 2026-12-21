import {T,random,attributes} from '../stage.js'
import {ribbons} from './ribbons.js'

export const skyLight=`
  uniform vec4 voices;
  uniform float pull,release,flash,sincePeak,tall;
  uniform float birth,skyHeight;
  uniform vec3 moonPos;
  float mist(vec3 p){
    return (.53+.47*ramp(-13.,1.,p.z))*ramp(-5.65-.74*tall,-5.24-.74*tall,p.y);
  }
  float shine(float seed){
    return pow(.5+.5*cos(seed*412.8+time*(2.+3.*seed)),9.);
  }
`

// 在三角形面积上均匀取样，每颗光点始终绑定同一片皮肤。
export function surfaceSamples(indices,vertices,stride,count,seed){
  const areas=new Float32Array(indices.length/3)
  let sum=0
  const a=new T.Vector3(),b=a.clone(),c=a.clone()
  for(let k=0;k<indices.length;k+=3){
    a.fromArray(vertices,stride*indices[k])
    b.fromArray(vertices,stride*indices[k+1])
    c.fromArray(vertices,stride*indices[k+2])
    sum+=b.sub(a).cross(c.sub(a)).length()
    areas[k/3]=sum
  }
  const rand=random(seed),tris=new Float32Array(count*3),sample=new Float32Array(count*4)
  let idx=0
  for(let i=0;i<count;i++){
    const area=(i+rand())*sum/count
    while(idx<areas.length-1&&areas[idx]<area)idx++
    const u=Math.sqrt(rand()),v=rand()
    for(let j=0;j<3;j++)tris[i*3+j]=indices[idx*3+j]
    sample[4*i]=1-u;sample[4*i+1]=u*v;sample[4*i+2]=rand();sample[4*i+3]=rand()
  }
  return {tris,sample}
}

export const mote=`
  void lightPoint(vec3 p,vec3 color,float size){
    float fade=mist(p);
    #ifdef REFLECTION
      float height=max(0.,p.y+5.42+.74*tall);
      float wave=sin(height*34.+p.x*.29-time*2.64);
      p.y-=height*2.+.1;
      p.x+=(aSeed.w-.5)*.49+(.08+.29*aSeed.z)*wave+.21*sin(81.*height+pathTime*3.);
      fade*=.16*ramp(7.5,.1,height)*(.59+.49*wave);
      size*=1.91;
    #endif
    gl_Position=project(p);
    float d=max(1.,gl_Position.w);
    gl_Position.z-=.004/d;
    float radius=size*viewport.y*projectionMatrix[1][1]/(d*68.);
    gl_PointSize=clamp(radius,1.05,8.);
    tint=color*min(1.,sq(radius/gl_PointSize))*fade*ramp(.6,3.,d);
    #ifdef FAMILY
      if(birth<5.5){
        // 与星图共用投影，粒子从本象七宿出发，沿弯曲的光路直接落到当前关节。
        float zone=float(FAMILY);
        float index=floor(aSeed.x*6.999);
        float a=(zone*7.+index-3.)*TAU/28.;
        vec2 dir=vec2(sin(a),cos(a));
        vec2 origin=dir*vec2(.845,.792*skyHeight);
        origin.y-=projectionMatrix[2][1];
        origin+=.007*vec2(sin(.21*pathTime+a),cos(.19*pathTime-a))+.026*look.xy;
        float seed=fract(aSeed.z*113.+aSeed.w*293.71);
        float u=ramp(.61+.095*index+.114*zone+.99*seed,2.78+1.33*seed+.075*index+.17*zone,birth);
        float k=sin(PI*u);
        vec2 spin=rot(-u*3.7)*dir;
        vec2 curl=spin*(.27+seed*.26)+rot(17.*u+TAU*aSeed.w)*vec2(.096*seed,0.);
        gl_Position.xy=mix(origin*gl_Position.w,gl_Position.xy,u)+curl*k*gl_Position.w/vec2(ratio,1.);
        tint*=ramp(.0,.43,u)*mix(.045+.19*seed+.104*k,1.,ramp(.58,1.,u));
        #ifdef REFLECTION
          tint*=ramp(.93,1.,u);
        #endif
      }
    #endif
  }
`

// 倒影与本体使用相同的骨骼，每六颗星取一颗，由水面波动打散。
export function reflected(ctx,count,source,geometry,extra){
  ctx.points(count,source,{geometry,extra})
  const stride=6,mirror=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(geometry.attributes))mirror.setAttribute(name,attr)
  mirror.setIndex(new T.BufferAttribute(Uint32Array.from({length:Math.floor(count/stride)},(_,i)=>i*stride),1))
  ctx.points(count,'#define REFLECTION\n'+source,{geometry:mirror,extra,order:4})
}

// 复用龙凤的立体雕刻与关节权重。腹面、羽轴、鳞甲和角须分别着色。
export function constellation(ctx,sculpture,rig,count,id,shade){
  const {indices,vertices}=sculpture.data()
  const extra={joints:{value:rig.pack()}}
  const names=[['rest',3,0],['direction',3,3],['feature',4,6],['skin',3,10]]
  function geometry(data){
    const g=new T.BufferGeometry(),block=new T.InterleavedBuffer(data,13)
    for(const [name,n,start] of names)g.setAttribute(name,new T.InterleavedBufferAttribute(block,n,start))
    return g
  }
  const {tris,sample}=surfaceSamples(indices,vertices,13,count,74+id)
  const data=new Float32Array(count*13)
  for(let i=0;i<count;i++){
    const a=13*tris[i*3],b=13*tris[i*3+1],c=13*tris[i*3+2]
    const u=sample[i*4],v=sample[i*4+1],w=1-u-v
    for(let j=0;j<13;j++){
      const v0=vertices[a+j]
      // 关节编号为离散索引，选最近顶点的骨架组合，只有同组权重可插值。
      const split=j>=10&&(vertices[a+10]!==vertices[b+10]||vertices[b+10]!==vertices[c+10]||
        vertices[a+11]!==vertices[b+11]||vertices[b+11]!==vertices[c+11])
      data[13*i+j]=split?vertices[(u>v&&u>w?a:v>w?b:c)+j]:u*v0+v*vertices[b+j]+w*vertices[c+j]
    }
  }
  const vertex=skyLight+`
    in vec3 rest,direction,skin;
    in vec4 feature;
    uniform mat4 joints[${rig.bones.length}];
    const int species=${id};
    vec3 p,normal;
    float kind,t,tag,power,face,ink;
    void bend(){
      mat4 bone=joints[int(skin.x+.5)]*(1.-skin.z)+joints[int(skin.y+.5)]*skin.z;
      t=feature.x;kind=floor(feature.z+.5);tag=feature.w;
      power=level(float(16*species)+min(15.,floor(tag*16.)));
      vec3 q=rest;
      float b=floor(skin.x+.5);
      face=0.;ink=1.;
      // 用角须、冠羽和鬓侧的长线描出朝向，脸部给天空留白。
      if(species==2){
        float claw=float(b>=2.&&b<=5.);
        face=(1.-claw)*ramp(.13,.81,q.x);
        if(b==1.)ink=.16;
        if(kind==8.){face=.0;ink=1.47;}
        if(kind==6.){face*=.32;q.x-=t*t*(.41+.32*power);}
        if(claw>.5){
          // 肘先收，随后屈腕。保持腕部和五爪连续，不让整条腿同角摆动。
          float flex=pathTime*1.62+2.41*mod(b,2.)+1.68*step(4.,b);
          float curl=ramp(.54,.98,q.x)*(.31*sin(flex-.58)+.14*power);
          q.xy=vec2(.86,1.)+rot(curl)*(q.xy-vec2(.86,1.));
          vec2 joint=vec2(b>=4.?-.602:-.342,.72);
          q.xy=joint+rot(.38*sin(flex)*ramp(.47,.96,q.z)*ramp(-.47,.05,q.x))*(q.xy-joint);
          ink=.68;
        }
      }
      if(species==3){
        face=ramp(.67,1.14,q.x);
        if(kind==8.||kind==16.)face*=.19;
        if(kind==16.&&b==1.)q.x-=.43*t*t;
      }
      if(species==0)face=float(skin.y==1.||b==13.);
      if(kind==3.||kind==4.||kind==5.||kind==7.)ink=0.;
      if(kind==6.||kind>=10.&&kind<=14.){
        float phase=3.2*time-6.*t+tag*11.;
        q.y+=t*t*sin(phase)*(.056+.085*power+.066*release);
        q.z+=t*t*.074*cos(phase*.83);
      }
      p=(bone*vec4(q,1.)).xyz;
      normal=normalize(mat3(bone)*direction);
    }
  `+shade
  const skin=geometry(vertices).setIndex(new T.BufferAttribute(indices,1))
  // 只写入略靠后的深度，遮住背面重叠的光点。近侧不填色，星图从间隙透出。
  const occlude=ctx.material(vertex+`
    out float visible;
    void main(){
      bend();
      gl_Position=project(p);
      gl_Position.z+=.008/max(1.,gl_Position.w);
      visible=mist(p)*ink*ramp(4.08,4.88,birth);
    }`,`in float visible;out vec4 rgba;
    void main(){if(visible<.12)discard;rgba=vec4(0.);}`,
    {depthWrite:true,depthTest:true,colorWrite:false,side:T.DoubleSide},extra)
  ctx.add(skin,occlude,ctx.scene,T.Mesh,2)
  // 沿截面经线拉出金丝，笔触与羽轴、须髯和角枝使用完全相同的关节。
  const threads=[]
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1]
    const u=vertices[13*a+6],v=vertices[13*a+7]
    if(v!==vertices[13*b+7]||vertices[13*b+6]<=u)continue
    const kind=vertices[13*a+8],freq=kind===8||kind===1?5:3
    if(Math.abs(v*freq-Math.round(v*freq))<.103&&v<1)threads.push(a,b)
  }
  const lineGeometry=new T.BufferGeometry().setIndex(threads)
  for(const [key,value] of Object.entries(skin.attributes))lineGeometry.setAttribute(key,value)
  const lineMaterial=ctx.material(vertex+`
    out vec3 thread;
    void main(){
      bend();
      gl_Position=project(p);
      gl_Position.z-=.003/max(1.,gl_Position.w);
      float amount=species==2?.235:species==3?.23:.105;
      if(kind==1.||kind==8.)amount*=2.1;
      amount*=ink*(1.-.72*face);
      if(kind==18.)amount=.37;
      if(kind==33.)amount=.52;
      if(kind==28.||kind==29.)amount=.27;
      float gleam=bell(6.*sin(t*1.7-2.3*pathTime+tag*TAU));
      thread=hue()*mist(p)*amount*(.72+power+.83*gleam)*ramp(3.61,4.88,birth);
    }`,`in vec3 thread;out vec4 rgba;void main(){rgba=vec4(thread,1.);}`,{depthTest:true},extra)
  ctx.add(lineGeometry,lineMaterial,ctx.scene,T.LineSegments,7)
  const g=attributes(geometry(data),{aSeed:[sample,4]})
  g.setDrawRange(0,count)
  const source='#define FAMILY '+[0,1,3,2][id]+'\n'+vertex+mote+`
    void main(){
      bend();
      float fleck=shine(aSeed.w),shed=pow(aSeed.z,11.);
      float edge=pow(1.-abs(dot(normal,normalize(cameraPosition-p))),1.65);
      float wave=5.7*t+tag*15.-2.38*pathTime;
      float silk=pow(.5+.5*cos(18.*TAU*feature.y+2.47*sin(wave*.64)),6.);
      float flow=bell(2.65*sin(wave*.8));
      float strength=(.099+.55*edge+.53*fleck+.4*silk+.21*flow)*(.72+.57*power+.19*pull+.23*release);
      float pin=float(kind==22.||kind==26.||kind==8.||kind==16.||kind==28.||kind==29.||kind==30.||kind==33.);
      float fade=mix(1.,.39+.49*edge,face);
      if(species==2)strength*=1.51-.12*face;
      if(species==3)strength*=1.88-.36*face;
      if(kind==18.)strength*=1.22;
      if(species==0&&skin.y==1.&&kind==27.)fade=1.61;
      if(species==0&&kind==31.)strength*=1.48;
      strength*=ink*mix(fade,1.,pin);
      float wind=pow(aSeed.z,3.4)*(1.-.87*pin);
      vec3 along=normalize(joints[int(skin.x+.5)][0].xyz);
      float flutter=sin(wave+5.*aSeed.w+6.*wind);
      float drift=(.45+.31*power+.43*release+.28*face)*wind;
      p+=normal*(.008+.023*sq(aSeed.w)+wind*(.14+.1*flutter)+.44*shed*(1.-pin));
      p-=along*drift;
      p.y+=drift*(.24+.38*flutter)+.28*shed*(1.-pin);
      if(kind==17.||kind==20.){
        float throat=ramp(-.02,-.64,rest.y)*ramp(-1.43,.33,rest.z);
        p.y-=throat*(.36*aSeed.y+.49*wind)*(kind==20.?.22:1.);
        p.x+=throat*.29*flutter;
      }
      lightPoint(p,hue()*strength,1.19+.58*fleck+.28*pin+.24*silk);
    }`
  if(id===0)reflected(ctx,count,source,g,extra)
  else ctx.points(count,source,{geometry:g,extra})
  return ribbons(ctx,rig,data,id)
}

export function orient(matrix,pos,heading,bank,scale){
  // 旧雕刻坐标中 +X 指向鼻尖，+Y 指向腹部，+Z 为展翼方向。
  const forward=heading.clone().normalize()
  const side=new T.Vector3(-forward.z,0,forward.x).normalize().applyAxisAngle(forward,bank)
  const down=new T.Vector3().crossVectors(forward,side)
  matrix.makeBasis(forward,down,side).scale(new T.Vector3(scale,scale,scale)).setPosition(pos)
}
