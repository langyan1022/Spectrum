import {T} from '../stage.js'
import {sculptDragon} from '../../../dragon-phoenix/src/loong.js'
import {palette} from '../../../dragon-phoenix/src/sculpt.js'
import {constellation,orient,skyLight,mote} from './brush.js'

const {sin,cos,exp}=Math
const segments=64

export function dragon(ctx){
  const rig=palette(12),{bones,joint}=rig
  const paint=constellation(ctx,sculptDragon(),rig,138000,2,`
    vec3 hue(){
      if(kind==3.||kind==5.)return vec3(.002,.008,.011);
      if(kind==4.)return vec3(2.96,1.06,.09);
      if(kind==8.)return vec3(1.35,.91,.33);
      if(kind==2.||kind==1.)return mix(vec3(.41,.96,.82),ivory,step(.59,tag));
      if(kind==6.)return mix(vec3(.012,.48,.49),vec3(.26,1.,.74),t);
      return vec3(.028,.59,.59);
    }
  `)
  const rings=Array.from({length:segments+1},()=>new T.Matrix4())
  const transforms=new Float32Array(16*rings.length)
  const point=new T.Vector3(),v=new T.Vector3(),forward=new T.Vector3(),pivot=new T.Vector3()
  const change=new T.Matrix4()
  const extra={rings:{value:transforms}}
  // 光鳞与鬣刺在相邻脊椎之间连续插值，长尾的转弯沿龙首走过的弧线逐段传递。
  ctx.points(244000,'#define FAMILY 3\n'+skyLight+mote+`
    uniform mat4 rings[65];
    void main(){
      float u=1.-pow(1.-aSeed.x,.88);
      float crest=float(gl_VertexID%12==0);
      if(crest>.5)u=(floor(u*58.)+.29*aSeed.y)/58.;
      float frame=u*63.999;
      int i=int(frame);
      float k=fract(frame);
      mat4 basis=rings[i]*(1.-k)+rings[i+1]*k;
      float power=level(32.+u*15.99);
      float angle=aSeed.y*TAU;
      float scale=fract(u*108.+.5*mod(floor(18.*aSeed.y),2.)-.56*sq(2.*fract(18.*aSeed.y)-1.));
      float edge=pow(1.-abs(scale-.6),13.);
      float vein=pow(.5+.5*sin(9.*angle+21.*u-time*2.8),8.);
      angle=mix(angle,PI+.25*(aSeed.z-.5),crest);
      float w=sin(19.*u+angle*2.+time*3.67);
      float drop=pow(aSeed.w,7.);
      float r=.76+.26*pow(aSeed.z,.27)+.12*drop+.038*w+.055*edge;
      r+=crest*(.17+(.91+.29*power)*sq(aSeed.y))+.54*drop*(.34+power*.66);
      vec3 radial=cos(angle)*basis[1].xyz+sin(angle)*basis[2].xyz;
      vec3 p=basis[3].xyz+r*radial-(.61*drop+crest*aSeed.y)*basis[0].xyz;
      float side=abs(dot(normalize(cameraPosition-p),normalize(radial)));
      float heat=bell(5.*sin(5.*u-2.3*pathTime));
      vec3 c=mix(vec3(.014,.46,.52),vec3(.12,.95,.65),vein+.29*edge);
      c=mix(c,ivory,(.83*crest+.13*edge)*step(.48,aSeed.z));
      float e=.18+.43*(1.-side)+.47*power+.61*heat+.54*shine(aSeed.z);
      // 侧转时不能让同一投影下的整段背脊叠成一只亮环。
      float depth=.51+.49*ramp(-9.,3.,p.z);
      float foreshorten=1.-.54*pow(abs(dot(normalize(cameraPosition-p),normalize(basis[0].xyz))),5.);
      lightPoint(p,c*e*depth*foreshorten*(.23+1.19*edge+.34*vein+.48*crest)*(1.05+.31*release)*ramp(1.,.72,u),1.42+.23*edge+.45*heat);
    }`,{extra,seed:785})
  return (cast,s)=>{
    const a=.21+cast.travel*.74,width=13.96-6.75*cast.tall
    const arc=s.path*1.53,voice=ctx.u.voices.value.z
    const length=58.-16.*cast.tall+2.8*sin(arc*.22)
    let theta=a
    for(let j=0;j<=segments;j++){
      const f=j/segments,swim=arc*.96-15.9*f
      const lift=.81+1.09*Math.sin(f*Math.PI)
      const y=3.44+lift*sin(swim)+.86*sin(2*theta+.52)-.96*sin(theta)+.21*voice+.61*f
      const z=-3.78+7.35*sin(theta)+1.12*sin(3.*theta+.5)
      point.set(-width*cos(theta),y+cast.tall*1.43,z)
      const pitch=(15.9*lift*cos(swim)-3.42*cos(Math.PI*f)*sin(swim)-.62)/length
      forward.set(width*sin(theta),0,7.35*cos(theta)+3.36*cos(3.*theta+.5))
      forward.y=1.72*cos(2*theta+.52)-.96*cos(theta)+pitch*forward.length()
      const distance=Math.max(5.6,forward.length())
      forward.normalize()
      orient(rings[j],point,forward,.38*sin(2.92*theta-arc*.41),1)
      const r=(.95+.23*exp(-114*(f-.11)**2))*(1.-.28*f-.72*f**3)+.024
      rings[j].scale(v.set(1,r,r)).toArray(transforms,16*j)
      theta-=length/(segments*distance)
    }
    const root=rings[0]
    point.setFromMatrixPosition(root)
    forward.setFromMatrixColumn(root,0)
    forward.y=.42*forward.y-.08
    forward.normalize()
    orient(bones[0],point,forward,.18*sin(arc),1.69+.15*voice)
    cast.origins[2].set(1.98,.18,0).applyMatrix4(bones[0])
    joint(1,0,pivot.set(.74,.21,0),0,0,.101+.17*voice+.053*sin(arc)+.19*cast.pull)
    for(let j=0;j<4;j++){
      const rear=j>=2,side=j%2?1:-1
      const limb=bones[2+j].copy(rings[rear?36:5])
      const phase=arc*1.06+(j%2)*2.41+(rear?1.68:0)
      const step=sin(phase)
      limb.multiply(change.makeRotationY(side*((rear?-.81:-.31)+.28*step)))
      limb.multiply(change.makeRotationZ((rear?.63:.17)+.29*step-.27*voice))
      limb.multiply(change.makeRotationX(side*(.17*cos(phase)-.16*cast.pull)))
      const size=rear?1.18:1.43
      limb.scale(v.set(size,size,size*side))
    }
    for(const side of [-1,1]){
      const base=side<0?6:9
      for(let j=0;j<3;j++){
        const a=arc*1.7-j*1.08+side*.55
        joint(base+j,j?base+j-1:0,pivot.set([1.79,1.37,.053][j],0,side*[.29,.92,1.079][j]),
          .14*cos(a),.19*sin(a*.81),(.12+.058*j+.088*s.air)*sin(a))
      }
    }
    paint()
  }
}
