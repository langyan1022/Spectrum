uniform mat4 hip,chest,head;
uniform float budget;
// 水线的截面会拉伸、收缩。主流之外保留细小水珠，沿原来运动的方向散开。
vec3 crossSection(vec3 axis,float a){
  vec3 tangent=safe(axis);
  vec3 x=safe(cross(tangent,vec3(.08,.04,1.)));
  return cos(a)*x+sin(a)*cross(tangent,x);
}
vec3 bend(vec3 a,vec3 b,vec3 c,float u){
  float t=u*2.;
  float d=clamp(t-.79,0.,.42);
  float hinge=d*d/.84+max(0.,t-1.21);
  return a+(b-a)*t+(c+a-2.*b)*hinge;
}
vec3 courant(vec3 p,float t){
  return sin(p.yzx*vec3(16.,14.,13.)+p.zxy*6.+vec3(-t,t*.75,t)*3.2)
    +.56*sin(p.xzy*vec3(33.,38.,41.)+vec3(t,-t,t)*6.);
}
// 光点和水滴共用以下轨迹。收拢时密度增加，离开手腕的水流按抛物线飞行。
vec3 spill(vec4 r,out float size,out float weight,out float shine){
  float x=r.x,side=r.z<.5?-1.:1.;
  float strand=fract(r.z*2.);
  float a=TAU*strand;
  float f=fract(x*572.527+r.z*211.);
  float bead=fract(x*794.4+r.w*217.4);
  float strandId=floor(strand*19.);
  float spread=pow(r.w,4.);
  float dust=spread*(.47+.9*force);
  float band=bandAt(strand);
  float t=flow,spin=phase*.66;
  float u=fract(r.y+t*(.38+.078*f));
  float swift=smoothstep(.47,.95,groove);
  float radiusScale=.52+.85*bead;
  float scattering=.009+.023*dust;
  float delay=sq(f)*(.048+.175*force);
  float stream=sin(13.*a+5.*u-t*1.57+sin(3.*a+u*3.));
  int arm=side<0.?4:8;
  vec3 pt;
  size=.023;
  weight=.057;
  shine=.79;
  if(x<.101){
    float y=mix(-.084,.586,u);
    float neck=smoothstep(.452,.544,y);
    float width=mix(.099+.061*hill(y+.006,.115)+.055*hill(y-.398,.106)+.026*hill(y-.447,.04),.041,neck);
    float depth=mix(.069+.038*hill(y-.356,.088)+.026*hill(y,.107),.041,neck);
    float ang=a+u*1.34+.27*sin(u*6.-t*.76)+trail*u;
    float filaments=1.-.61*pow(.5+.5*stream,1.71);
    float radial=(.91+.075*stream+.115*f+.078*band)*(.88+.12*filaments);
    vec3 body=vec3(sin(ang)*width*radial,y,cos(ang)*depth*radial);
    pt=mix((hip*vec4(body,1.)).xyz,(chest*vec4(body,1.)).xyz,smoothstep(-.03,.307,y));
    pt+=at(1,delay)-at(1,0.);
    scattering=.005+.017*dust;
    weight=.069*filaments*(.63+.44*band);
    size=.026;
    shine=.84;
  }else if(x<.146){
    float h=.896*sqrt(max(0.,sin(PI*u)));
    float angle=a+.023*sin(t*2.+a*3.);
    float front=cos(angle);
    float line=hill(u-.32,.08)*hill(sin(angle),.16)*max(front,0.);
    vec3 face=vec3(sin(angle)*h*(.069+.029*smoothstep(.07,.5,u)),
      .012+.238*u,(.109*h*front+.052*sq(1.-u)-.019*u)+.013*line);
    pt=(head*vec4(face,1.)).xyz+at(3,delay*.54)-at(3,0.);
    weight=.036*(.71+.34*cos(a*4.-5.*u));
    size=.021;
    shine=.587;
    scattering=.003+.018*dust;
  }else if(x<.231){
    u=fract(r.y+t*(.281+.044*f));
    float j=floor(strand*11.);
    float curl=1.72*t-6.*u+.58*j;
    float d=.82*u+.36*sq(u);
    vec3 lock=(head*vec4(.082*side*strand,.208+.035*sin(a*.5),-.028-.04*f,1.)).xyz;
    vec3 forward=mat3(head)*vec3(0.,0.,-1.);
    vec3 origin=at(3,d)-at(3,0.);
    float lift=.029*sin(u*PI*2.+.154*j);
    pt=lock+origin*(.22+.56*u)+forward*(.11+.31*u)*sin(u*PI);
    pt.y+=lift+u*(.097*cos(curl)-(.25+.71*strand)*(1.-.61*speed));
    pt.z+=u*(-.39+.142*sin(curl+1.47));
    pt.x+=u*(.27*sin(1.5*t-5.*u)+.17*side*strand+.45*trail+.164*cos(curl));
    weight=.035*(1.-smoothstep(.28,1.,u))*(.46+.63*strand);
    size=.026*(1.-.37*u);
    shine=.53*(1.-u);
    scattering=.006+.041*dust*u;
  }else if(x<.351){
    u=fract(r.y+t*(.52+.087*f));
    float path=u*1.246;
    float part=min(1.,path);
    vec3 A=at(arm,delay),B=at(arm+1,delay),C=at(arm+2,delay),D=at(arm+3,delay);
    vec3 spine=bend(A,B,C,part)+sat((path-1.)/.246)*(D-C);
    vec3 tangent=mix(mix(B-A,C-B,smoothstep(.3,.7,part)),D-C,smoothstep(.92,1.07,path));
    float width=.02+.019*(1.-smoothstep(.08,.99,part))+.005*hill(part-.634,.128);
    width*=1.-.916*smoothstep(1.093,1.27,path);
    float radial=.79+.139*stream+.18*f;
    pt=spine+width*radial*crossSection(tangent,a+u*5.83+.62*sin(u*7.+t));
    weight=.032*(.8+.2*stream);
    size=.023-.006*u;
    shine=.72+.25*u;
    scattering=.004+.012*dust;
  }else if(x<.594){
    u=fract(r.y-t*(.344+.075*f));
    float base=sq(u);
    float lag=delay+base*.51;
    float e=TAU*(strandId+.27+.25*fract(strand*19.))/19.;
    float angle=e+.92*u-.59*t+trail*1.45*u+.152*sin(2.*e-t+4.*u);
    float roll=.5+.5*sin(5.*e+u*6.-t*.76);
    float surge=.5+.5*cos(7.*e-t*2.7+u*8.);
    float lift=(.17+.211*force)*roll+.34*speed*surge;
    float radial=.106+.112*u+(.168+.286*roll+.201*speed+.13*band+.127*accent)*base;
    radial+=.028*sin(4.*angle+u*3.-t)*u+.019*stream;
    vec3 start=at(0,lag);
    float open=swift*(.43+.43*cos(angle));
    vec3 d=vec3(sin(angle),0.,cos(angle));
    pt=start+d*radial*vec3(1.,1.,.745);
    pt.x+=u*u*(.24*sway-.42*trail);
    pt.z-=u*u*(.153+.094*sin(t));
    pt.y=mix(start.y+.162,.002,u)+base*(lift*.48+.018*stream+open*.75+leap*.73);
    weight=(.021+.038*u)*(.57+.46*surge)*(1.-.7*swift);
    size=.028+.006*roll;
    shine=(.52+.67*u)*(1.-.63*swift);
    scattering=.011+u*u*(.016+.102*dust);
  }else if(x<.67){
    u=fract(r.y-flow*.563);
    int j=side<0.?12:16;
    vec3 A=at(j,delay),B=at(j+1,delay),C=at(j+2,delay),D=at(j+3,delay);
    float leg=min(1.,u*1.176);
    float width=.029+.039*hill(leg-.191,.362)+.018*hill(leg-.677,.142);
    vec3 tangent=mix(B-A,C-B,smoothstep(.38,.6,leg));
    pt=bend(A,B,C,leg)+sat((u-.85)/.15)*(D-C)+crossSection(tangent,a+2.9*u)*width;
    weight=.002+.045*swift;
    size=.032;
    shine=.18+.64*swift;
    scattering=.01+.018*dust;
  }else if(x<.883){
    float life=fract(r.y+time*(.791+.021*floor(strand*5.)));
    float sec=life*1.241;
    vec4 music=history(22,sec);
    float beat=music.x;
    float rhythm=music.z;
    vec3 src=at(arm+3,sec);
    vec3 motion=at(side<0.?20:21,sec);
    float heading=.47*sin(rhythm*1.81+side*1.34)+.3*music.y;
    float cascade=sin(rhythm*2.04+side)+.58*sin(.93*rhythm+.51*side);
    float spray=.52+.48*sin(6.*a+rhythm*1.39);
    float lengthScale=.866-.247*trio-.207*swift;
    vec3 tangent=vec3(side*cos(heading),0.,sin(heading));
    vec3 velocity=tangent*(1.47+.29*spray+.225*beat)*lengthScale;
    velocity.y=.566+.55*cascade+.32*beat+.24*sin(a)+.09*band;
    velocity+=motion*(.158+.047*spray);
    vec3 lift=velocity*sec;
    lift.y-=1.937*sec*sec;
    pt=src+lift;
    pt+=crossSection(tangent,a+rhythm*2.)*(.012+(.077+.109*music.w)*life);
    pt.z+=.31*sin(3.41*sec)*side;
    float fade=1.-smoothstep(.67,1.,life);
    weight=.042*(.48+.62*spray)*fade;
    size=.029*(1.-.36*life);
    shine=fade*(.75+.63*beat);
    scattering=.004+life*life*(.032+.374*spread);
  }else{
    float sec=fract(r.y+time*(1.13+.21*f))*.784;
    float beat=history(22,sec).x;
    float lift=.64+.43*bead+1.39*beat+.56*speed;
    vec3 start=at(0,sec);
    float angle=a+flow*.43;
    float radial=.207+.26*f+sec*(.75+.71*bead+.36*beat);
    pt=vec3(start.x+radial*sin(angle),max(.0,sec*(lift-3.18*sec)),start.z+radial*cos(angle));
    weight=.033*(1.-smoothstep(.42,.78,sec));
    size=.018+.014*bead;
    shine=1.-smoothstep(.47,.77,sec);
    scattering=.022+.076*dust;
  }
  float seed=fract(f*31.686);
  vec3 pushDir=vec3(sin(x*627.),cos(r.w*227.),sin(81.*r.y));
  pt+=pushDir*scattering;
  pt+=courant(pt,t)*(.0039+.0028*force+.004*spread);
  vec3 src=hip[3].xyz;
  float height=pt.y;
  float rise=smoothstep(.02,.98,confluence*1.09-.066*height+.094*seed);
  float lift=1.-rise;
  pt.y*=rise;
  pt.xz=src.xz+rot(lift*2.8)*(pt.xz-src.xz)*(.6+.4*rise)+pushDir.xz*lift*.191;
  size*=radiusScale;
  if(height<0.){size=0.;weight=0.;shine=0.;}
  weight*=visible*(.45+.55*rise)*(.78+.3*band);
  shine*=visible;
  return pt;
}
