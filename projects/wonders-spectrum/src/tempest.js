import {T,random} from './stage.js'

// 三维周期噪声。不同尺度的云团共用一个体积场，采样点随气旋旋转、收缩和抬升。
export function cloudVolume(){
  const side=64,rand=random(73),data=new Uint8Array(side**3)
  const layers=[4,8,16,32].map(size=>{
    const field=Float32Array.from({length:size**3},()=>rand())
    const sample=(x,y,z)=>field[(x%size)+(y%size)*size+(z%size)*size*size]
    const ease=t=>t*t*(3-2*t)
    return (x,y,z)=>{
      x*=size/side;y*=size/side;z*=size/side
      const a=x|0,b=y|0,c=z|0,s=ease(x-a),t=ease(y-b),u=ease(z-c)
      const mix=(p,q,r)=>p+(q-p)*r
      const row=(y,z)=>mix(sample(a,y,z),sample(a+1,y,z),s)
      const slab=z=>mix(row(b,z),row(b+1,z),t)
      return mix(slab(c),slab(c+1),u)
    }
  })
  let n=0
  for(let z=0;z<side;z++)for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    data[n++]=Math.round(255*(.49*layers[0](x,y,z)+.28*layers[1](x,y,z)+.15*layers[2](x,y,z)+.08*layers[3](x,y,z)))
  }
  const map=new T.Data3DTexture(data,side,side,side)
  map.format=T.RedFormat
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export const weather=`
  uniform vec2 tremor;
  uniform float pressure,burst,flash,stroke,epoch,lens,spiral,relief,clockwise;
  float iris(){return .17-.041*pressure+.046*relief;}
  float reach(){return .428-.345*pressure+.18*relief;}
  vec4 viewStorm(vec3 p){
    vec2 q=(p.xy+look.xy*p.z*.062)/max(.023,1.-p.z);
    q=(q+tremor)*lens;
    return vec4(q*2./vec2(ratio,1.),0.,1.);
  }
`

const vapour=weather+`
  uniform highp sampler3D vapour;
  float cloud(vec3 q){return textureLod(vapour,q,0.).r;}
  vec3 skyDome(vec2 p){
    float closing=pressure;
    float eye=reach();
    vec2 sky=vec2(p.x,p.y-iris());
    float h=.426+.036*closing+.184*relief;
    vec2 q=sky*vec2(1.,1./h);
    float r=length(q);
    float haloR=halo(r-.78*eye,.077+eye*.12);
    float toEye=halo(r,.074+.27*eye);
    float cloudGlow=flash+.1*burst;
    vec3 cold=vec3(.34,.64,1.48),lav=vec3(.59,.21,1.04);
    vec3 voidSky=vec3(.008,.020,.059)+vec3(.059,.076,.19)*halo(p.y+.097,.29);
    voidSky+=vec3(.33,.13,.106)*halo(p.y+.119,.088)*(.63+.47*fb(vec2(p.x*4.,14.*p.y)));
    voidSky+=star(p,88.,.31)*.84*ramp(-.096,.126,p.y);
    voidSky+=cold*toEye*(.14+.32*closing+cloudGlow*.14)+lav*haloR*(.061+.18*closing);
    float curtain=fb(vec2((p.x+p.y*.13)*28.+time*.27,p.y*1.2));
    voidSky+=cold*pow(curtain,3.)*halo(p.x,.43)*(.31+cloudGlow*.63);
    if(sky.y<-.32)return voidSky;
    vec3 color=vec3(0.);
    float trans=1.;
    float jitter=hash2(gl_FragCoord.xy);
    float advect=1./(1.21-.48*closing+.21*relief);
    float spark=.022+.09*kick+.14*cloudGlow;
    float corona=.029+.09*closing+.17*cloudGlow;
    for(int i=0;i<52;i++){
      float z=-1.31+(float(i)+.32*jitter)*.051;
      vec2 b=vec2(q.x,z);
      float d=length(b);
      float altitude=sky.y+z*h-.076*(d-eye);
      float inside=d-eye;
      float thickness=.082+.117*ramp(-.03,.57,inside);
      if(abs(altitude)>.276||inside<-.118||d>1.46)continue;
      float angle=1.33*log(.14+d)-spiral-.64*closing;
      vec2 w=rot(angle)*b*advect;
      vec3 cell=vec3(w.x,altitude*1.14,w.y);
      cell*=vec3(1.62,2.42,1.62);
      cell.y+=.29+.043*pathTime;
      float f=cloud(cell);
      float n=cloud(cell*2.47+f*.64+vec3(.12,.1,.18));
      float k=cloud(cell*7.3+n*.47);
      float arm=sin(5.*atan(w.y,w.x)+.98*f+spiral*.37);
      float noise=(f-.5)*.46+(n-.5)*.21+(k-.5)*.113+.054*arm;
      float shell=thickness-abs(altitude)+noise;
      float density=min(shell,inside+.67*noise-.036);
      float mass=ramp(-.026,.116,density)*ramp(1.46,1.14,d);
      if(mass<.004)continue;
      float alpha=1.-exp(-2.23*mass);
      vec3 toSource=vec3(-b.x,-.45-altitude,-b.y)/max(.17,d);
      float cover=cloud(cell+toSource*.106);
      float light=sat(.33+4.62*(f-cover)-mass*.44);
      float scallop=sq(sat(1.-mass*.92+.23*(k-.48)));
      float inner=halo(inside,.069);
      float under=ramp(.102,-.14,altitude);
      float rim=(.06+light*1.17+scallop*.45)*inner;
      float vortex=pow(sat(.5+.5*cos(45.*d-6.*noise+arm*1.31+spiral*5.)),5.);
      float current=level(62.*fract(.5+atan(b.y,b.x)/TAU));
      float belt=pow(sat(1.-abs(n-.487)*13.),4.)*vortex;
      vec3 cloudHue=mix(vec3(.074,.34,.76),vec3(.44,.138,.79),sat(.17+.42*f+.53*b.x));
      vec3 mist=vec3(.003,.006,.014)+vec3(.051,.095,.19)*(.072+.74*light+.18*scallop)*(.74+under)*(.89-.49*closing);
      mist+=cloudHue*(light+.22*scallop)*(.12+.71*under)*(.24+arm*.113+current*.16+spark);
      mist+=cloudHue*pow(sat(3.3*(n-.4)),2.)*(.066+.11*current+cloudGlow*.28)*(.16+under);
      mist+=vec3(.26,.52,.91)*(1.+2.1*corona)*rim*(.33+light+scallop);
      mist+=vec3(.63,.31,1.21)*belt*(.38+current)*(.27+closing+.56*cloudGlow);
      mist+=vec3(.43,.65,1.)*cloudGlow*(.081+.32*light)*(.27+under);
      color+=trans*alpha*mist;
      trans*=1.-alpha;
      if(trans<.024)break;
    }
    color+=trans*voidSky;
    float nebula=fb(rot(spiral+.78*log(.016+r))*q*12.4);
    color*=.56+.8*nebula;
    color+=mix(lav,cold,.54)*haloR*(.031+closing*.058+flash*.072);
    color+=cold*toEye*(.075+closing*.31+flash*.41);
    color+=vec3(.28,.58,.84)*halo(r-eye+.052,.022)*pow(nebula,3.)*1.82;
    color*=1.-.61*pow(closing,3.)*ramp(.07,.29,r);
    float lane=sin(6.*atan(q.y,q.x)+8.6*log(.055+r)-5.7*spiral+2.9*nebula);
    float surgeGlow=pow(sat(1.-abs(lane)*1.2),4.)*halo(r-eye-.18,.29);
    color+=mix(vec3(.14,.42,1.),vec3(.48,.19,1.),nebula)*surgeGlow*sq(nebula)*(.13+.48*closing);
    return mix(voidSky,color,ramp(-.32,-.17,sky.y));
  }
  vec3 lake(vec2 p){
    float depth=abs(p.y+.247);
    vec2 pos=vec2(p.x,1.)/max(.008,depth);
    float ripple=field(pos*vec2(.72,9.)-time*1.7);
    float chop=fb(vec2(p.x*16.,depth*172.-pathTime*3.)+ripple*1.72);
    float x=p.x+(ripple-.5)*(.086+.31*depth);
    float power=pow(max(.0,chop),2.15)*(.31+1.84*ripple);
    float path=halo(x,.023+depth*.36);
    float shock=halo(length(vec2(p.x,depth*2.25))-max(stroke,0.)*.57,.009+.009*chop);
    vec3 c=vec3(.009,.019,.046)+vec3(.046,.126,.24)*power;
    c+=vec3(.24,.56,1.21)*power*(.13+.29*pressure+flash+burst*.63)*halo(x,.47);
    c+=vec3(.45,.78,1.37)*power*path*(.77+1.19*pressure+1.35*flash+1.3*burst);
    c+=vec3(.59,.78,1.12)*shock*(.26+power)*burst;
    c+=vec3(1.,.37,.12)*halo(x,.043)*halo(depth,.098)*power*burst*2.1;
    return c;
  }
  void main(){
    vec2 p=screen(uv)/lens-tremor;
    float horizon=p.y+.247;
    vec3 c=horizon<0.?lake(p):skyDome(p);
    float ridgeFire=flash+.71*burst;
    for(int i=0;i<5;i++){
      float k=float(i);
      float x=abs(p.x+.023*look.x*k);
      float q=p.x*(5.3-.54*k)+63.1*k-.08*k*look.x+time*.005*k;
      float peak=fb(vec2(q,37.+k))+.28*fb(vec2(2.86*q,13.+k));
      float edge=pow(sat((x-.014)*1.22),.79);
      float mountain=-.216-.041*k+.038*peak+(.11+.39*peak+.063*k)*edge;
      float shore=-.267-.051*k-.038*x+.013*fb(vec2(p.x*49.,k))+.011*peak;
      float side=.018+.067*k+.026*field(vec2(k+x*4.,14.));
      mountain-=pow(max(.0,side+.21-x),1.32)*1.32;
      mountain+=.031*(fb(vec2(p.x*47.+k,p.y*14.))-.5);
      if(p.y<mountain&&p.y>shore){
        float rough=fb(vec2(p.x*29.+11.*p.y*sign(p.x),p.y*7.+k));
        float groove=fb(vec2(71.*p.x-23.*p.y*sign(p.x),19.*p.y)+rough);
        float glint=ramp(.41,.83,groove)*rough;
        float rim=halo(mountain-p.y,.006);
        c=mix(vec3(.045,.073,.149),vec3(.002,.005,.014),k*.24)*(.37+rough);
        c+=vec3(.094,.26,.53)*(rim*.29+.21*glint+ridgeFire*(.69*glint+.41*rim));
        c+=vec3(.37,.111,.068)*halo(mountain-p.y,.092)*ramp(3.,0.,k)*(.33+.36*rough);
        c+=ice*halo(p.y-shore,.014)*(.06+.16*burst)*ramp(4.,.4,k);
      }
    }
    float strike=length((p-vec2(0.,-.242))*vec2(.87,1.5));
    c+=mix(ice,vec3(1.65,.51,.104),burst)*halo(strike,.013+.029*burst)*(.26+1.75*burst+.85*flash);
    c+=vec3(.16,.33,.74)*halo(p.x,.036+.056*burst)*halo(p.y+.062,.24)*(.17+pressure*.37+.39*flash+.24*burst);
    rgba=vec4(c,1.);
  }`
export function clouds({sky},power){
  sky(vapour,{...power,vapour:{value:cloudVolume()}})
}
