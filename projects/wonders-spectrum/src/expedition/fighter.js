import {T,attributes,group,seeds,point,score,uniforms} from './space.js'
import {surfaceSamples} from '../guardians/brush.js'
import {draft,unpack} from './draft.js'
import archive from './eevee.txt?raw'
import {flight} from './flight.js'

// 地平线随追踪镜头倾转。云海按视线与水平面的交点采样，近云先从视场下方掠过。
export const dawn=score+`
  uniform float drift,overcast;
  uniform vec2 sunpos;
  void main(){
    vec2 p=rot(drift)*screen(uv)+look.xy*.28;
    vec2 d=p-sunpos;
    float h=.086-.163*overcast-.061*sq(p.x)-p.y,fx=length(d);
    float sun=bell(d.x*2.);
    vec3 warm=mix(vec3(.7,.19,.071),vec3(1.38,.71,.23),sun);
    vec3 col=mix(vec3(.064,.192,.384),vec3(.002,.008,.028),ramp(.034,.46,-h));
    col+=star(p+time*.003,153.,.14)*ramp(.02,.28,-h);
    vec2 wind=vec2(p.x+jetSpeed*.082,p.y);
    float cirrus=fb(wind*vec2(2.,29.));
    float horizon=exp(-abs(h)*15.6);
    col+=(.17+cirrus*.74)*warm*exp(-abs(h)*12.);
    col+=vec3(.167,.312,.649)*overcast*bell((h+.031)*13.);
    col+=vec3(.197,.42,.7)*overcast*bell((h+.056)*52.)*(.43+cirrus);
    float shaft=field(vec2(atan(d.y,d.x)*83.,.15*time));
    col+=vec3(.86,.37,.196)*shaft*shaft*sun*horizon*.26;
    vec2 q=vec2(p.x*.83,1.)/(max(-.04,h)+.174)+vec2(jetSpeed*.46,jetSpeed*.33);
    float a=fb(q*1.5),b=fb(q*4.9+a*5.38);
    float c=fb(q*10.+b*3.3+a*2.);
    float relief=a+.43*b+.205*c;
    float edge=field(q*38.+b*5.31+c*6.);
    relief+=.059*(edge-.5);
    float bank=h+.049*(relief-.92)+.012*(cirrus-.56);
    float cap=ramp(.48,1.,relief);
    vec3 sea=mix(vec3(.002,.008,.031),vec3(.064,.143,.246),sq(cap)*(.7+c));
    sea+=warm*(.06+sq(cap)*(.26+.8*sun))*exp(-max(.0,bank)*6.)*(.28+b);
    float crest=bell((relief-.95)*24.);
    sea+=warm*crest*c*sun*exp(-abs(h)*5.);
    sea+=vec3(.062,.134,.237)*(.43+edge)*sq(cap)*(1.+.16*bass);
    sea+=vec3(.18,.39,.72)*overcast*sq(crest)*c;
    sea*=1.-.35*overcast;
    col=mix(col,sea,ramp(-.009,.012,bank));
    float rim=.010/(.016+fx)+.91*exp(-18.*fx)+3.4*exp(-76.*fx);
    float streak=bell(d.y*510.)*exp(-abs(d.x)*6.)+.16*bell(d.y*98.)*exp(-abs(d.x)*3.);
    col+=mix(warm,ivory,ramp(.19,.02,fx))*(rim+streak)*(.44+.48*ramp(.075,-.03,h)+.32*hit);
    float glint=pow(sat(.5+.5*cos(atan(d.y,d.x)*14.)),7.);
    col+=warm*.36*glint*exp(-fx*25.);
    col+=vec3(.286,.43,.96)*bell((p.y+.08*p.x-.31)*26.)*pow(cirrus,3.)*overcast;
    rgba=vec4(col*(.57+.075*rise),1.);
  }`

// 从 EEVEE 定格模型量取舵轴和喷口位置，舵角经双级阻尼传到全部渲染通道。
const model={
  canard:[.27,2.7],aileron:[.107,-6.422],flap:[.119,-5.713],
  nozzle:[.715,-.09,-8.78],tip:[6.255,.098,-6.7]
}
function hinge(id){
  if(id==='exhaust')return `uniform vec4 trim;vec3 hinge(vec3 p){
    vec2 c=vec2(sign(p.x)*${model.nozzle[0]},${model.nozzle[1]});
    p.xy=c+(p.xy-c)*(1.+(.107*trim.w-.041)*ramp(.82,0.,p.z-(${model.nozzle[2]})));return p;}`
  const [y,z]=model[id]
  const angle={canard:'trim.x',aileron:'sign(p.x)*trim.y',flap:'trim.z'}[id]
  return `uniform vec4 trim;vec3 hinge(vec3 p){
    vec2 pivot=vec2(${y},${z});p.yz=rot(${angle})*(p.yz-pivot)+pivot;return p;}`
}
const alloys={
  hull:[-.38,1.18],inlet:[-.65,1.04],wing:[-.24,1.21],nose:[-.29,1.16],seams:[-.49,1.03],
  glass:[.64,.75],rim:[.43,.96],hatch:[-.51,.96],fin:[-.09,1.36],burner:[.4,.63]
}
// 同一个顶点着色变换作用在深度面、线、星尘和舵面上。机身每个纵截面读取独立频段。
function skin(ctx,root,parts){
  const nodes={hull:24700,nose:3200,wing:26100,fin:8500,hatch:1200,inlet:2300}
  const count=Object.values(nodes).reduce((a,b)=>a+b)
  const g=seeds(count),p=new Float32Array(count*3)
  let k=0
  for(const [id,n] of Object.entries(nodes)){
    const {f,p:verts}=parts[id],{tris,sample}=surfaceSamples(f,verts,3,n,117)
    for(let i=0;i<n;i++){
      const a=sample[4*i],b=sample[4*i+1]
      for(let j=0;j<3;j++)p[k++]=verts[3*tris[i*3]+j]*a+verts[3*tris[i*3+1]+j]*b+
        verts[3*tris[i*3+2]+j]*(1-a-b)
    }
  }
  attributes(g,{shell:[p,3]})
  ctx.points(count,point+`
    in vec3 shell;
    void main(){
      float span=(10.25-shell.z)*.05;
      float l=level(span*64.),r=fract(span-.37*travel);
      float scan=bell((r-.53)*22.)+.46*bell((r-.46)*76.);
      float glint=pow(aSeed.z,12.)*(.54+.46*sin(time*5.+aSeed.x*TAU));
      float wing=ramp(1.22,5.,abs(shell.x));
      vec3 rgb=mix(electric,vec3(.48,.93,1.),sat(.22+.55*wing+.63*l));
      rgb=mix(rgb,ivory,scan*.86);
      float amp=(.115+.29*l+glint+.78*scan)*(.39+.87*aSeed.w)*(1.+.61*portrait);
      emit(shell,rgb*amp,.89+.5*l+1.1*glint+.59*scan);
      gl_Position.z-=.00039;
    }`,{parent:root,geometry:g,order:5})
}

function filaments(ctx,root,tip){
  // 光点贴着前缘聚成翼面凝结雾。转弯外翼与内翼的雾量不同，出后缘才逐步扩散。
  ctx.points(23680,point+`
    uniform vec4 trim;
    void main(){
      float side=sign(aSeed.x-.5),s=fract(aSeed.x*2.);
      float f=level(s*62.+step(0.,side));
      float t=fract(aSeed.y+jetSpeed*.64+.044*f);
      float x=2.33+3.88*s;
      float chord=4.36-2.93*s;
      float z=1.58-1.096*x-t*(chord+2.68);
      float q=sat((t-.39)*1.64);
      float y=.37-.24*s+(.073+.48*sin(PI*t)+.72*q)*sq(aSeed.w);
      x+=.56*q+.103*sin(4.*t+travel*2.)*aSeed.z;
      y+=.14*sin(5.*q+3.*travel+3.*s)*q;
      float tension=ramp(.4,1.15,trim.w+abs(trim.x)+side*trim.y*1.76);
      float density=sin(PI*t)*(.135+.74*tension)*(1.-.61*s);
      vec3 c=mix(ice,ivory,aSeed.z*.56);
      emit(vec3(side*x,y,z),c*density*(.021+.089*f),1.18+3.38*aSeed.z);
    }`,{parent:root,order:7,seed:917})
  // 翼尖恒亮航灯，叠加两次短促的白色频闪，光源跟随机体而非屏幕。
  ctx.points(160,point+`
    void main(){
      float side=gl_VertexID%2==0?-1.:1.;
      vec3 p=vec3(side*${tip[0]},${tip[1]},${tip[2]});
      float phase=fract(time*.61);
      float flash=bell((phase-.13)*53.)+.8*bell((phase-.24)*59.);
      vec3 nav=side<0.?vec3(1.6,.07,.023):vec3(.015,1.1,.74);
      float halo=pow(aSeed.z,3.);
      emit(p,(nav+flash*ice*1.36)*(.052-.046*halo),2.2+halo*(13.+flash*11.));
    }`,{parent:root,order:8,seed:833})
}

// 两股火焰从喷管末端起算，分层收束成连续激波节。翼尖涡由导航灯位置向后卷起。
function wake(ctx,root,nozzle){
  ctx.points(31800,point+`
    void main(){
      float side=sign(aSeed.x-.5),r=aSeed.y,theta=aSeed.z*TAU;
      float life=fract(aSeed.w+jetSpeed*(.81+.27*r));
      float thrust=.26+.69*bass+.27*kick+.54*burst+.16*rise;
      float z=life*(4.+10.6*thrust);
      float band=level(63.*life);
      float cell=.5+.5*cos(z*4.33/(.83+thrust*.21)+.17*sin(jetSpeed*2.6));
      float s=(.188+.284*cell+.047*band+.052*z)*sqrt(r);
      vec2 plume=vec2(cos(theta),sin(theta))*s;
      plume+=life*vec2(.52*sin(travel*2.41+z*.37),.34*cos(z*.56-travel));
      vec3 q=vec3(${nozzle[0]}*side,${nozzle[1]},${nozzle[2]}-z)+vec3(plume,0.);
      vec3 heat=mix(vec3(.076,.24,1.22),vec3(.59,.86,1.),sq(1.-r));
      heat=mix(heat,mix(copper,ivory,cell),sat(.78-life*3.+thrust*.22));
      float fade=sq(1.-life)*(.135+sq(cell)*.42+.44*pow(aSeed.z,12.));
      emit(q,heat*fade*(.59+.97*thrust)*(.41+band),1.7+1.87*sq(1.-life)+1.39*hit);
    }`,{parent:root,order:7})
  ctx.points(18200,point+`
    void main(){
      float t=fract(aSeed.w+jetSpeed*.37);
      float a=aSeed.z*TAU;
      float dist=t*(6.1+5.*burst);
      float w=dist*(.86+.135*aSeed.y)+.12*sin(8.*a+dist+time);
      vec3 q=vec3(w*cos(a),.19+w*sin(a)*.69,2.7-dist);
      float l=level(aSeed.z*64.);
      float front=bell((t-.64)*16.);
      float swell=.013*attack+.24*hit+.09*burst+.18*burst*front;
      emit(q,mix(ice,ivory,l*.48)*swell*sin(PI*t)*(.22+l),1.78+4.36*aSeed.x);
    }`,{parent:root})
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(2800*6),3))
  ctx.add(geo,ctx.material(score+`
    out vec3 energy;
    void main(){
      float i=float(gl_VertexID/2),j=float(gl_VertexID%2);
      float t=fract(hash(i*3.7)+jetSpeed*(.23+.26*hash(i)));
      float phi=TAU*hash(i+31.),r=4.4+18.*hash(i-15.);
      vec3 p=vec3(cos(phi)*r,sin(phi)*r,15.-t*52.-j*(.56+.62*kick+4.3*burst));
      gl_Position=project(p);
      energy=mix(ice,ivory,hash(i))*(1.-j)*sin(PI*t)*(.091+burst*.58)*sq(hash(i+13.));
    }`,`in vec3 energy;out vec4 rgba;void main(){rgba=vec4(energy,1.);}`,{depthTest:true}),root,T.LineSegments,8)
}

// EEVEE 外壳的掠射光由实际曲面法线决定，刻线来自原模型的折边和独立检修盖。
function sheen(ctx,jet,body,part,move='vec3 hinge(vec3 p){return p;}'){
  const vertices=[],finish=[],indices=[]
  for(const id of part?[part]:Object.keys(alloys)){
    const {p,f}=body[id]
    if(!f.length)continue
    const base=vertices.length/3
    vertices.push(...p)
    for(const i of f)indices.push(i+base)
    for(let i=0;i<p.length;i+=3)finish.push(id==='glass'?1:id==='inlet'?2:id==='burner'?3:0)
  }
  const shell=attributes(new T.BufferGeometry(),{position:[vertices,3],paint:[finish,1]})
  shell.setIndex(indices);shell.computeVertexNormals()
  ctx.add(shell,ctx.material(score+move+`
    in vec3 position,normal;in float paint;
    out vec3 at,eye,norm;flat out float coat;
    void main(){
      at=hinge(position);coat=paint;
      norm=mat3(modelViewMatrix)*(hinge(position+normal)-at);
      eye=-(modelViewMatrix*vec4(at,1.)).xyz;
      gl_Position=project(at);
    }`,score+`
    in vec3 at,eye,norm;flat in float coat;out vec4 rgba;
    uniform vec2 sunpos;
    void main(){
      vec3 n=normalize(norm),v=normalize(eye);
      if(dot(n,v)<0.)n=-n;
      float rim=pow(1.-sat(dot(n,v)),2.34);
      float top=sat(dot(n,normalize(vec3(.19,.8,.53))));
      vec3 l=normalize(vec3(sunpos.x*1.54,sunpos.y*.87+.16,-.81));
      float sheen=pow(sat(dot(n,normalize(l+v))),18.);
      float band=level(63.*sat(.5-.05*at.z));
      float scan=bell(26.*(fract(at.z*.051+travel*.36)-.47));
      vec3 c=mix(vec3(.017,.058,.153),vec3(.134,.32,.54),top);
      float refl=pow(sat(dot(n,normalize(l+v))),5.);
      c+=vec3(.61,.94,1.12)*rim+vec3(.91,.41,.163)*(.48*refl+.89*sheen);
      c+=ice*scan*(.19+.29*band);
      // 每侧三十二条光迹直接着色在机翼三角面上。起点贴合前缘，光程由各自频段控制。
      float span=(abs(at.x)-2.39)*8.42;
      float footprint=min(1.,fwidth(span));
      if(span>=0.&&span<32.&&at.z<-.91&&at.y<.43&&at.y>-.11){
        float frequency=floor(span)*2.+step(0.,at.x);
        float amp=level(frequency);
        float chord=-at.z-(abs(at.x)*1.096-1.59);
        float depth=chord/(4.39-2.87*span/32.);
        float reach=clamp(.09+.77*amp,.06,.97);
        float width=.136+.35*footprint;
        float seam=bell((fract(span)-.5)/width)*(.136/width);
        seam*=ramp(.0,.074,depth)*ramp(reach+.028,reach-.026,depth);
        float wave=bell((fract(depth-.82*travel+.17*span/32.)-.5)*14.);
        c+=seam*(.33+.59*amp+.64*wave)*mix(electric,ice,depth);
        c+=seam*vec3(1.36,.53,.16)*bell((depth-reach)*29.);
      }
      if(coat==1.)c=vec3(.104,.053,.029)+vec3(1.23,.53,.12)*(.32*top+rim+sheen+.22*refl);
      if(coat==2.)c*=.39;
      if(coat==3.)c*=.51;
      rgba=vec4(c*(.54+.31*band),1.);
    }`,{depthTest:true}),jet,T.Mesh,2)
}

export function fighter(ctx){
  const jet=group(ctx.scene),body=unpack(archive).j20c
  Object.assign(ctx.u,uniforms({trim:new T.Vector4(0,0,0,0)}))
  const style={detail:29,axis:[0,0,1,.064],gain:.71,ghost:.027,dust:1,shade:.68}
  draft(ctx,jet,body,alloys,style)
  sheen(ctx,jet,body)
  for(const id of ['canard','aileron','flap','exhaust']){
    const move=hinge(id)
    draft(ctx,jet,body,{[id]:id==='exhaust'?[.35,.81]:[-.14,1.14]},{...style,move})
    if(id!=='exhaust')sheen(ctx,jet,body,id,move)
  }
  skin(ctx,jet,body)
  wake(ctx,jet,model.nozzle)
  filaments(ctx,jet,model.tip)
  ctx.u.warp.value=0
  return flight(ctx,jet,model.tip)
}
