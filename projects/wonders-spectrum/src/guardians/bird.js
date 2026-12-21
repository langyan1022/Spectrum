import {T} from '../stage.js'
import {sculptPhoenix,tailStart,tailJoints,segment} from '../../../dragon-phoenix/src/plumage.js'
import {palette} from '../../../dragon-phoenix/src/sculpt.js'
import {constellation,orient} from './brush.js'

const {sin,cos}=Math
export function bird(ctx){
  const rig=palette(9+tailJoints),{bones,joint}=rig
  const paint=constellation(ctx,sculptPhoenix(),rig,157000,3,`
    vec3 hue(){
      if(kind==5.||kind==3.)return vec3(.03,.001,.001);
      if(kind==4.||kind==2.)return vec3(2.,1.48,.44);
      if(kind==1.||kind==8.||kind==11.||kind==16.)return mix(vec3(1.,.12,.013),vec3(1.4,.84,.29),t);
      vec3 flare=mix(vec3(.89,.017,.037),vec3(1.38,.34,.035),tag);
      return mix(flare,vec3(1.33,.64,.19),.58*power*sq(t));
    }
  `)
  const point=new T.Vector3(),dir=new T.Vector3(),pivot=new T.Vector3()
  let beat=0
  return (cast,s)=>{
    const a=.43+.79*cast.travel+.29*sin(.71*cast.travel),span=11.-4.84*cast.tall
    const power=ctx.u.voices.value.w
    beat+=s.dt*(2.8+1.89*power+1.12*s.air+.89*s.kick+1.61*cast.release)
    const wind=beat*.72,glide=(.5+.46*cos(2.*a))*(1-.66*cast.release)
    const bank=.41*sin(a-.7)+.31*cos(a*2.)-.13*cast.pull
    point.set(span*cos(a),7.42-1.02*sin(a)+.42*sin(2.*a)-.64*cos(2.*a)+.21*sin(beat)+3.82*cast.tall,
      -6.15+3.44*sin(a)-.81*cos(2.*a))
    dir.set(-span*sin(a),-.92*cos(a)+.84*cos(2.*a)+1.28*sin(2.*a),3.44*cos(a)+1.62*sin(2.*a))
    orient(bones[0],point,dir,bank,1.48-.15*sin(a)+.061*power)
    cast.origins[3].copy(point)
    joint(1,0,pivot.set(.612,-.217,0),-.38*bank,.17*sin(.6*wind),.112*sin(beat-.31)-.19*cast.pull)
    joint(8+tailJoints,1,pivot.set(1.276,-.516,0),0,0,.28*power)
    // 肩部发力，肘和腕相继折叠，长羽靠各自关节延迟跟随。
    for(const side of [-1,1]){
      const first=side<0?2:5
      const w=beat+.19*sin(beat-.61)+side*(.087+.21*bank)
      const flap=1.06-.82*glide+.16*power-.12*side*bank
      const stroke=.24+flap*(.75*sin(w)+.113*sin(2*w))+.14*cast.pull+.11*side*bank
      const fold=(.5+.5*cos(w-.34))*(1-.71*glide)
      joint(first,0,pivot.set(.24,.015,side*.235),side*stroke,.091*side*sin(w-.67),-.065*sin(w))
      joint(first+1,first,pivot.set(-.06,-.17,1.361*side),side*(.274*sin(w-1.528)-.106)*flap,
        -side*(.11+.49*fold),.14*cos(w))
      joint(first+2,first+1,pivot.set(.261,-.176,side*2.366),side*(.404*sin(w-2.11)+.147)*flap,
        side*(.114+.284*fold),-.167*sin(w-1.57))
    }
    for(let i=0;i<tailJoints;i++){
      const f=i/(tailJoints-1),w=wind-5.57*f
      joint(8+i,i?7+i:0,pivot.set(tailStart-i*segment,.18,0),.117*cos(w+.41),
        .104*sin(w*.92+.32)+.163*bank*(1-.56*f),(.147+.066*power)*sin(w)+.039*sin(w*1.62))
    }
    paint()
  }
}
