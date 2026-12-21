import {T} from '../stage.js'
import {mote,skyLight} from './brush.js'

// 双翼跟随肩胛升降。每侧有长飞羽、次级飞羽、覆羽，羽轴与两侧羽枝共享弯曲曲线。
export function windMantle(ctx){
  const wingRoot={value:new T.Matrix4()},stroke={value:0},reach={value:1}
  ctx.points(113600,'#define FAMILY 1\n'+skyLight+mote+`
    uniform mat4 wingRoot;
    uniform float stroke,reach;
    void main(){
      float side=gl_VertexID%2==0?-1.:1.;
      int feather=(gl_VertexID/2)%40;
      float layer=feather<19?0.:feather<32?1.:2.;
      float f=layer==0.?float(feather)/18.:layer==1.?float(feather-19)/12.:float(feather-32)/7.;
      float t=aSeed.x;
      float s=level(16.+15.99*f);
      float w=stroke-1.25*f-.33*side-1.24*t;
      float spread=reach+.053*sin(w);
      float flex=sin(w)*(.21+.44*f)+.55*pull;
      float wind=sin(2.*t+pathTime*2.3+23.*f);
      float index=f*1.571;
      vec3 start=vec3(.63+2.46*f, .33+1.67*sin(index),1.98-.73*f);
      vec3 end=vec3(1.82+5.91*f+.61*sin(4.6*f),.35+4.06*f,-4.92+3.9*f*f);
      end.y+=.52*sin(3.6*f)+.28*sin(29.*f);
      end.z-=1.39*sin(2.87*f);
      vec3 span=end-start;
      vec3 p=start+span*t*(1.-layer*.247);
      p+=vec3(-.38,.52,.16)*sin(PI*t);
      p+=vec3(-.27,.21,.31)*layer;
      p.y+=t*(flex+.22*wind+.39*s);
      p.z+=t*t*.29*wind;
      float barb=aSeed.y*2.-1.;
      float width=(.244-.032*layer)*pow(max(0.,sin(PI*pow(t,1.29))),.71);
      float down=pow(aSeed.z,8.);
      p+=width*barb*normalize(vec3(1.-.5*f,.65,1.55*f+.17));
      p-=normalize(span)*abs(barb)*(.24+.21*t);
      p+=down*vec3(.68*t,.36*wind,-.89*t)*aSeed.w;
      // 折翼时长羽朝身后收，展翼时羽根先起、羽尖最后扬起。
      p.z-=(1.-spread)*p.x*.92;
      p.x*=spread;
      vec2 pivot=vec2(.68,.54);
      float angle=.035+.32*sin(w+.22)-.14*pull-.12*release;
      p.xy=pivot+rot(-angle)*(p.xy-pivot);
      p.x*=side;
      p=(wingRoot*vec4(p,1.)).xyz;
      float rib=bell(12.*barb);
      float silk=sq(sin(t*112.+barb*.7));
      float tip=ramp(.55,1.,t);
      float spark=shine(aSeed.w);
      float hot=(.039+.112*silk+.72*rib+.106*tip+.39*spark);
      hot*=(.58+.33*s+.063*layer+.11*pull)*(.56+.44*abs(wingRoot[2].z));
      hot*=.64+.36*ramp(.12,.79,t);
      vec3 c=mix(vec3(.24,.53,.96),vec3(.89,.96,1.),.18+.63*f+.14*silk);
      c=mix(c,vec3(1.07,.875,.52),.32*tip+.36*rib);
      lightPoint(p,c*hot*(1.-.46*down),1.45+.39*spark+.24*rib);
    }`,{extra:{wingRoot,stroke,reach},seed:782})
  return (matrix,phase,cast,flight)=>{
    wingRoot.value.copy(matrix)
    stroke.value=phase+1.7
    reach.value=(.68+.175*Math.cos(phase+.85)+.17*Math.max(0,matrix.elements[10])+.093*cast.pull+.24*flight.air)*(1.-.186*cast.tall)
  }
}
