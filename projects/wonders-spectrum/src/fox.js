import {T} from './stage.js'
import {glow,pole,flickers} from './spirit.js'
import {foxFur,silkTails,spirit} from './fox-fur.js'
import {foxRig} from './fox-rig.js'
import {foxMotion} from './fox-motion.js'
import {cloudVolume} from './tempest.js'

function moonlit(ctx){
  ctx.sky(`
    uniform highp sampler3D vapour;
    uniform vec2 drift,moon;
    uniform float flight,drive,attackTime;
    uniform mat4 head;
    float density(vec3 p){return textureLod(vapour,p,0.).r;}
    void main(){
      vec2 p=screen(uv),q=p-moon;
      float r=length(q),radius=(.133+.028*flight+.006*charge)*mix(.68,1.,ramp(.46,1.21,ratio));
      float horizon=halo(p.y+.064,.19);
      float wisp=fb(3.8*p+vec2(.018*time-.003*drift.x,.037*time));
      float n=fb(p*vec2(3.,17.)+.38*wisp+vec2(-.026*time,.004*drift.y));
      float eclipse=ramp(-.95,-.064,attackTime)*ramp(2.38,.96,attackTime);
      vec3 c=vec3(.009,.005,.033)+vec3(.069,.079,.284)*sq(wisp)*horizon;
      c+=star(p,74.,.8)*vec3(1.,.84,.86)*1.1;
      c+=vec3(.63,.086,.095)*halo(r,radius)*(.29+.71*wisp)*(1.-.74*eclipse);
      c+=vec3(.46,.093,.056)*halo(r-radius,.057)*(.34+drive*.39);
      float dust=fb(q*24.+vec2(2.1,4.3));
      float veil=ramp(.82,.38,n);
      c+=mix(vec3(1.5,.224,.119),vec3(1.45,.651,.388),dust)*ramp(radius+.001,radius-.001,r)
        *(.27+.84*dust)*(.39+.61*veil);
      float shadow=length(q+vec2(1.,-.18)*sign(.52-attackTime)*(1.-eclipse)*radius*2.3);
      c*=mix(1.,.072,ramp(radius+.008,radius-.026,shadow)*ramp(radius+.016,radius-.003,r));
      c+=vec3(1.26,.47,.11)*halo(r-radius,.0018)*n*(.47+1.76*eclipse);
      c+=vec3(1.19,.36,.052)*eclipse*halo(r-radius,.012)*pow(fb(q*36.-.25*time),2.);
      c+=vec3(.39,.081,.168)*pow(n,3.)*halo(p.y-.124,.21);
      for(int i=0;i<4;i++){
        float k=float(i),x=p.x*(4.+k)-.005*drift.x*k+.21*look.x;
        float h=.221*fb(vec2(x+1.8*k,8.15*k))-.127-.043*k-.068*flight;
        vec3 hill=vec3(.017,.012,.066)+vec3(.28,.067,.092)*halo(p.y-h,.019)*(.37+n);
        c=mix(c,hill,ramp(h+.005,h-.014,p.y)*.78);
      }
      float y=p.y+.082+.061*flight;
      if(y<.163){
        vec3 cumulus=vec3(0.);
        float vis=1.;
        for(int i=0;i<20;i++){
          float k=float(i),z=.7+.17*(k+hash2(gl_FragCoord.xy));
          vec3 v=vec3(p.x*z,y*z+.257,z*.42)-vec3(.032*drift.x,.02*time,.024*drift.y);
          float m=density(v),b=density(2.42*v+.37*m),f=density(6.1*v+.31*b);
          float h=abs(y*z+.44)-.146*abs(p.x)*z;
          float a=ramp(.0,.29,.058-h+(m-.42)*.72+.35*(b-.46)+.177*(f-.48));
          if(a<.02)continue;
          float light=sat(.34+4.3*(m-density(v+vec3(.0,.06,.051))));
          vec3 col=mix(vec3(.012,.007,.054),vec3(.152,.121,.372),light);
          col+=vec3(1.09,.28,.113)*sq(1.-a)*halo(p.x-moon.x,.37)*(.36+.12*drive+.53*light);
          col+=vec3(.71,.122,.029)*halo(p.y+.16,.026)*sq(light)*(.62+.3*eclipse);
          cumulus+=vis*a*col;
          vis*=1.-a;
          if(vis<.024)break;
        }
        c=c*vis+cumulus*.86;
      }
      vec4 fp=project((head*vec4(-.34,.142,0.,1.)).xyz);
      vec2 relative=p*fp.w-.5*fp.xy*vec2(ratio,1.);
      float shade=mix(.71,.091,halo(r,radius*1.65));
      c*=mix(shade,1.,ramp(.47,1.53,length(relative)/look.z));
      rgba=vec4(c,1.);
    }`,{vapour:{value:cloudVolume()}})
}

function cloudSteps(ctx){
  ctx.points(57700,glow+`
    uniform vec2 drift;
    uniform float drive;
    void main(){
      vec2 a=vec2(34.,26.);
      vec2 xz=mod(aSeed.xy*a+drift,a)-vec2(17.,19.);
      float h=field((aSeed.xy*26.+time*.09)*4.);
      float f=level(63.*aSeed.x);
      float fire=pow(aSeed.z,5.);
      vec3 p=vec3(xz.x,-.19+.14*h+.39*fire*h+.14*f,xz.y);
      float e=.067+.78*pow(aSeed.w,8.);
      float fade=ramp(17.,9.,abs(p.x))*ramp(-19.,-6.,p.z)*ramp(7.,3.,p.z);
      vec3 c=mix(vec3(.76,.046,.16),vec3(1.22,.48,.149),fire);
      shine(p,1.1+1.45*aSeed.z,c*e*fade*(.43+.69*f+.24*drive));
    }`)
  pole(ctx,2360,12,spirit+`
    uniform vec4 prints[12];
    void main(){
      vec4 mark=prints[gl_InstanceID];
      float t=sat(mark.w*(.97+.64*aSeed.x));
      float a=TAU*aSeed.y;
      float r=.12+2.17*t*(.65+.72*aSeed.x);
      bool spray=aSeed.w>.33;
      float y=spray?4.1*t*(1.-t)*aSeed.z:.01+.036*aSeed.z;
      vec3 p=mark.xyz+vec3(r*cos(a),y,r*sin(a));
      p.x+=direction*sq(t)*(1.7+2.*aSeed.z);
      float light=sq(1.-t)*ramp(0.,.041,t)*(.59+.74*drive+.39*flight);
      shine(p,1.23+2.1*aSeed.z,mix(scarlet,gold,aSeed.y)*light*(spray?.48:.91));
    }`)
  pole(ctx,3280,4,spirit+`
    void main(){
      float a=aSeed.x*TAU+.41*time;
      float r=.083+1.82*sq(aSeed.y);
      vec3 foot=texelFetch(skeleton,ivec2(29,6+gl_InstanceID*3),0).xyz;
      float lift=field(vec2(sin(a),cos(a))*1.8+time*.3);
      float f=pow(aSeed.z,4.);
      float height=.046*lift+r*.16*lift+sin(time+5.*aSeed.w)*.041;
      vec3 p=vec3(foot.x+r*cos(a),height-.066,foot.z+r*sin(a));
      float fade=ramp(1.7,.08,r)*ramp(.53,.09,foot.y);
      vec3 c=mix(petal,gold,sq(lift));
      shine(p,1.23+1.36*f,c*fade*(.032+.32*f)*(.74+drive+.41*lift));
    }`)
  flickers(ctx,'mix(vec3(1.,.05,.15),ivory,aSeed.x)',4570)
}

export function buildWorld(ctx){
  const {u}=ctx
  for(const key of ['run','flight','attackTime','drive','direction'])u[key]={value:0}
  const drift=new T.Vector2(),moon=new T.Vector2(-.33,.202),bands=new Float32Array(9)
  u.drift={value:drift};u.moon={value:moon};u.bands={value:bands}
  const motion=foxMotion(ctx),articulate=foxRig(ctx)
  moonlit(ctx)
  cloudSteps(ctx)
  silkTails(ctx)
  foxFur(ctx)
  return {timeline:true,trigger:motion.trigger,frame(s,a,dt){
    const v=motion.update(s,a,dt)
    const d=Math.cos(v.angle)
    drift.x+=s.dt*7.96*v.speed*d
    drift.y-=s.dt*7.96*v.speed*Math.sin(v.angle)
    moon.x+=(-d*Math.min(.395,.247*s.aspect)-moon.x)*(-Math.expm1(-dt*2.1))
    moon.y=.219+.021*Math.cos(.19*v.clock)-.026*v.arc+.043*(1-Math.min(1,s.aspect))
    for(let i=0;i<9;i++){
      let sum=0
      for(let k=Math.floor(64*i/9);k<Math.floor(64*(i+1)/9);k++)sum+=u.levels.value[k]
      bands[i]=sum/(i===8?8:7)
    }
    v.bands=bands
    u.drive.value=v.thrust
    u.run.value=v.run
    u.flight.value=v.arc
    u.attackTime.value=v.phase
    u.direction.value=d
    articulate(s,v)
  }}
}
