#version 300 es
precision highp float;
precision highp int;
uniform mat3 camera, tide;
uniform vec4 taiji, sound, config, lens;
uniform vec2 screen;
uniform int layer, steps;
out vec3 position;
out vec4 path;
out vec4 grain;
const float TAU=6.28318530718;

float hash(uint x) {
  x^=x>>16;
  x*=0x7feb352du;
  x^=x>>15;
  x*=0x846ca68bu;
  x^=x>>16;
  return float(x)*(1./4294967296.);
}

vec3 body(float u,vec2 section,float time,float beat);

void main() {
  int i=gl_VertexID;
  int ring=gl_InstanceID;
  float side=float(ring%2);
  float u=0.,theta=0.,radius=1.,size=1.,alpha=1.,hot=0.;
  float time=taiji.z, beat=taiji.w;
  uint id=uint(i+ring*129833+layer*424521);
  vec3 rnd=vec3(hash(id),hash(id+7313u),hash(id+773017u));
  uint lane=uint(ring/2+19*layer);
  float seed=hash(lane+9317u);
  float phase=TAU*hash(lane+17u);
  float f=(float(i)+.5)/float(steps);
  float spark=0.;
  vec3 p;
  if (layer==0) {
    // 相邻截面共用三角形顶点，旋转到侧面时可以看到透光的鱼腹。
    u=float(i/2)/float(steps);
    theta=TAU*float(ring/2+i%2)/96.;
  } else if (layer==1) {
    // 体内星尘沿尾部向鱼头游动，越接近表面，星尘越密。
    u=fract(rnd.x-time*(.09+.065*rnd.y));
    theta=TAU*rnd.z+.63*sin(7.*u+time*1.06+3.*rnd.y);
    radius=.98-.84*pow(rnd.y,3.2);
    float fleck=hash(id+945u);
    float glint=pow(fleck,9.);
    size=.72+1.08*fleck+.36*sound.z;
    float filament=.18+.82*pow(.5+.5*cos(14.*theta+14.*u+time*1.7),2.);
    alpha=(.092+.79*glint)*filament*(.82+.27*sound.y+.44*beat);
    hot=.18+.7*glint;
    if (fleck>.9975) {
      size=6.+13.*rnd.z;
      spark=1.;
      alpha*=1.6;
    }
  } else if (layer==2) {
    // 光丝在椭圆截面上扭转。每股光丝有不同的深度和行进速度。
    u=f;
    theta=phase+.48*sin(7.*u+time*.95+phase)+.19*cos(14.*u+2.*phase+time*1.4)
        +(.69+.48*seed)*u*u+.32*beat*sin(5.*u+phase);
    radius=.86+.17*seed+.033*sin(16.*u+time*1.72+phase);
    float flow=fract(u+time*(.25+.11*seed)+phase);
    hot=exp(-flow*32.);
    alpha=(.056+.31*seed)*(.57+.43*sin(11.*u+phase+time*1.4))+.31*hot;
    size=1.54+.38*seed+.6*hot;
  } else if (layer==3) {
    u=f;
    float edge=float((ring/2)%2);
    float gap=float(ring/4);
    theta=.5*TAU*edge+.034*gap*sin(10.*u+phase+time);
    radius=1.+gap*(.017*sin(16.*u+phase+time*1.4)+.009);
    hot=.36+.64*pow(.5+.5*sin(17.*u+time*2.43+edge),4.);
    alpha=(.16+.17*hot)/(1.+gap*.87);
    size=1.62+.3*hot;
  }
  if (layer<4) {
    p=body(u,vec2(cos(theta),sin(theta))*radius,time,beat);
    if (layer>0) {
      float area=smoothstep(.004,.245,u)*(1.-smoothstep(.55,.997,u));
      alpha*=layer==3 ? .44+.56*area : pow(area,.73);
      if (layer==1) p+=(vec3(rnd.y,rnd.z,rnd.x)-.5)*.021;
    }
  } else if (layer==4 || layer==6) {
    // 从尾尖散开的轻纱。较远的微粒沿外缘延伸，并逐渐融入两翼。
    bool line=layer==6;
    u=line ? f : fract(rnd.x+time*(.085+.082*seed));
    float t=.59+u*(.68+.28*seed);
    theta=(.5-.75*t)*TAU;
    float wave=sin(6.*u+phase+time*1.78);
    float w=.018+u*(.08+.12*seed+.22*u);
    radius=1.+u*(.08+.23*seed)+w*(.68*wave+.4*beat);
    if(!line) radius+=w*(rnd.y-.5)*1.34;
    float depth=.055+.24*u*cos(6.*u+phase+time)+(line ? 0. : 1.5*w*(rnd.z-.5));
    p=vec3(radius*vec2(cos(theta),sin(theta)),depth);
    vec3 spine=body(min(t,1.),vec2(.99,0.),time,beat);
    p=mix(spine,p,smoothstep(0.,.34,u));
    float fade=smoothstep(.053,.31,u)*pow(1.-u,1.69);
    hot=line ? pow(.5+.5*sin(time*3.2+phase-13.*u),3.) : pow(rnd.z,4.);
    size=line ? 1.45+.47*hot : .76+1.22*rnd.z;
    alpha=fade*(line ? .16+.22*hot : .13+.63*hot);
    if (!line && rnd.z>.995) {size=12.;spark=1.;}
  } else {
    p=vec3(0.,.5,0.);
  }
  p.xy*=1.-2.*side;
  mat3 pose=camera*tide;
  position=pose*p;
  float perspective=lens.w/(lens.w-position.z);
  vec2 pixel=lens.xy+position.xy*vec2(1.,.89)*perspective*lens.z;
  gl_Position=vec4(pixel/screen*2.-1.,0.,1.);
  float scale=clamp(lens.z/110.,.42,3.2)*perspective;
  float diameter=clamp(size*scale,1.52,62.);
  float coverage=min(1.,size*scale/diameter);
  if (layer==5) {
    diameter=.53*length(pose[0])*lens.z*perspective;
    alpha=smoothstep(.035,.43,abs(normalize(pose[2]).z));
  } else if (layer>0) {
    alpha*=coverage*coverage*(.78+.38*smoothstep(-.34,.34,position.z));
    if (layer==1 || layer==4) alpha/=config.w;
  }
  gl_PointSize=diameter;
  float toEye=length(position.xy-pose[1].xy*(.5-side))/length(pose[0]);
  if (layer!=5) alpha*=smoothstep(.069,.201,toEye);
  path=vec4(u,theta,side,toEye);
  grain=vec4(alpha,hot,spark,radius);
}
