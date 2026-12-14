import {glow,pole} from './spirit.js'
import {sculpt} from './sculpt.js'

export const spirit=glow+`
  uniform highp sampler2D skeleton;
  uniform mat4 head;
  uniform float run,flight,attackTime,drive,direction;
  uniform float bands[9];
  const vec3 scarlet=vec3(1.43,.058,.027);
  const vec3 petal=vec3(1.21,.22,.49);
  const vec3 pearl=vec3(.96,.78,1.27);
  const vec3 gold=vec3(1.51,.61,.116);
  const vec3 orchid=vec3(.46,.086,.92);
  vec4 bone(int row,int i,float f){
    return mix(texelFetch(skeleton,ivec2(i,row),0),texelFetch(skeleton,ivec2(i+1,row),0),f);
  }
  vec3 pose(int part,float t,float twist,float width,out vec3 normal){
    float j=clamp(t*31.,.0,30.999);
    int i=int(j),k=part*3;
    float f=fract(j);
    vec4 c=bone(k,i,f),x=bone(k+1,i,f),z=bone(k+2,i,f);
    vec3 a=x.xyz*cos(twist),b=z.xyz*sin(twist);
    normal=normalize(a+b);
    return c.xyz+width*(a*c.w+b*x.w);
  }
  float fleck(float t,float id){
    float dt=attackTime-.064*id-.47*t+.29;
    return bell(dt/.295);
  }
  float scaleFur(vec3 p){
    return mix(.78,1.,ramp(.5,1.17,ratio))*mix(.65,1.,ramp(3.,10.,length(cameraPosition-p)));
  }
  float occlusion(vec3 p){
    vec3 axis=normalize(cameraPosition-p);
    vec3 d=(head*vec4(-.39,.144,0.,1.)).xyz-p;
    float z=dot(d,axis);
    return 1.-.921*ramp(.0,.55,z)*ramp(1.14,.49,length(d-axis*z));
  }
`

function mask(ctx){
  const {form,oval,dot,rand,emit}=sculpt(5048)
  form(0,13600,[[-1.163,-.13,0,.029],[-.931,-.078,0,.143,.18],[-.73,.012,0,.24,.294],
    [-.501,.097,0,.423,.442],[-.204,.085,0,.493,.498],[.094,.04,0,.41,.41],[.34,-.11,0,.078]],.042)
  oval(1,283,-1.158,-.097,0,.083,.062,.093,-.14)
  for(const side of [-1,1]){
    const z=side*.334
    form(2,2930,[[-.425,.284,z,.21,.128],[-.281,.567,z*1.15,.25,.145],
      [-.168,.931,z*1.44,.108,.074],[-.134,1.143,z*1.58,.006]],.036)
    form(3,963,[[-.59,.365,z,.042],[-.502,.593,z*1.15,.097,.075],[-.21,1.02,z*1.45,.012]])
    form(4,395,[[-.851,.078,z*.61,.008],[-.719,.126,z*.904,.039],[-.664,.145,z*1.06,.038],[-.481,.24,z*1.31,.007]])
    form(5,401,[[-.828,.161,z*.55,.007],[-.68,.257,z*.846,.026],[-.393,.343,z*1.076,.008]])
    for(let j=0;j<9;j++){
      const f=j/8
      form(6,430,[[-.619,.105-.286*f,z*.877,.069],[-.214,.082-.453*f,z*1.27,.132],
        [.034+.275*f,.056-.56*f,z*1.45,.092],[.29+.28*f,.137-.745*f,z*(2.02-.32*f),.005]],.056)
    }
    for(let j=0;j<5;j++){
      for(let k=0;k<120;k++){
        const a=rand()
        dot(-.91+.49*a,-.13+.03*j-.113*a*a+.04*a*j,side*(.171+.76*a),7,0,1,0)
      }
    }
    form(8,295,[[-.88,.133,0,.005],[-.705,.362,.06*side,.022],[-.486,.515,.114*side,.009]])
  }
  emit(ctx,spirit+`
    void main(){
      vec3 p=place.xyz;
      float id=place.w,q=aSeed.w,k=spark(q),side=sign(p.z);
      if(id==2.||id==3.){
        float twitch=pow(.5+.5*sin(time*2.24+.76*side+sin(1.4*time)),13.);
        float s=ramp(.28,1.12,p.y);
        p.x+=s*(.26*run+.082*flight+.116*sin(2.83*time+side)+.17*twitch);
        p.z+=side*s*(.087+.17*twitch);
        p.y-=s*(.145*run+.101*flight+.103*twitch);
      }
      if(id==4.)p.y=mix(p.y,.137+.27*(p.x+.695),.72*pow(.5+.5*sin(time*1.61),74.));
      if(id==6.)p.y+=ramp(-.43,.28,p.x)*(.065*sin(pathTime*6.+6.*p.z)-.091*run);
      vec3 pos=(head*vec4(p,1.)).xyz;
      vec3 n=mat3(head)*aSeed.xyz;
      float rim=sq(1.-abs(dot(n,normalize(cameraPosition-pos))));
      float f=spark(.69*q);
      vec3 c=mix(pearl,petal,.24+.22*sin(7.*p.y+3.*p.z+time))*(.057+.32*rim+.29*k);
      if(id==1.)c=vec3(.69,.061,.03)*(.14+.28*k);
      if(id==2.)c*=.94+.76*ramp(.4,.98,p.y);
      if(id==3.)c=scarlet*(.39+.38*k);
      if(id==4.)c=vec3(1.9,.43,.018)*(1.03+1.41*drive+.96*k);
      if(id==5.)c=vec3(1.05,.058,.041)*(.39+.63*k);
      if(id==6.)c=mix(petal,ivory,.51+.43*rim)*(.088+.36*rim+.27*k);
      if(id==7.)c=pearl*(.12+.28*k);
      if(id==8.)c=gold*(.65+.53*k+.89*drive);
      float facing=sat(dot(n,normalize(cameraPosition-pos))+.51);
      float glint=(id==4.||id==5.||id==8.)?1.:.52+.48*facing;
      shine(pos,1.18+.72*f,c*scaleFur(pos)*(.59+.146*mid)*glint);
    }`,{order:16})
}

export function foxFur(ctx){
  const tube=spirit+`
    void fur(in int part,bool leg){
      float q=aSeed.w,k=spark(q),t=aSeed.x;
      float tuft=floor(aSeed.y*126.);
      float a=tuft*2.4+.12*aSeed.z+.21*sin(t*6.1+tuft*3.)*sin(t*PI);
      float fuzz=pow(q,6.);
      float width=.79+.29*aSeed.z+fuzz*(leg?.12:.38);
      vec3 n;vec3 p=pose(part,t,a,width,n);
      float rim=sq(1.-abs(dot(n,normalize(cameraPosition-p))));
      float sheen=pow(.5+.5*sin(t*17.+a*2.-3.*pathTime),7.);
      float heat=.11*flight+.19*drive+.41*sheen;
      vec3 c=mix(pearl,petal,.32+.26*sin(t*8.4+a*.45+time));
      if(part==1)c=mix(vec3(1.24,.31,.43),pearl,rim*.63+.26*sheen);
      if(part==0)c=mix(c,scarlet,.49*ramp(.55,1.,t));
      if(leg)c=mix(c,mix(scarlet,gold,.25+.66*sheen),ramp(.39,.983,t)*.94);
      float glow=(.057+.37*rim+.33*k+.097*sheen+fuzz*.104)*(.65+heat+.22*mid);
      if(leg)glow*=(1.17-.63*ramp(.27,.96,t))*(.55+.45*ramp(.0,.28,t));
      else glow*=(.39+.53*sin(t*PI))*(.64+.36*abs(direction));
      float highlight=part==1?1.36:1.;
      shine(p,1.15+.75*k,c*glow*highlight*scaleFur(p)*occlusion(p));
    }
  `
  ctx.points(26900,tube+'void main(){fur(0,false);}',{seed:718})
  ctx.points(17600,tube+'void main(){fur(1,false);}',{seed:755})
  pole(ctx,5810,4,tube+'void main(){fur(gl_InstanceID+2,true);}')
  // 颈毛和背毛从皮肤向后延伸，顺着脊椎的起伏分成一束束光丝。
  ctx.points(16200,spirit+`
    void main(){
      float lane=floor(187.*aSeed.x);
      float t=aSeed.y,h=hash(lane),q=hash(lane+301.);
      bool collar=h<.63;
      float start=collar?.75+.15*q:.05+.41*q;
      float a=lane*2.4+.088*aSeed.z+.106*sin(7.*t+lane+pathTime*4.);
      float b=collar?start-t*(.38+.34*q):start+.43*t;
      float r=.93+.49*t*q+.26*sin(PI*t)*h+.09*aSeed.w;
      vec3 n;vec3 p=pose(collar?1:0,b,a,r,n);
      float f=pow(.5+.5*sin(4.*t-4.*pathTime+lane*.78),6.);
      float e=pow(1.-t,.72)*(.057+.22*f+.19*drive+.23*flight);
      vec3 c=mix(pearl,gold,h);
      shine(p,1.18+.49*q,c*e*scaleFur(p)*occlusion(p));
    }`,{seed:417})
  mask(ctx)
}

export function silkTails(ctx){
  pole(ctx,33210,9,spirit+`
    void main(){
      int i=gl_InstanceID;float id=float(i),h=id/8.,power=bands[i];
      float q=aSeed.w,k=spark(q),t=aSeed.x;
      float lane=floor(aSeed.y*273.);
      float flow=pathTime*(.82+.24*hash(id+49.));
      float w=sin(6.6*t-2.45*flow+.86*id);
      float a=lane*2.39996+t*4.1+.41*sin(t*7.+.65*lane+flow)+.39*w+.16*aSeed.z;
      float body=pow(max(0.,sin(PI*pow(t,1.22))),.71);
      float width=(.113*(1.-t)+.463*body)*(.94+.18*power+.11*w+.18*flight);
      float r=width*(.25+.73*hash(lane)+.18*sin(11.*t+lane+flow))+.21*pow(aSeed.z,9.)*body;
      vec3 n;vec3 p=pose(i+6,t,a,r,n);
      float tip=ramp(.51,.977,t);
      vec3 c=mix(scarlet,vec3(1.13,.044,.358),.48+.49*sin(id*1.72+time*.33));
      c=mix(c,mix(orchid,petal,.17),(.15+.14*w+.31*power)*body);
      c=mix(c,mix(pearl,ivory,.64*power),tip);
      float spear=pow(.5+.5*cos(21.*t-6.*flow+lane*.38),11.);
      float wave=bell((fract(.54*flow-id*.093)-t)/.073);
      float rim=sq(1.-abs(dot(n,normalize(cameraPosition-p))));
      float flare=fleck(t,id);
      c=mix(c,vec3(1.71,.67,.116),.87*flare);
      float richness=.038+.235*k+.126*spear+.135*rim+.102*wave;
      float powerLight=.65+.81*power+.69*flare+.19*drive;
      float opacity=(.091+.91*ramp(.0,.27,t))*(.85+.19*body)*ramp(1.,.966,t);
      shine(p,1.27+.76*k,c*richness*powerLight*opacity*scaleFur(p)*occlusion(p));
    }`)
  pole(ctx,5120,9,spirit+`
    void main(){
      int i=gl_InstanceID;
      float id=float(i),j=float(gl_VertexID/640),t=float(gl_VertexID%640)/640.;
      float strand=j+7.*id;
      float flow=pathTime+hash(strand)*TAU;
      float a=strand*2.4+4.8*t+sin(t*8.-flow*1.94+j)+.093*sin(24.*t+flow);
      float radius=pow(max(.0,sin(PI*t)),.74)*(.31+.26*hash(j)+.13*bands[i]+.14*flight);
      float wave=pow(.5+.5*cos(9.*t-4.3*flow+.33*id),5.);
      float flare=fleck(t,id);
      vec3 n;vec3 p=pose(i+6,t,a,radius+.015*aSeed.w,n);
      vec3 c=mix(petal,gold,hash(strand)*.96);
      c=mix(c,ivory,.93*flare+.2*wave);
      float weight=(.086+.32*wave+.59*flare)*(.64+.38*drive+.91*bands[i]);
      shine(p,1.03+.32*wave,c*weight*crest(t,1.,.17)*scaleFur(p)*occlusion(p));
    }`)
  // 狐火沿尾尖经过的路径飘散。强拍沿脊背传向尾尖，九道火焰依次迸发。
  pole(ctx,3860,9,spirit+`
    void main(){
      int i=gl_InstanceID;
      float id=float(i),t=aSeed.x,h=t*30.999;
      float life=attackTime-.064*id-.18-.68*t;
      float burst=bell(life/.32);
      vec3 p=bone(45+i,int(h),fract(h)).xyz;
      float a=TAU*aSeed.y+3.8*t;
      float r=.021+t*(.089+sq(aSeed.z)*(.67+.63*burst));
      p+=vec3(r*cos(a),r*sin(a)+t*t*(.83+.56*bands[i]),r*sin(a+id));
      p.x+=t*t*(direction*run+.83*sin(id+3.*t+time));
      float particle=pow(aSeed.w,7.);
      float power=(.095+.25*bands[i]+.91*burst)*(.24+.87*particle)*sq(1.-t);
      vec3 c=mix(gold,petal,t)*(.39+.61*run+.35*flight);
      shine(p,1.03+1.47*particle,c*power*scaleFur(p)*occlusion(p));
    }`)
  pole(ctx,2150,9,spirit+`
    void main(){
      int i=gl_InstanceID;
      float h=float(i),k=fract(aSeed.x+pathTime*(.23+.12*aSeed.y)+.15*h);
      vec3 n;
      float t=.82+.171*pow(aSeed.z,.44);
      float a=aSeed.y*TAU;
      vec3 p=pose(i+6,t,a,.071+.26*k,n);
      float burn=fleck(1.,h);
      p+=k*vec3(.43*sin(a+4.*k+time),.49+.79*aSeed.y,.45*cos(a));
      p+=n*k*k*(.36+1.38*burn)*aSeed.w;
      vec3 c=mix(vec3(1.1,.122,.15),gold,.38+.41*sin(h*1.85));
      shine(p,1.06+1.65*sq(aSeed.w),c*sin(PI*k)*(.11+.23*air+.33*bands[i]+.49*burn)*occlusion(p));
    }`)
  pole(ctx,3380,9,spirit+`
    void main(){
      int i=gl_InstanceID;
      float id=float(i),seed=aSeed.z;
      float t=sat((attackTime-.064*id-.18-.22*aSeed.w)/1.65);
      if(t<=0.||t>=1.){gl_Position=vec4(2.);gl_Position.w=1.;gl_PointSize=1.;tint=vec3(0.);return;}
      vec3 root=texelFetch(skeleton,ivec2(0,18+3*i),0).xyz;
      float j=min(30.999,t*72.);
      vec3 tip=bone(45+i,int(j),fract(j)).xyz;
      vec3 ray=normalize(tip-root);
      float a=TAU*floor(11.*seed)/11.+.22*aSeed.x;
      vec3 tangent=normalize(cross(ray,vec3(0.,0.,1.)));
      float distance=pow(t,.74)*(.84+5.61*aSeed.y);
      vec3 p=tip+ray*distance;
      p+=tangent*(.53*sin(a+3.6*t)+.82*sq(t))*distance;
      p.z+=distance*(.65+1.37*cos(a));
      p.y+=2.3*t-6.4*t*t;
      float fade=ramp(.0,.055,t)*sq(1.-t);
      float fire=pow(aSeed.w,5.);
      vec3 c=mix(vec3(1.7,.84,.24),scarlet,sat(t+.34*seed));
      shine(p,1.13+fire*2.4,c*fade*(.16+.72*fire+.31*bands[i])*scaleFur(p)*occlusion(p));
    }`)
}
