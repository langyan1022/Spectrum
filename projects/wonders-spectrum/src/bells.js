import {T,TAU} from './stage.js'
import {pavilion} from './palace.js'
import {glow,flickers,pole} from './spirit.js'

const row=glow+`
  uniform float ringing[64];
  vec4 hang(float id){
    float k=id<9.?0.:id<28.?1.:2.;
    float j=k<.5?id:k<1.5?id-9.:id-28.;
    float n=k<.5?9.:k<1.5?19.:36.;
    float x=15.36*((j+.5)/n-.5);
    float y=k<.5?-.24:k<1.5?2.36:4.22;
    float w=k<.5?1.42:k<1.5?.82:.49;
    return vec4(x,y+.012*sq(x),.053*sq(x)-k*1.94,w);
  }
  float echo(float id){
    vec4 anchor=hang(id);
    float phase=age-.146*abs(anchor.x)-.012*id;
    return ramp(0.,.18,phase)*ramp(3.63,.18,phase);
  }
  float resonance(float id){return ringing[int(id)]+1.18*echo(id);}
  vec3 locate(vec4 anchor,vec3 p,float id){
    float t=resonance(id);
    float a=(.017+.21*t)*sin(time*(4.71+.027*id)+id*2.81);
    p.xy=rot(a)*p.xy;
    p.yz=rot(.082*t*cos(9.*time+id))*p.yz;
    return anchor.xyz+anchor.w*p;
  }
`
function frame(ctx){
  const {col,dot,rand,line,emit}=pavilion(616)
  for(let k=0;k<3;k++){
    const y=[-.24,2.36,4.22][k]
    for(let i=-45;i<45;i++){
      const x=i*.18,X=x+.18
      for(const h of [-.054,.052,.183]){
        line([x,y+.012*x*x+h,.053*x*x-k*1.94],[X,y+.012*X*X+h,.053*X*X-k*1.94],h>0?0:1,.042,108)
      }
    }
  }
  for(const side of [-1,1]){
    col(8.09*side,1.38,-4.44,5.22,.162)
    for(let i=0;i<6;i++){
      line([side*8.09,-3.52+i*1.73,1.46],[side*8.04,-3.43+i*1.73,3.41-i*.76],0,.063,97)
    }
    for(let j=0;j<7700;j++){
      const t=rand(),a=TAU*t*2.4,r=1.24*(1.-t)
      dot(side*(8.14+Math.sin(a)*r),4.29+r*Math.cos(a),1.37+.16*rand(),0)
    }
  }
  emit(ctx,glow+`
    void main(){
      float k=spark(aSeed.w);
      shine(place.xyz,1.26+.92*k,(place.w>.5?jade:amber)*(.15+.35*k+.11*mid));
    }`,{order:4})
}

export function buildWorld(ctx){
  const {u,sky,points,orbit}=ctx
  const ringing=new Float32Array(64),last=new Float32Array(64)
  u.ringing={value:ringing}
  sky(`
    void main(){
      vec2 p=screen(uv);
      float mist=fb(4.*p+.017*time);
      float shafts=fb(vec2((p.x-.22*p.y)*37.,p.y*1.3-time*.081));
      vec3 c=vec3(.012,.005,.013)+vec3(.183,.048,.024)*sq(mist)*halo(p.y,.31);
      c+=vec3(.44,.158,.036)*pow(shafts,4.)*ramp(-.29,.55,p.y);
      c+=vec3(.22,.038,.016)*halo(p.y+.37,.052)*sq(mist);
      rgba=vec4(c,1.);
    }`)
  frame(ctx)
  // 两侧尖角、弧形钟口、篆带和三排枚钉都随钟身绕悬挂点摆动。
  for(const [start,n,count] of [[0,9,20800],[9,19,7600],[28,36,2700]]){
    pole(ctx,count,n,row+`
      void main(){
        float id=float(gl_InstanceID)+${start}.;
        vec4 anchor=hang(id);
        float t=aSeed.y,a=aSeed.x*TAU,k=spark(aSeed.w),e=resonance(id);
        float amp=level(id);
        float shape=.388+.106*t+.102*pow(t,5.);
        float height=1.46+.23*sq(cos(a));
        float z=sin(a)*shape*.68*(1.-.39*sq(cos(a)));
        vec3 p=vec3(shape*cos(a),-.48-height*t,z);
        vec3 gold=vec3(1.21,.537,.105),bronze=vec3(.044,.54,.426);
        float lit=.091+.26*k+.15*amp;
        vec3 hue=bronze;
        if(aSeed.z<.16){
          float h=floor(aSeed.y*4.)/3.;
          p.y=-.48-height*h;
          hue=gold;lit=.29+.23*k;
        }else if(aSeed.z<.25){
          if(aSeed.z<.19){
            p=vec3(.061*cos(a),-.42*t,.061*sin(a));
          }else{
            p=vec3(.139*cos(a)+.11*sign(cos(a)),.081*sin(a)-.241,.052*hash(t*17.));
          }
          hue=gold;lit=.14+.21*k;
        }else if(aSeed.z<.4){
          float r=fract(6.*aSeed.x);
          float x=(floor(6.*aSeed.x)-2.5)*.134;
          float y=floor(3.*aSeed.y);
          p=vec3(x+.039*cos(r*TAU),-.68-y*.16+.04*sin(r*TAU),sign(aSeed.z-.325)*(.31-.61*sq(x)));
          hue=gold;lit=.18+.39*k;
        }else if(t>.73){
          float relief=pow(abs(sin(28.*a+sin(t*41.)*2.24)),9.);
          hue=mix(bronze,gold,relief);lit+=.11*relief;
        }else if(abs(p.x)<.059||abs(p.z)<.034){hue=gold;lit*=1.28;}
        float note=bell((fract(pathTime*.71+id*.216)-t)/.087);
        float blow=echo(id);
        hue=mix(hue,ivory,.46*blow+.23*e*note);
        p+=.028*vec3(sin(a*73.),cos(t*412.),sin(17.*t))*aSeed.w*(1.+e*2.);
        shine(locate(anchor,p,id),1.22+.91*k,hue*lit*(.79+.76*e+.38*note));
      }`,{seed:start+328})
  }
  pole(ctx,1180,64,row+`
    void main(){
      float id=float(gl_InstanceID);
      vec4 anchor=hang(id);
      float t=fract(aSeed.y+.57*pathTime),a=TAU*aSeed.x,e=resonance(id);
      float radius=.52+t*(.26+e);
      vec3 p=vec3(radius*cos(a),-2.01-t*(.29+e)-.18*sq(cos(a)),.76*radius*sin(a));
      float ring=pow(.5+.5*sin(17.*t),14.);
      shine(locate(anchor,p,id),1.38+.74*aSeed.z,mix(jade,ivory,aSeed.z)*e*sq(1.-t)*(.24+.98*ring));
    }`,{seed:711})
  points(77000,row+`
    void main(){
      float id=floor(aSeed.x*64.);
      vec4 anchor=hang(id);
      float t=fract(aSeed.y+.35*pathTime),a=TAU*aSeed.z;
      float e=resonance(id);
      vec3 p=anchor.xyz+vec3(.14*cos(a+.75*pathTime),t*(.58+4.67*e),.14*sin(a));
      shine(p,1.48,mix(amber,jade,aSeed.z)*(.086+.42*e)*sin(PI*t));
    }`)
  flickers(ctx,'vec3(1.17,.47,.094)',4200)
  pole(ctx,2120,9,row+`
    void main(){
      float id=float(gl_InstanceID),t=fract(aSeed.x+.48*pathTime);
      float r=t*2.53,a=TAU*aSeed.y;
      float e=resonance(id);
      vec3 p=hang(id).xyz+vec3(cos(a)*r,-3.94+.051*aSeed.z,sin(a)*r);
      shine(p,1.46,mix(amber,jade,aSeed.z)*(.14+e)*sin(PI*t)*pow(.5+.5*cos(34.*t),7.));
    }`)
  return {cue:1.12,frame(s){
    for(let i=0;i<64;i++){
      const v=u.levels.value[i]
      const onset=Math.max(0,v-last[i])
      ringing[i]=Math.min(1.15,Math.max(.34*v,ringing[i]*Math.exp(-s.dt*2.61)+onset*1.62))
      last[i]=v
    }
    const sweep=T.MathUtils.smoothstep(s.age,.2,2.35)*(1-T.MathUtils.smoothstep(s.age,2.45,5.93))
    orbit(s,16.85-3.84*sweep,.167*Math.sin(.42*s.time)+.25*sweep,-.046+.071*Math.cos(s.time*.31),
      [0,-.1-.77*sweep,0.],.71,1.48)
  }}
}
