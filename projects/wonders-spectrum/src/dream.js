import {T,TAU,random,seeds,attributes} from './stage.js'

// 同一只蝴蝶在四种队形中都有固定位置，飞行路径在两种队形之间连续变化。
function branchPoints(count){
  const rand=random(9641),wood=[],leaves=[]
  function grow(p,yaw,pitch,len,depth){
    const d=new T.Vector3(Math.cos(yaw)*Math.sin(pitch),Math.cos(pitch),Math.sin(yaw)*Math.sin(pitch))
    const q=p.clone().addScaledVector(d,len)
    for(let i=0;i<Math.ceil(len*43*(depth+1));i++)wood.push(p.clone().lerp(q,rand()))
    if(depth===0){leaves.push(q);return}
    for(let i=0;i<3;i++)grow(q,yaw+rand()*1.7+2.095*i,pitch*.48+rand()*.71+.43,len*(.58+rand()*.23),depth-1)
  }
  for(let i=0;i<7;i++)grow(new T.Vector3(0,-1.45,0),i*2.4,.14+.91*rand(),1.66+rand()*.68,4)
  const data=[]
  for(let i=0;i<count;i++){
    const r=rand()
    if(r<.13){
      const k=rand()
      data.push((rand()-.5)*(.15+.7*k*k)+.17*Math.sin(k*5.),-1.45-k*2.28,(rand()-.5)*.36,0)
    }else{
      const src=r<.53?wood:leaves
      const p=src[Math.floor(rand()*src.length)],q=r<.53?.041:.4
      data.push(p.x+(rand()-.5)*q,p.y+(rand()-.5)*q,p.z+(rand()-.5)*q,Number(r>=.53))
    }
  }
  return new Float32Array(data)
}
const flight=`
uniform float fromForm,toForm,change;
vec3 wing(vec2 st,float side,float rear,float beatAngle){
  float t=st.x,f=st.y;
  float arc=pow(max(.0,sin(PI*t)),.71);
  float length=rear>.5?.77:1.;
  float width=arc*(rear>.5?.33:.36+.19*t);
  float tail=rear*pow(sat(1.-abs(f-.24)*8.),3.)*pow(t,6.);
  float x=t*length+.087*arc*(f-.5)+.02*sin(f*21.)*t*t;
  float y=rear>.5?-.043-.55*t-.17*tail:.11+.61*pow(t,1.6);
  y+=width*(2.*f-1.)+.026*arc*sin(f*23.+t*3.);
  float z=sin(PI*f)*.09*arc+.09*rear+.032*sin(5.*t+pathTime);
  vec2 d=rot(beatAngle+.22*t-.13*rear)*vec2(x,z);
  return vec3(side*d.x,y,d.y);
}
vec3 destination(float style,vec4 s,vec3 tree){
  float t=s.x,h=s.y;
  float side=sign(s.z-.5),rear=step(.53,s.w);
  if(style<.5)return wing(s.xy,side,rear,.17+.13*sin(2.*time))*3.49;
  if(style<1.5){
    float petal=floor(16.*s.z),layer=floor(petal/8.);
    float a=(petal+.5*layer)*TAU/8.+pathTime*.14;
    float g=sin(t*PI);
    float b=(2.*h-1.)*pow(max(0.,g),.71)*(.81-.21*layer);
    float r=.33+(3.64-1.57*layer)*t;
    vec2 q=rot(a+.14*g)*vec2(r,b);
    float z=.43*layer+g*(.19-.68*b*b)+t*t*(.37+level(petal*4.)*.66);
    return vec3(q.x,q.y*.94,z);
  }
  if(style<2.5){
    tree.xz=rot(pathTime*.14)*tree.xz;
    tree.x+=.29*sin(time*.67+tree.y)*ramp(-2.,3.,tree.y);
    return vec3(tree.x*1.17,tree.y*1.13+.15,tree.z*.8);
  }
  float a=floor(s.z*3.)*TAU/3.+sqrt(t)*6.4+pathTime*.44+.59*h;
  vec3 p=vec3(cos(a),sin(a),0.)*(.14+t*5.72);
  p.z=(s.w-.5)*1.17;
  p.yz=rot(.89)*p.yz;
  p.xy=rot(-.32)*p.xy;
  return p;
}
`
function wings({material,add},large){
  const total=large?4:4*3270
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,large?66:4,large?42:3))
  g.instanceCount=total
  g.setAttribute('tree',new T.InstancedBufferAttribute(branchPoints(total/4),4,false,4))
  const vs=flight+`
    in vec2 uv;
    in vec4 tree;
    out vec2 v;out float power,phase,species;
    void main(){
      float id=float(gl_InstanceID),i=floor(id*.25);
      float rear=mod(floor(id*.5),2.),side=mod(id,2.)*2.-1.;
      vec4 s=vec4(hash(19.*i+12.),hash(17.*i+4.),hash(99.*i+.22),hash(116.*i));
      float t=pathTime,fit=level(s.x*63.);
      float form=mix(float(fromForm<.5),float(toForm<.5),change);
      float split=sin(change*PI);
      v=uv;species=rear;phase=s.w;
      ${large?`
        float angle=.084+.36*sin(t*2.44)+.36*kick+.13*mid;
        vec3 p=wing(uv,side,rear,angle)*3.46;
        p.z+=.12*sin(time*.76)+.48*split;
        p.y+=.072*sin(t*1.63);
        power=form*form;phase=.3;
      `:`
        vec3 p=mix(destination(fromForm,s,tree.xyz),destination(toForm,s,tree.xyz),change);
        float blossom=mix(float(fromForm==1.),float(toForm==1.),change);
        float bough=mix(float(fromForm==2.),float(toForm==2.),change);
        float focus=blossom+bough;
        float ring=TAU*s.x+7.*change;
        p+=split*vec3(cos(ring)*s.y,sin(ring)*s.w,(s.z-.368)*2.)*5.;
        p+=vec3(sin(t+61.*s.x),cos(t*1.47+81.*s.y),sin(t*.6+51.*s.w))*(.052+.13*fit+.42*s.w*s.w)*(1.-focus*.83);
        float edge=step(.933,s.y);
        float trip=fract(s.z+.057*t);
        if(edge>.5)p=vec3(sin(s.x*63.+t*.39)*(5.+s.w*6.),6.*sin(s.w*86.+t*.4),trip*18.-10.);
        float amp=(.038+.087*pow(s.z,3.)+.046*fit)*(.55+.45*(1.-form)+1.2*split);
        amp*=1.-.33*focus;
        amp+=edge*.17;
        vec3 delta=wing(uv,side,rear,.42+1.06*sin(46.*s.x+t*(6.+s.w*5.)))*amp;
        delta.xy=rot((s.w-.5)*4.+sin(time+67.*s.z)*.47)*delta.xy;
        p+=delta;
        power=(.62-.42*form)*(.61+.82*s.z+fit)*mix(1.,sin(PI*trip),edge)*ramp(1.5,4.3,length(cameraPosition-p));
        power*=1.-split*.39;phase=hash(i*43.);
        power*=1.-.43*focus*(1.-edge);
        phase=mix(phase,tree.w*.65+.35*s.w,bough);
      `}
      gl_Position=project(p);
    }`
  const frag=`
    in vec2 v;in float power,phase,species;
    out vec4 rgba;
    void main(){
      vec3 aurora=mix(vec3(.043,.94,1.15),vec3(.43,.18,1.),v.x);
      vec3 veins=mix(aurora,vec3(1.49,.41,.096),step(.76,phase));
      ${large?`
        float x=v.x,y=v.y;
        float grit=hash2(gl_FragCoord.xy);
        float border=min(1.-x,min(y,1.-y));
        float filament=sin((y+.09*sin(x*3.+y*5.))*PI*10.);
        float vein=abs(filament);
        float end=.79+.03*filament;
        float gem=length(vec2(x-.73-.017*filament,(y-.49)*.74));
        float scales=fb(v*41.+species)*.37+grit*.72;
        float nebula=fb(v*5.+vec2(-time*.15,species));
        float rim=halo(border,.016)+halo(vein,.041)*ramp(1.,.64,x);
        float spots=halo(x-end,.025)*pow(vein,5.);
        float arc=halo(gem-.157,.014)+.53*halo(gem-.102,.008);
        float inner=pow(sat(1.-abs(nebula-.51)*4.),3.);
        vec3 c=aurora*(.15+inner*.65+air*.13)*scales*(.26+vein*.74);
        c*=1.-.79*ramp(.144,.071,gem);
        c+=mix(ice,ivory,x)*(rim*.81+spots+arc*.75)*(.56+scales);
        c+=vec3(.14,.66,1.)*halo(x,.18)*.5;
        c+=ivory*pow(grit,36.)*(.37+level(v.y*63.));
      `:`
        vec3 c=veins*(.74+.26*sin(v.y*7.));
      `}
      rgba=vec4(c*power,1.);
    }`
  add(g,material(vs,frag))
}
export function buildWorld(ctx){
  const {u,sky,points,orbit,fog}=ctx
  for(const key of ['fromForm','toForm','change'])u[key]={value:0}
  sky(`
    void main(){
      vec2 p=screen(uv);
      float r=length(p),a=atan(p.y,p.x);
      float n=fb(p*5.+vec2(time*.033,.13));
      float glow=fb(vec2(p.x*2.+n,p.y*7.-.12*time));
      vec3 c=mix(vec3(.019,.006,.052),vec3(.002,.054,.081),n);
      c+=vec3(.072,.18,.35)*pow(glow,3.)*1.75;
      c+=vec3(.037,.14,.23)*halo(r,.22)*pow(sat(cos(a*41.+n*3.)),7.);
      c+=star(p,65.,.4)*.65+star(p,135.,.9)*.38;
      c+=vec3(.035,.47,.52)*pow(fb(vec2(p.x*6.,14.*p.y)+time*.13),3.)*halo(abs(p.y+.32+.052*n),.046);
      rgba=vec4(c,1.);
    }`)
  wings(ctx,false);wings(ctx,true)
  const count=62000,contour=seeds(count,403)
  contour.setAttribute('branch',new T.BufferAttribute(branchPoints(count),4))
  points(count,flight+`
    in vec4 branch;
    void main(){
      float flower=mix(float(fromForm==1.),float(toForm==1.),change);
      float tree=mix(float(fromForm==2.),float(toForm==2.),change);
      float power=(flower+tree)*pow(1.-sin(PI*change),3.);
      if(power<.005){gl_Position=vec4(2.,0.,0.,1.);gl_PointSize=1.;tint=vec3(0.);return;}
      vec4 s=aSeed;
      if(s.w<.29)s.y=step(.5,s.y);
      if(s.w>.95)s.y=.5;
      float band=level(floor(s.z*16.)*4.);
      vec3 p;
      if(flower>tree){
        p=destination(1.,s,branch.xyz);
        float vein=pow(abs(cos(5.*PI*s.y)),12.);
        tint=mix(vec3(.09,.4,1.2),vec3(1.15,.31,.72),s.z)*(.18+.49*vein+.4*band);
        if(s.w<.29)tint+=vec3(.28,.75,1.13)*.67;
        if(s.w>.96){
          p=vec3(.53*sqrt(s.x)*vec2(cos(s.z*TAU),sin(s.z*TAU)),.54+.32*s.y);
          tint=vec3(1.,.6,.135);
        }
      }else{
        p=destination(2.,s,branch.xyz);
        tint=mix(vec3(.28,.66,1.08)*.43,mix(vec3(.9,.15,.32),vec3(1.,.57,.14),s.w),branch.w);
        tint*=.41+.47*band+.31*sin(3.*time+89.*s.x);
      }
      gl_Position=project(p);
      gl_PointSize=pixels*(1.14+1.8*pow(aSeed.x,5.));
      tint*=power;
    }`,{geometry:contour})
  points(8300,flight+`
    void main(){
      float k=aSeed.x;
      float f=mix(float(fromForm<.5),float(toForm<.5),change);
      float y=k*2.5-1.22;
      float bend=(.054+.081*bell((y-.16)*4.))*(.72+.28*sin(y*48.));
      vec3 p=vec3(cos(aSeed.z*TAU)*bend,y,sin(aSeed.z*TAU)*bend+.3);
      if(k>.81){
        float t=(k-.81)/.19;
        p=vec3(sign(aSeed.y-.5)*(.72*t*t+.18*t),.81+.89*t+.18*sin(PI*t),.29+.04*aSeed.z);
      }
      p.y+=.072*sin(pathTime*1.63);
      gl_Position=project(p);gl_PointSize=pixels*1.28;
      tint=ivory*f*.39;
    }`)
  points(34600,`
    void main(){
      float t=fract(aSeed.z+pathTime*.04),a=TAU*aSeed.x;
      float r=2.38+7.*t+1.68*aSeed.y;
      vec3 p=vec3(cos(a+pathTime*.27)*r,.31*r*sin(a*3.+t*5.+time*.36),sin(a+pathTime*.27)*r);
      p.y+=p.x*.35+.15*(aSeed.w-.5);
      gl_Position=project(p);gl_PointSize=pixels*(.82+1.33*aSeed.w);
      tint=mix(jade,vec3(.65,.31,1.),aSeed.y)*sin(t*PI)*(.18+level(64.*aSeed.x)*.41);
    }`)
  fog('.45,.68,1.45',3600,.41)
  let from=0,to=0,phase=1,bar=0
  function trigger(){
    from=to;to=(to+1)%4;phase=0;bar=0
  }
  return {trigger,cycles:true,frame(s){
    bar+=s.dt*(.76+s.charge)
    if(phase>=1&&(bar>15||bar>10.4&&(s.beat||s.kick>.53)))trigger()
    phase=Math.min(1,phase+s.dt*.39)
    const v=phase*phase*(3-2*phase)
    u.fromForm.value=from;u.toForm.value=to;u.change.value=v
    orbit(s,10.86+.83*Math.sin(s.time*.26)+1.9*Math.sin(v*Math.PI),.17*Math.sin(.32*s.time),.11*Math.sin(s.time*.51),[0,0,0],.72,.95)
  }}
}
