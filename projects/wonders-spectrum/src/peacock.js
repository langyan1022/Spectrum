import {TAU} from './stage.js'
import {sculpt} from './sculpt.js'
import {glow,flickers,pole} from './spirit.js'
import {plumeMotion} from './plume-motion.js'

const motion=`
  uniform float spread,lift,bloomAge,display,beatLift;
`
const plumage=glow+motion+`
  uniform float iris[64],glints[64];
  float opening(float side,float row){
    float recoil=.047*sin(13.*bloomAge-abs(side)*1.56-row*.33)*bell((bloomAge-.14)/.39);
    float bloom=sat(display+recoil-.095*bell((bloomAge+.17)/.134)*abs(side));
    return mix(spread,1.,bloom)+.007*sin(pathTime*1.63+row*.72+side);
  }
  vec3 fan(float side,float row,float t,float across,float loud,float extent){
    float rise=max(lift,display);
    float a=side*(1.533+.015*row)*extent;
    float gust=sin(5.*side-pathTime*1.56+row*.72);
    a+=.021*gust*t+.014*sin(t*4.+side*10.+time)*t;
    float span=8.52-1.17*row+(.53-.053*row)*loud+.114*gust+.116*beatLift;
    float edge=sq(side),fold=1.-rise;
    span+=fold*1.47;
    float arch=.12*(1.-t)+sin(3.29*t)*(.48+.16*gust+.075*row);
    float train=arch+.076*row*t+(-.81-1.46*side-.18*edge)*t*t-.31*side*sin(PI*t);
    float depth=mix(train,(-1.15+.36*row+.28*gust+.47*cos(side*3.4))*t*t,rise);
    vec3 p=vec3(sin(a)*span*t,cos(a)*span*t,depth);
    float twist=fold*(1.51+.39*side+.05*gust);
    p.xy+=vec2(cos(a),-sin(a))*across*cos(twist);
    p.z+=across*sin(twist);
    p.z+=.155*sin(4.*t+side*6.+time)*t;
    float lean=fold*(1.564+.038*sin(pathTime*1.2-3.*t)+.009*row);
    p.yz=rot(-lean)*p.yz;
    p.y-=3.36+.28*edge*t*t*rise;
    p.z-=.5-.51*fold*(1.-t);
    p.x+=(.165*sin(pathTime*.86)+.62*fold*sin(4.95*t-pathTime*.74))*t;
    return p;
  }
`

function bird(ctx){
  const {form,oval,dot,rand,emit}=sculpt(830)
  form(0,37700,[[0,-3.06,-1.95,.079],[0,-3.01,-1.12,.36,.33],[0,-2.99,-.13,.73,.72],
    [0,-2.94,.52,.86,.96],[0,-2.55,1.14,.78,.83],[.01,-1.9,1.35,.456,.415],
    [.136,-1.14,1.42,.267],[.052,-.53,1.48,.206],[-.22,-.1,1.55,.228],[-.26,.19,1.56,.09]],.047)
  oval(1,5600,-.31,.12,1.58,.394,.305,.312,.14)
  form(2,1250,[[-.58,.19,1.62,.108],[-.74,.13,1.64,.074],[-.99,.036,1.64,.008]])
  for(const side of [-1,1]){
    oval(3,260,-.43,.19,1.58+.281*side,.137,.043,.021,.24)
    oval(4,57,-.46,.193,1.58+.313*side,.036,.037,.011)
    for(let j=0;j<19;j++){
      const f=j/18
      form(5,641,[[side*.46,-2.067-.58*f,1.42-.24*f,.068],
        [side*(.64+.21*f),-2.38-.83*f,.48,.124],
        [side*(.63+.13*f),-2.58-.97*f,-.37+.35*f,.074],
        [side*(.21+.29*f),-2.69-1.16*f,-1.97+1.37*f,.018]],.021)
    }
  }
  for(let j=0;j<11;j++){
    const angle=j/10*1.39-.255
    const x=Math.sin(angle)*.78,y=Math.cos(angle)*.78,z=.14*Math.sin(j*2.39)
    for(let k=0;k<95;k++){
      const t=k/95
      dot(-.22+x*t,.34+y*t,1.56+z*t,6,0,1,0)
    }
    oval(7,129,-.22+x,.34+y,1.56+z,.052,.098,.036,-angle)
  }
  for(let i=0;i<8200;i++){
    const f=rand(),a=rand()*TAU
    dot((.65+1.19*f)*Math.cos(a),-4.12+.06*Math.sin(8*a)+.12*f,(1.+.62*f)*Math.sin(a)+.58,8,0,1,0)
  }
  emit(ctx,glow+motion+`
    void main(){
      float id=place.w,q=aSeed.w,k=spark(q);
      vec3 p=place.xyz;
      float fold=1.-max(lift,display);
      float turn=.185*sin(time*.66)-.946*fold+.094*display;
      float neck=ramp(-2.,0.,p.y);
      p.xz=vec2(0.,1.54)+rot(turn*neck)*(p.xz-vec2(0.,1.54));
      p.x+=neck*(.136*sin(pathTime*1.27)-.26*fold);
      p.z+=fold*.31*neck*sin(PI*neck);
      p.y+=neck*(.105*sin(pathTime*1.83)+.067*beatLift-.22*bell((bloomAge+.34)/.26)+.14*display);
      if(id==5.){
        float wing=ramp(1.47,-1.72,p.z)*(1.-fold);
        float open=.41+.8*ramp(-2.53,-3.88,p.y)+.61*bell((bloomAge-.04)/.26)+.034*sin(pathTime*4.9);
        p.x+=sign(p.x)*wing*open;
        p.yz=vec2(-2.36,1.17)+rot(-.424*(1.-fold))*(p.yz-vec2(-2.36,1.17));
      }
      float rim=sq(1.-abs(dot(normalize(cameraPosition-p),aSeed.xyz)));
      float stripe=pow(.5+.5*sin(42.*p.y+sin(14.*p.x)*2.3+time*4.),6.);
      vec3 color=mix(vec3(.033,.182,.95),vec3(.09,.88,1.23),stripe*.59+rim*.38);
      if(id==2.||id==3.||id==6.)color=vec3(1.28,.72,.16);
      if(id==4.)color=ivory*3.;
      if(id==5.){
        float freckle=pow(.5+.5*sin(13.*p.z+8.*p.y+2.4*sin(p.y*8.)+time),5.);
        color=mix(vec3(.017,.22,.63),vec3(.053,.78,.62),.6*freckle+.31*rim);
        color=mix(color,amber,ramp(.78,.98,freckle)*stripe)*(.61+.32*fold);
      }
      if(id==7.)color=mix(amber,jade,step(.8,q));
      if(id==8.)color=mix(amber,jade,q)*.34;
      float energy=id==1.?.31:id==2.?.27:id==3.?.39:id==4.?.43:id==6.||id==7.?.48:1.;
      shine(p,1.17+.84*k,color*(.15+.41*rim+.58*k+.19*stripe)*energy*(.72+.37*mid));
    }`,{order:14})
}
export function buildWorld(ctx){
  const movement=plumeMotion(ctx)
  ctx.sky(`
    void main(){
      vec2 p=screen(uv);
      float n=fb(4.5*p+time*.02);
      float r=length(p*vec2(.77,1.)+vec2(0.,.3));
      vec3 c=vec3(.002,.006,.023)+vec3(.012,.116,.152)*halo(r-.42,.19)*pow(n,1.6);
      c+=vec3(.12,.045,.13)*sq(n)*halo(r-.77,.074);
      c+=star(p,75.,.66)*.49;
      rgba=vec4(c,1.);
    }`)
  // 五层长覆羽。径向羽轴、成对羽枝和同心羽眼共用骨架。
  for(const [row,number] of [64,54,43,33,24].entries()){
    pole(ctx,2350,number,plumage+`
      void main(){
        float row=${row}.,id=float(gl_InstanceID);
        float u=(id+.5)/${number}.,side=2.*u-1.;
        int band=int(mod(floor(64.*u)+13.*row,64.));
        float loud=iris[band],hit=glints[band],q=aSeed.w;
        float extent=opening(side,row),depth=sat(extent);
        float power=ramp(.08,.98,sat(loud+.36*hit));
        float t=aSeed.y,x=0.,k=spark(q);
        float size=.93+.69*k;
        float stagger=(.034+.054*(1.-depth))*hash(id+23.*row);
        float shineUp=bell((bloomAge-.025-.22*abs(side)-.083*row)/.24);
        float layer=fract(id*.381966+row*.519);
        float visibility=ramp(layer-.054,layer+.065,.027+1.07*depth);
        float light=mix(.051,1.,visibility);
        vec3 cyan=vec3(.023,.65,.63),blue=vec3(.09,.137,1.);
        vec3 c=mix(cyan,vec3(.28,.67,.077),.55+.45*sin(u*13.+time*.83+row));
        if(aSeed.x<.26){
          t=.064+.828*t;
          x=.015*(aSeed.z-.5);
          c=mix(vec3(.02,.36,.37),vec3(.97,.59,.166),t)*(.14+.44*t)*(.54+.46*depth);
          light+=.17*(1.-depth);
        }else if(aSeed.x<.67){
          t=.186+.755*floor(t*84.)/84.;
          float arm=fract(aSeed.z*2.);
          x=sign(aSeed.z-.5)*arm*(.073+.22*t)*(.65+.35*sin(5.*t))*(.51+.49*depth);
          t+=arm*(.05+.02*t)+.018*arm*sin(t*16.+time+u*29.);
          c=mix(c,ice,.3*arm)*(.21+.58*k)*ramp(.13,.68,t);
          light+=.16*(1.-depth);
        }else{
          float r=sqrt(aSeed.z),a=TAU*aSeed.y;
          float w=(.164+.058*power-.008*row)*(.91+.09*depth);
          x=sin(a)*w*r*(1.+.20*cos(a));
          t=.884+(.286+.154*power)*r*cos(a)/(8.52-row*1.17);
          t+=.015*sq(1.-r);
          float pupil=.19+.164*power;
          float ring=bell((r-.49-.062*power)/.057);
          vec3 heart=mix(vec3(.006,.009,.04),blue,.026+.18*hit);
          vec3 azure=mix(vec3(.11,.028,.62),vec3(.012,.58,1.72),power);
          vec3 gold=mix(vec3(.091,.52,.38),vec3(1.77,.69,.041),power);
          c=r<pupil?heart:r<.55?azure:r<.69?mix(vec3(.016,.25,.33),jade,power):
            r<.85?gold:r<.925?vec3(.094,.57,.31):cyan;
          c+=ice*ring*(.13+.81*hit)+ivory*bell((r-.797)/.036)*(.17+.49*power);
          c*=(.548+.21*k+.39*power+.52*hit)*(.94+.06*depth);
          size+=.119+.085*power;
        }
        t-=stagger;
        vec3 p=fan(side,row,t,x,loud,extent);
        vec3 screenDelta=mat3(viewMatrix)*(p-vec3(-.15,-1.,1.54));
        float space=ramp(.38,.96,abs(screenDelta.x))+ramp(1.46,2.32,screenDelta.y);
        space=max(space,.46*(1.-lift)*ramp(.07,.24,t));
        float line=bell((fract(t-.41*pathTime+.066*row)-.5)/.064);
        c*=sat(space)*light*(.78+.3*loud+.39*line+.79*shineUp+.23*hit);
        shine(p,size,c*mix(.46,1.,ramp(.53,1.26,ratio)));
    }`,{seed:901+row})
    // 羽眼在主拍依次释放光点，沿同一根羽轴掠出，随后受到气流牵引。
    pole(ctx,127,number,plumage+`
      void main(){
        float row=${row}.,id=float(gl_InstanceID);
        float u=(id+.5)/${number}.,side=2.*u-1.;
        float ageLocal=bloomAge-.027-.22*abs(side)-.083*row-.196*aSeed.x;
        float t=sat(ageLocal/(.84+.92*aSeed.z));
        float extent=opening(side,row);
        int band=int(mod(floor(64.*u)+13.*row,64.));
        float origin=.884-(.034+.054*(1.-sat(extent)))*hash(id+23.*row);
        vec3 p=fan(side,row,origin+.37*t*(.42+aSeed.y),0.,iris[band],extent);
        p.z+=t*(1.61+6.98*aSeed.z);
        p.x+=t*(sin(aSeed.y*239.+t*4.)*.58+side*.61);
        p.y+=t*(aSeed.w-.51)*1.96-1.35*t*t;
        float gain=ramp(0.,.065,t)*sq(1.-t)*(.15+.91*iris[band]);
        shine(p,1.16+1.58*sq(aSeed.z),mix(ice,amber,aSeed.w)*gain);
      }`)
  }
  bird(ctx)
  ctx.points(29700,plumage+`
    void main(){
      float u=aSeed.x,t=fract(.25*pathTime+aSeed.z);
      float k=spark(aSeed.w);
      float side=2.*u-1.,extent=opening(side,0.);
      vec3 p=fan(side,0.,.96+t*.34,0.,level(63.*u),extent);
      p.z+=t*(2.+3.*aSeed.y+6.*crest(bloomAge+.21,2.7,.68));
      p.y+=t*(1.-lift)*2.;
      shine(p,1.1+k*2.4,mix(amber,jade,aSeed.y)*sin(PI*t)*(.026+.59*k)*(.63+air)*(.13+.87*extent));
    }`)
  ctx.points(38700,glow+`
    void main(){
      float t=4.*sq(aSeed.x),a=TAU*aSeed.y;
      float z=1.65+t+.66*aSeed.z;
      vec3 p=vec3(z*sin(a),-4.25+.056*sin(7.*a+t*3.-pathTime*2.),z*cos(a));
      float line=pow(sat(.48+.52*cos(t*7.1-2.*pathTime)),9.);
      shine(p,1.17,mix(jade,amber,line)*(.1+.36*line)*(.4+level(49.*aSeed.y))*(1.-aSeed.x));
    }`)
  flickers(ctx,'mix(jade,amber,aSeed.w)')
  return movement
}
