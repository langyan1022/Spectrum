#version 300 es
precision highp float;
precision highp sampler2D;
layout(location=0) in vec4 span;
layout(location=1) in vec4 volume;
uniform sampler2D sections;
uniform mat4 joints[48];
uniform vec4 bands[16],signal,beats;
uniform vec2 screen,camera;
uniform float time,fade,burst,bird,cry;
out vec3 light;
out float depth;
#include <flutter>
uint mixBits(uint n){
  n=(n^(n>>16u))*0x7feb352du;
  n=(n^(n>>15u))*0x846ca68bu;
  return n^(n>>16u);
}
float rand(uint n){return float(mixBits(n))*(1./4294967296.);}
vec3 sampleSection(int row,float u,vec2 disk,vec3 flow,float accent){
  ivec2 at=ivec2((row%128)*3,row/128);
  vec4 p=texelFetch(sections,at,0);
  vec4 a=texelFetch(sections,at+ivec2(1,0),0);
  vec4 b=texelFetch(sections,at+ivec2(2,0),0);
  vec3 root=p.xyz+a.xyz*disk.x+b.xyz*disk.y;
  vec4 q=vec4(flutter(root,u,volume.x,span.w,accent)+flow,1.);
  return mix(joints[int(p.w)]*q,joints[int(a.w)]*q,b.w).xyz;
}
void main(){
  uint id=uint(gl_InstanceID*64+gl_VertexID);
  float q=rand(id+872385u),a=rand(id+43781u),b=rand(id+3340189u);
  float c=rand(id+8127746u),d=rand(id+7382371u),e=rand(id+9126361u);
  float section=span.x,tag=span.w;
  int kind=int(volume.x);
  bool plume=kind==10||kind==11||kind==12||kind==13||kind==14;
  bool loose=kind==6||kind==8||kind==16;
  bool eye=kind==4;
  int band=int(tag*63.);
  float accent=bands[band/4][band%4];
  float t=fract(q+volume.w);
  float u=(span.y+t)/span.z;
  float wave=time*(1.82+.37*tag)-u*7.3+tag*11.;
  float angle=6.2831853*a;
  float swirl=sin(wave+angle*2.)+.53*sin(1.73*wave-3.*angle);
  float filigree=sin(17.*angle+5.*u+1.74*swirl);
  angle+=.19*swirl+.06*sin(6.*wave+angle);
  float age=fract(e+time*(.22+.16*d));
  float air=sin(age*3.141593);
  float scatter=pow(c,5.)*air*air;
  float rhythm=accent*.34+signal.w*.17+burst*.54+cry*.32;
  // 粒子分布覆盖整个椭圆，边缘随气流松开。每一颗都沿相同的关节曲线运动。
  float r=sqrt(b)*(.986+.168*swirl+.138*filigree+.29*(d-.5));
  r+=scatter*(.42+rhythm);
  if(plume||kind==1||kind==2)r=sqrt(b)*(.946+.08*swirl+.062*filigree)+scatter*(.24+rhythm);
  if(eye)r=sqrt(b)*.76;
  vec2 disk=r*vec2(cos(angle),sin(angle));
  float scale=eye?.001:(.005+.095*volume.y)*(loose?1.68:1.);
  float eddy=time*.93+21.*tag+u*4.1;
  vec3 flow=vec3(-.36*swirl,sin(eddy+angle*1.6),cos(eddy*1.32-angle))*(.23+.77*b)*scale;
  float away=scatter*(loose||plume?.068+.152*u:.048)*(.59+rhythm);
  if(!eye)flow+=away*vec3(-1.17,.76*sin(eddy+4.*age),.93*cos(eddy-4.*age));
  if(loose||plume)flow+=u*u*(.047+.047*accent)*vec3(-scatter,.74*cos(wave+d),sin(wave+a));
  vec3 start=sampleSection(int(section),u,disk,flow,accent);
  vec3 end=sampleSection(int(section)+1,u,disk,flow,accent);
  vec3 p=mix(start,end,t);
  float w=camera.y-p.z;
  depth=p.z;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*w-.08,w);
  vec4 delta=9.*(beats-.09-u*.63);
  float beat=dot(exp(-delta*delta),vec4(1.));
  float breath=.5+.5*sin(wave+1.02*swirl);
  float current=pow(.5+.5*filigree,3.);
  float hot=pow(.5+.5*sin(wave*1.31+3.*angle+8.*tag),4.);
  vec3 flame=vec3(1.,.253,.012),pale=vec3(1.,.846,.54);
  vec3 color=mix(flame,vec3(1.,.558,.105),.15+.56*breath+.22*tag);
  float density=.168+.29*current+.27*hot;
  if(kind==0||kind==9){
    float scales=fract(19.*u+.3*cos(16.*angle)+.24*swirl);
    density*=.51+1.26*pow(scales,4.);
    if(kind==9){
      color=mix(vec3(1.,.057,.009),vec3(1.,.43,.085),.21+.68*hot);
      density*=1.91;
    }
  }
  if(kind==1||kind==15){
    density*=mix(.61,1.72,bird);
    color=mix(flame,pale,.16+.26*current+.24*hot);
    if(kind==15)color*=vec3(.65,.36,.24);
  }
  if(kind==2){color=mix(flame,pale,.76);density*=.89;}
  if(kind==7){color=vec3(.83,.039,.011);density*=.36;}
  if(eye){color=vec3(1.,.656,.12);density=.33*(1.-.76*b);}
  if(loose){
    density*=(kind==8?1.69:.77)*(.73+hot)*(1.-.86*u*u);
    color=mix(color,pale,hot);
    if(bird>.5)color=mix(vec3(1.,.009,.017),flame,.23+hot*.68);
  }
  if(plume){
    float x=abs(disk.x);
    float barb=fract(u*(kind==13?47.:27.)-x*2.87+.196*swirl);
    float shaft=exp(-x*18.);
    float edge=smoothstep(.78,1.21,x);
    float tip=smoothstep(.26,1.,u);
    color=mix(vec3(.97,.005,.033),vec3(1.,.126,.021),tag);
    color=mix(color,vec3(1.,.52,.087),clamp(.84*tip*hot+.78*shaft+.57*edge,0.,1.));
    if(kind==11)color=mix(flame,pale,.49*hot+.41*tip);
    density*=.57+1.2*pow(barb,5.)+3.24*shaft+1.63*edge+.29*hot;
    if(kind==11)density*=1.34;
    if(kind==13){
      float ring=length(vec2((u-.844)*11.4,x*1.52));
      float ember=exp(-abs(ring-.79)*7.)+.7*exp(-ring*3.);
      color+=pale*ember;
      density+=.73*ember;
    }
  }
  float gleam=pow(max(0.,sin(time*2.7+628.*e)),6.);
  float bright=step(.979,d);
  color=mix(color,pale,.68*bright*gleam);
  float grain=pow(d,2.);
  float zoom=camera.x/870.*camera.y/max(.341,w);
  float size=(1.36+.62*c+.51*grain+bright*(.57+1.13*gleam))*zoom;
  float diameter=clamp(size,1.04,3.63+bright*1.92);
  gl_PointSize=diameter;
  float gain=clamp(size/diameter,.28,2.42);
  density*=.39+grain*1.23+bright*gleam*1.93;
  density*=.69+.36*breath+.27*beat+.22*accent+.27*cry;
  light=color*density*fade*volume.z*gain*gain*(1.-.7*scatter);
}
