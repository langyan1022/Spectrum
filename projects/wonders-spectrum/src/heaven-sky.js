import {T} from './stage.js'
import {cloudVolume} from './tempest.js'
import {glow,pole,flickers} from './spirit.js'
import {passage} from './heaven-flight.js'

export function heavens(ctx){
  ctx.sky(passage+`
    uniform highp sampler3D vapour;
    float mist(vec3 q){return textureLod(vapour,q,0.).r;}
    vec3 firmament(vec2 p,vec2 haloPos){
      float h=p.y,rad=length(p-haloPos);
      float cloud=fb(4.46*p+vec2(.009*time,.025*time));
      float wind=fb(p*vec2(4.65,18.)+.52*cloud-vec2(.019*time,.002*time));
      float band=fb(vec2(25.*p.x+sin(2.7*h)*.68,h*1.79-time*.139));
      vec3 stars=star(p,82.,.4)*.94+star(p,42.,.29)*.53;
      vec3 midnight=vec3(.004,.012,.046)+vec3(.047,.368,.443)*sq(cloud)*halo(h,.32);
      midnight+=vec3(.058,.52,.58)*pow(band,3.1)*ramp(-.03,.33,h);
      midnight+=vec3(.47,.238,.078)*halo(h+.066,.089)*sq(wind);
      midnight+=stars;
      if(sunrise<.002)return midnight;
      vec2 d=p-haloPos;
      float a=atan(d.y,d.x);
      float shafts=field(vec2(a*67.-.096*time,3.2))+.48*field(vec2(a*142.+.16*time,4.5));
      float daylight=halo(h-.06,.173);
      vec3 firm=vec3(.006,.046,.125)+vec3(.126,.342,.481)*(.34+cloud)*daylight;
      firm+=vec3(.319,.164,.042)*daylight*(.26+.91*wind);
      firm+=vec3(.016,.19,.32)*sq(band)*ramp(.13,.52,h);
      firm+=stars*ramp(.034,.49,h);
      vec3 fire=vec3(1.17,.46,.109);
      firm+=fire*halo(rad,.211)*(.73+.55*pow(shafts,3.)*ramp(.061,.37,rad)*(.46+.54*cloud));
      firm+=vec3(1.51,1.02,.49)*(ramp(.063,.061,rad)+halo(rad,.046));
      float cirrus=fb(vec2(p.x*3.+wind*.4-.012*time,h*27.)+.27*cloud);
      firm=mix(firm,vec3(.036,.085,.18)+fire*halo(rad,.29)*1.29,ramp(.47,.81,cirrus)*.72);
      for(int j=0;j<4;j++){
        float i=float(j);
        float q=p.x*(5.2+i*2.1)+1.39*i+.004*cameraPosition.x;
        float m=fb(vec2(q,18.1*i))*1.53+.29*fb(vec2(q*3.,7.69*i));
        float crest=(.28-.018*i)*m*(.46+.62*ramp(.0,.51,abs(p.x)))-.042-.061*i;
        vec3 ridge=vec3(.007,.042,.09)+vec3(.124,.165,.221)*(.28+.42*wind)*(.95-.19*i);
        ridge+=vec3(.53,.21,.062)*halo(p.x,.47)*(.69-.14*i);
        ridge+=fire*halo(crest-h,.011)*(.42-.075*i);
        firm=mix(firm,ridge,ramp(crest+.004,crest-.003,h)*.79);
      }
      return mix(midnight,firm,sunrise);
    }
    void main(){
      vec2 slope=(2.*uv-1.)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec3 ray=transpose(mat3(viewMatrix))*vec3(slope,-1.);
      vec2 p=ray.xy/max(.1,-ray.z);
      vec2 sun=(vec2(0.,36.)-cameraPosition.xy)/(cameraPosition.z+135.);
      vec3 c=firmament(p,sun);
      float gateDistance=cameraPosition.z/max(.03,-ray.z);
      vec2 throat=(cameraPosition.xy+gateDistance*ray.xy)+vec2(0.,.74);
      float gateLight=halo(throat.x,2.69)*halo(throat.y,2.84);
      float ignition=crestLight(.115,.46);
      float gateShine=gateLight*(.043+.21*prelude+1.04*aperture+.88*ignition)*ramp(1.63,.28,journey);
      float base=-3.41+sunrise*2.47;
      float dz=max(.09,cameraPosition.y-base)/max(.0001,-ray.y);
      if(ray.y<0.&&dz<285.){
        vec3 sea=vec3(.0);
        float vis=1.,jitter=hash2(gl_FragCoord.xy);
        float shaft=halo(p.x-sun.x,.291);
        for(int i=0;i<26;i++){
          float t=(float(i)+.57*jitter)/26.;
          float z=dz+t*6.74/-ray.y;
          vec3 pos=cameraPosition+ray*z;
          vec3 q=pos*vec3(.033,.087,.033)-vec3(.008*time,-.009*time,.004*pathTime);
          float f=mist(q),b=mist(q*2.47+.37*f),k=mist(q*7.28+.46*b);
          float rough=(f-.55)*4.67+(b-.51)*1.92+(k-.49)*1.02;
          float bank=ramp(2.,12.,abs(pos.x));
          float density=rough+bank*1.39-2.52+t*6.74;
          float body=ramp(-.34,.64,density);
          if(body<.008)continue;
          float brightness=sat(.39+4.49*(f-mist(q+vec3(-.039,.061,-.041)))-.16*body);
          float rim=sq(1.-body);
          float pool=sat(.42+1.52*(b-.51)+.83*(k-.48));
          vec3 shade=vec3(.005,.019,.059)+vec3(.054,.183,.27)*brightness;
          shade+=sunrise*vec3(.12,.225,.345)*(.33+.57*pool+.9*brightness);
          vec3 silver=mix(vec3(.14,.36,.55),vec3(.51,.73,.94),sunrise);
          vec3 gold=mix(vec3(.84,.38,.117),vec3(1.23,.57,.187),sunrise);
          shade+=silver*(.16+brightness)*(.13+.91*pool)*(.12+1.3*rim);
          shade+=gold*(brightness+.71*rim)*(.1+.65*pool)*(.24+.76*shaft)*(.29+.89*sunrise);
          shade*=ramp(1.21,.27,t)*(.65+.57*k);
          float block=1.-exp(-body*1.52);
          sea+=vis*block*shade;
          vis*=1.-block;
          if(vis<.012)break;
        }
        c=mix(c,sea*(.96+.13*accent+.34*sunrise),ramp(166.,42.,dz));
      }
      float n=fb(p*vec2(4.,6.)+vec2(.09*time,.18*time));
      float streak=field(vec2(p.x*32.-p.y*4.,.16*time));
      c+=vec3(1.44,.72,.19)*gateShine*(.16+1.13*sq(n)+.32*sq(streak));
      c+=vec3(.96,.43,.088)*gateShine*halo(throat.y,.37)*(.18+.81*n);
      c+=vec3(.81,.46,.161)*halo(p.y,.061)*(.27+.72*n)*(.3+.71*sunrise);
      rgba=vec4(c,1.);
    }`,{vapour:{value:cloudVolume()}})
  // 近景云团置于门柱和岛屿之间，镜头穿过云层时仍有视差。
  const clouds=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  clouds.instanceCount=138
  ctx.add(clouds,ctx.material(passage+`
    in vec3 position;out vec2 wind;out float opacity;out float warmth;
    void main(){
      float i=float(gl_InstanceID);
      float z=12.-hash(i+4.41)*152.;
      float x=sign(hash(i+4.96)-.5)*(4.+hash(8.31*i+3.)*48.)+.95*sin(.41*time+i);
      float y=-5.28+hash(i+6.7)*2.13+sunrise*(2.13+hash(i+1.3)*3.75);
      float w=9.7+hash(i+.93)*22.;
      vec3 p=vec3(x,y,z)+vec3(position.x*w,position.y*w*.45,0.);
      gl_Position=project(p);
      wind=position.xy;
      opacity=ramp(1.8,8.,gl_Position.w)*ramp(133.,69.,gl_Position.w);
      warmth=hash(i*3.67);
    }`,passage+`
    in vec2 wind;in float opacity;in float warmth;out vec4 rgba;
    void main(){
      float q=max(0.,1.-4.*dot(wind,wind));
      if(q<.01||opacity<.01)discard;
      float m=fb(wind*vec2(4.14,2.35)+vec2(-time*.042,warmth*29.));
      float f=fb(wind*vec2(9.7,4.)+.62*m+vec2(-time*.031,23.*warmth));
      vec3 c=mix(vec3(.05,.163,.261),vec3(.87,.491,.24),warmth*sunrise)*(.22+.83*f);
      c+=vec3(.22,.33,.46)*sunrise*sq(f);
      rgba=vec4(c,q*ramp(.23,.86,m*.57+f*.43)*.66*opacity);
    }`,{depthTest:true,blending:T.NormalBlending}),ctx.scene,T.Mesh,12)
  flickers(ctx,'mix(ice,amber,aSeed.x)',5320,37)
}

export function gateMist(ctx){
  const veil=ctx.add(new T.PlaneGeometry(2,2),ctx.material(`
    in vec3 position;out vec2 st;
    void main(){st=position.xy;gl_Position=vec4(st,0.,1.);}
  `,passage+`
    in vec2 st;out vec4 rgba;
    void main(){
      vec2 p=st*vec2(ratio,1.);
      float f=fb(p*1.43+vec2(time*.163,-time*.23));
      float n=fb(p*vec2(2.7,4.3)-vec2(-.33,.18)*time+.69*f);
      float k=fb(p*7.52+n*.73+time*.11);
      float a=ramp(.0,.64,curtain*1.67+f*.53+n*.47-.98);
      vec3 c=mix(vec3(.012,.051,.143),vec3(.42,.56,.71),sq(n)*1.32);
      c+=vec3(.82,.47,.26)*sq(f)*k;
      rgba=vec4(c,a);
    }`,{blending:T.NormalBlending}),ctx.scene,T.Mesh,88)
  return veil
}
