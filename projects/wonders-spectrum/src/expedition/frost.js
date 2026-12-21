import {T,v,random,surface,score,point,TAU} from './space.js'
import {kit,iron,silver,graphite,lamp} from './industry.js'
import {reactor} from './power.js'
const {sin,cos}=Math

export function frost(ctx){
  const rand=random(328),skyline=kit(ctx,ctx.scene),{box,rod}=skyline
  const core=reactor(ctx)
  core.root.scale.setScalar(.373)
  ctx.u.dim.value=.38
  skyline.u.winter.value=1
  skyline.u.intensity.value=.197
  ctx.u.overcast.value=1
  ctx.u.warp.value=.04
  for(let j=0;j<236;j++){
    const x=(rand()-.5)*49,z=-5.7-21*rand(),h=1.63+rand()**1.73*8.6,w=.4+rand()*1.56
    if(Math.abs(x)<4.13)continue
    const lean=.35*(rand()-.5)
    const color=rand()>.44?iron:graphite
    box(x,-3.75+h/2,z,w,h,w,color,lean)
    box(x-h*.49*sin(lean),-3.75+h*.982,z,w*1.07,.24,w*1.07,silver,lean)
    for(let k=0;k<14;k++){
      const y=(rand()-.5)*h
      box(x-y*sin(lean),-3.75+h/2+y*cos(lean),z+w*.511,w*(.14+.77*rand()),.046,.064,
        rand()>.86?lamp:iron,lean,j)
    }
    if(j%4===1)rod(v(x,-3.75+h*.71,z),v(x,h-1.48,z),.039,silver)
  }
  skyline.flush()
  const plane=new T.PlaneGeometry(75,55,288,224)
  plane.rotateX(-Math.PI/2)
  const iceMat=ctx.material(score+`
    in vec3 position;
    out vec3 world;
    void main(){
      vec3 p=position;
      float d=length(p.xz);
      float r=field(p.xz*.43);
      float ridge=ramp(2.6,6.4,abs(p.x))*(.26+1.19*r)*ramp(12.,.8,p.z);
      p.y=-3.63+ridge+.11*field(p.xz*4.16)+1.64*burst*bell((d-4.76)*.79)*r;
      world=p;gl_Position=project(p);
    }`,score+`
    in vec3 world;out vec4 rgba;
    void main(){
      vec2 p=world.xz;
      float frost=fb(p*1.89);
      vec2 f=p*.73+vec2(frost,field(p*4.))*.13;
      float a=4.,b=4.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
        vec2 g=vec2(x,y),id=g+floor(f);
        vec2 s=g+.84*vec2(hash2(id),hash2(id+4.))-fract(f);
        float h=dot(s,s);b=min(b,max(a,h));a=min(a,h);
      }
      float line=exp(-38.*(b-a));
      float scale=level((atan(p.y,p.x)/TAU+.5)*64.);
      float heat=bell(3.3*sin(length(p)*.67+travel*2.04));
      vec3 c=mix(vec3(.009,.027,.053),vec3(.173,.298,.376),frost);
      c+=ice*line*(.126+.71*heat+.6*scale+1.79*burst);
      c+=vec3(.024,.36,.86)*bell(p.x*.47)*(frost+.26*scale)*(.19+.7*burst);
      c+=vec3(.28,.42,.49)*ramp(-3.27,-2.14,world.y)*(.4+frost);
      rgba=vec4(c,1.);
    }`,surface)
  ctx.add(plane,iceMat,ctx.scene,T.Mesh,0)
  ctx.points(49800,point+`
    void main(){
      float t=fract(aSeed.y-time*.139-.088*jetSpeed);
      vec3 p=vec3((fract(aSeed.x+.068*time+.051*jetSpeed)-.5)*44.,19.*t-6.4,38.*aSeed.z-23.);
      float wind=sin(p.z*5.+p.y*.6+travel);
      p.x+=wind*1.68;
      vec3 c=mix(ice,vec3(.84,.91,1.),aSeed.w);
      emit(p,c*pow(aSeed.w,2.)*(.2+.73*air+.14*burst),.92+2.65*aSeed.z*sq(aSeed.w));
    }`,{seed:948})
  ctx.points(73000,point+`
    void main(){
      float a=TAU*aSeed.x,t=fract(aSeed.z+.32*travel);
      float r=2.53+pow(t,.7)*(2.+4.8*burst)*aSeed.y;
      vec3 p=vec3(cos(a)*r,-3.53+(1.5+8.52*burst)*4.*t*(1.-t)*sq(aSeed.w),sin(a)*r);
      emit(p,mix(ice,vec3(.74,1.,1.),t)*(.16+.37*burst)*sin(t*PI),1.33+2.61*sq(aSeed.w));
    }`,{seed:710})
  const icebergs=new T.InstancedBufferGeometry(),base=new T.DodecahedronGeometry(1)
  icebergs.setAttribute('position',base.getAttribute('position'))
  icebergs.instanceCount=2028
  ctx.add(icebergs,ctx.material(score+`
    in vec3 position;out vec3 P;out float key;
    void main(){
      float i=float(gl_InstanceID);
      float a=TAU*hash(i+.1),seed=hash(i+.8);
      key=hash(i+1.1);
      float t=fract(.32*travel+seed);
      float r=3.+(3.+4.*t*burst)*key;
      vec3 p=position*vec3(.38,.76,.41)*(.036+.523*pow(seed,5.));
      p.xy=rot(seed*33.+burst*t*5.)*p.xy;
      p.yz=rot(11.*key+t*burst*9.)*p.yz;
      p+=vec3(r*cos(a),-3.48+hash(i+.36)*(.6+6.7*burst*t*(1.-t)*4.),r*sin(a));
      P=p;gl_Position=project(p);
    }`,score+`
    in vec3 P;in float key;out vec4 rgba;
    void main(){
      vec3 n=normalize(cross(dFdx(P),dFdy(P)));
      float d=dot(n,normalize(vec3(.14,.94,.43)));
      rgba=vec4(mix(vec3(.055,.159,.21),vec3(.66,.861,1.),sat(d))*(.33+.63*key),1.);
    }`,surface),ctx.scene,T.Mesh,1)
  ctx.u.sunpos.value.set(-.26,.216)
  ctx.u.sunlight.value.set(-.53,.76,.27).normalize()
  return ({s,focus,power,t,portrait})=>{
    core.root.position.y=-4.51+1.11*power-.41*focus+.039*s.kick
    core.root.rotation.y=.086*s.path+.124*power
    core.run(s,focus,power)
    ctx.u.flare.value=.87+.26*s.mid
    ctx.u.band.value=.36
    return {d:13.3-1.3*focus+2.6*power,pitch:.253-.19*power,yaw:.19*Math.sin(s.path*.2),
      target:[0,-.43+1.03*power,0],fit:1.09,drag:.38}
  }
}
