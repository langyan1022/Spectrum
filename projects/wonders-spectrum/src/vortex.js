import {T} from './stage.js'
import {cloudVolume} from './tempest.js'
import {glow,filaments,pole} from './spirit.js'

const vortex=`
  uniform float spin,dive,boom,still;
  vec2 core(float h){
    return vec2(1.24*sin(4.94*h+time*.49)+.77*h-.11,.67*cos(5.7*h-.4*time))*(1.-dive);
  }
  float edge(float h){
    float collar=.66+4.17*pow(h,2.93)+.56*exp(-h*19.);
    return collar*(1.+.14*bass+.09*sin(h*14.-2.*spin))+dive*1.26+boom*(1.+3.18*h);
  }
  vec3 whirl(float h,float a,float r){
    return vec3(core(h).x+cos(a)*r,h*11.44-5.3,core(h).y+sin(a)*r);
  }
  vec3 fire(float f){
    return mix(vec3(1.29,.146,.024),vec3(1.42,.78,.142),f);
  }
`
function vault(ctx){
  ctx.sky(vortex+`
    uniform highp sampler3D vapour;
    float gas(vec3 q){return textureLod(vapour,q,0.).r;}
    void main(){
      vec2 p=screen(uv);
      vec2 k=(uv*2.-1.)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec3 ray=normalize(transpose(mat3(viewMatrix))*vec3(k,-1.));
      float r=length(p);
      float flash=.44*kick+.22*attack+boom;
      float n=fb(vec2(4.*ray.x,ray.y*12.)+time*.03);
      vec3 c=vec3(.014,.004,.021)+vec3(.153,.048,.107)*pow(n,2.);
      c+=vec3(1.13,.187,.045)*halo(ray.y+.13,.067)*(.19+.78*n)*(.64+.42*flash);
      c+=vec3(.071,.097,.37)*halo(ray.y-.29,.27)*n;
      if(ray.y<-.15-n*.093)c*=.28;
      c=mix(c,star(p,73.,.06)*.55+vec3(.009,.012,.046)+fire(.32)*halo(r,.087)*boom,dive);
      vec3 light=vec3(0.);
      float through=1.;
      float jitter=hash2(gl_FragCoord.xy);
      for(int i=0;i<42;i++){
        float d=.35+(.59-.31*dive)*(float(i)+.74*jitter);
        vec3 pt=cameraPosition+ray*d;
        float h=sat((pt.y+5.3)/11.44);
        vec2 q=pt.xz-core(h);
        float len=length(q),wall=edge(h);
        float canopy=pt.y-5.63+.081*len;
        float dist=min(abs(len-wall)*.82,abs(canopy));
        float bank=1.-ramp(8.,17.,len);
        if(dist>2.49||bank<.002||pt.y< -5.51)continue;
        float angle=spin*.39-1.73*log(.71+len)-2.2*h;
        vec3 w=vec3(rot(angle)*q,pt.y+.26*spin)*vec3(.077,.077,.13);
        float f=gas(w),m=gas(2.54*w+.49*f),s=gas(6.9*w+.27*m);
        float shape=.66-dist+(f-.5)*2.72+(m-.51)*1.63+(s-.5)*.96;
        float mass=ramp(-.3,.67,shape)*bank*mix(1.,ramp(.7,3.8,len),dive);
        if(mass<.003)continue;
        float lit=sat(.33+4.2*(f-gas(w+vec3(.055,-.067,-.082)))-.29*mass);
        float rim=sq(1.-mass);
        float filament=sq(sat(1.-abs(2.*m-1.)*5.5))*sat(f-.24);
        float up=ramp(.25,.97,h);
        vec3 hot=mix(vec3(1.21,.224,.039),vec3(.321,.172,.74),up);
        vec3 col=vec3(.013,.006,.023)+vec3(.14,.062,.127)*lit;
        col+=hot*(lit+.44*rim)*(.154+.28*flash+.36*filament);
        col+=vec3(.62,.47,1.06)*up*rim*(.16+flash)*(.33+lit);
        col+=fire(.7)*boom*(.57*lit+.46*rim);
        float alpha=1.-exp(-1.47*mass);
        light+=alpha*through*col;
        through*=1.-alpha;
        if(through<.024)break;
      }
      float seed=.019+.078*boom;
      vec3 heart=vec3(.26,.61,1.38)*halo(r,seed*2.)+ivory*2.1*halo(r,seed*.42);
      heart+=vec3(.35,.62,1.26)*halo(p.y,.0016)*halo(p.x,.111);
      rgba=vec4(light*(1.-.79*still)+c*through+fire(.51)*halo(r,.17)*.29*boom+heart*dive*dive,1.);
    }`,{vapour:{value:cloudVolume()}})
}

function bolts(ctx){
  filaments(ctx,42*168,vortex+`
    void main(){
      float id=floor(float(gl_VertexID)/336.);
      float index=mod(float(gl_VertexID),336.);
      float t=(floor(index*.5)+mod(index,2.))/168.;
      float s=hash(id*68.),tick=time*2.44+6.9*s;
      float chance=hash(id+floor(tick)*48.);
      float visible=ramp(.16,.018,fract(tick))*(.04+.87*kick+.62*attack)*ramp(.38,.72,chance)+boom;
      vec2 q=vec2(t,id+floor(tick));
      float split=fb(q*vec2(19.,5.))-.5;
      float h=mix(1.,.032,t);
      float a=TAU*s-spin+3.64*t+split*.68;
      float r=edge(h)+split+.36;
      if(id>18.){
        h=.917-t*.93+.11*split;
        r=mix(3.76,6.4,t)+2.3*split;
        a=TAU*s-spin*.067+.41*split;
      }
      vec3 p=whirl(h,a,r);
      p.x+=.44*(field(q*163.)-.5);
      gl_Position=project(p);
      tint=mix(vec3(.52,.44,1.72),vec3(1.38,.56,.19),chance)*visible*(1.-.94*still)*ramp(0.,.11,t);
    }`,12)
}

export function buildWorld(ctx){
  const {u,camera,points}=ctx
  for(const key of ['spin','dive','boom','still'])u[key]={value:0}
  vault(ctx);bolts(ctx)
  points(265000,glow+vortex+`
    void main(){
      float h=fract(aSeed.x+.052*spin),q=aSeed.w;
      float lane=floor(aSeed.y*195.);
      float k=hash(lane),f=level(floor(k*64.));
      float phase=TAU*k-spin*(1.13+.16*k)+h*11.4+sin(h*17.+lane+time)*.34;
      float dust=pow(q,8.);
      float radius=edge(h)*(.63+.43*aSeed.z)+dust*(.53+.74*f+.84*boom)+.21*sin(phase*3.-h*18.);
      vec3 p=whirl(h,phase,radius);
      float strand=pow(.5+.5*cos(6.*phase-63.*h),6.);
      float flash=spark(q);
      vec3 hue=mix(fire(k),vec3(.35,.24,1.31),ramp(.72,1.,h)*.79);
      hue=mix(hue,ivory,.57*strand+.27*flash);
      float light=(.033+.11*flash+.19*strand+.15*dust)*(.56+.69*f+.42*kick);
      shine(p,1.23+1.36*flash+.91*dust,hue*light*(1.-.93*still)*ramp(1.,.891,h)*ramp(.91,3.,length(p-cameraPosition)));
    }`)
  points(85600,glow+vortex+`
    void main(){
      float h=aSeed.x;
      float a=TAU*floor(7.*aSeed.y)/7.+5.6*log(.07+h)+aSeed.z*.39-spin;
      float r=1.84+1.14*h+.49*aSeed.w;
      vec3 p=vec3(r*cos(a),1.74+29.*h,r*sin(a));
      float k=spark(aSeed.w);
      shine(p,1.06+1.32*k,mix(ice,vec3(.52,.217,1.26),aSeed.z)*(.11+.46*k)*sq(dive)*sin(PI*h));
    }`,{seed:457})
  points(174000,glow+vortex+`
    void main(){
      float f=level(63.*aSeed.y);
      float t=fract(aSeed.x-.054*spin);
      float r=1.26+12.*t;
      bool upper=aSeed.z>.46;
      float a=aSeed.y*TAU-spin*.77+2.89*log(r)-.36*f;
      float fold=pow(.5+.5*cos(aSeed.y*TAU*9.),4.);
      vec3 p=whirl(upper?1.:.0,a,r);
      p.y+=upper?(-.123*r+sin(3.*a+spin)*.51+.76*aSeed.w):(.12+.83*sq(aSeed.w)+.37*f+.21*sin(2.*a+time));
      float k=spark(aSeed.w);
      vec3 hue=upper?mix(vec3(.27,.18,.99),vec3(1.36,.38,.16),aSeed.w):fire(sq(sat(f)));
      shine(p,1.16+1.57*k,hue*(.029+.13*k+.29*fold)*sin(PI*t)*(.51+f+boom)*(1.-.93*still));
    }`,{seed:231})
  pole(ctx,67,833,glow+vortex+`
    void main(){
      float i=float(gl_InstanceID);
      float t=fract(hash(i)+spin*.044);
      float a=6.28*hash(i*3.1)+8.*t-spin;
      float b=hash(.39*i);
      vec3 p=whirl(t,a,1.23+edge(t)+b*4.48);
      vec3 shard=aSeed.xyz-.5;
      shard*=vec3(.41,.21,.16)*(.31+sq(b));
      shard.xy=rot(5.*spin+i)*shard.xy;
      shine(p+shard,1.21,fire(hash(i*9.3))*(.11+.49*pow(aSeed.w,4.))*sin(PI*t)*(1.-still));
    }`)
  points(70200,glow+vortex+`
    void main(){
      float t=sat((age-2.58-.47*aSeed.w)*.48);
      float a=TAU*aSeed.y;
      float y=aSeed.x*2.-1.,r=sqrt(1.-y*y);
      vec3 p=vec3(r*sin(a),y,r*cos(a))*(.51+22.*t*(.43+aSeed.z));
      p.y+=3.;
      shine(p,1.79+1.7*aSeed.z,mix(ice,amber,aSeed.z)*ramp(.0,.086,t)*sq(1.-t)*(.105+.35*aSeed.w));
    }`)
  const lookAt=new T.Vector3()
  return {cue:2.79,frame(s){
    const step=(a,b)=>T.MathUtils.smoothstep(s.age,a,b)
    const dive=step(.03,1.76)*(1-step(3.16,5.81))
    const still=step(1.53,2.03)*(1-step(2.53,2.82))
    const boom=step(2.57,2.81)*(1-step(2.86,4.62))
    u.spin.value+=s.dt*(.79+.58*s.mid+.62*s.kick+.79*boom)*(1.-.925*still)
    u.dive.value=dive;u.still.value=still;u.boom.value=boom
    const look=u.look.value
    const radius=(1.-dive)*(16.24-.65*s.bass)*Math.max(1,.844/Math.max(.39,s.aspect))
    const a=.28*Math.sin(.39*s.time)+.63*dive+look.x
    camera.position.set(radius*Math.sin(a),-1.59+1.54*dive+look.y*(1.-dive)*5.,radius*Math.cos(a))
    lookAt.set(0,7.36*dive,-.1)
    camera.lookAt(lookAt)
    camera.rotateZ(.43*dive+.053*boom*Math.sin(17.*s.time))
    camera.fov=49+19*dive+6*boom
    camera.updateMatrixWorld()
  }}
}
