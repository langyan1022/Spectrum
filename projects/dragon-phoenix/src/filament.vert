#version 300 es
#define RAY 0
precision highp float;
precision highp sampler2D;
layout(location=0) in vec4 track;
layout(location=1) in vec4 seed;
uniform sampler2D sections;
uniform mat4 joints[48];
uniform vec4 bands[16],signal,beats;
uniform vec2 screen,camera;
uniform float time,fade,burst,bird;
out vec3 light;
out float depth;
#include <flutter>
float hash(float a){
  vec3 v=fract(a*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
vec3 locate(int row,float t,vec2 uv,float accent,vec3 drift){
  ivec2 at=ivec2((row%128)*3,row/128);
  vec4 center=texelFetch(sections,at,0);
  vec4 a=texelFetch(sections,at+ivec2(1,0),0);
  vec4 b=texelFetch(sections,at+ivec2(2,0),0);
  vec3 p=flutter(center.xyz+a.xyz*uv.x+b.xyz*uv.y,t,track.z,track.w,accent);
  vec4 local=vec4(p+drift,1.);
  return mix(joints[int(center.w)]*local,joints[int(a.w)]*local,b.w).xyz;
}
void main(){
  int kind=int(track.z);
  float tag=track.w;
  int band=int(tag*63.);
  float accent=bands[band/4][band%4];
  float h=seed.x,phase=6.2831853*seed.y;
  float lengthScale=min(1.,seed.z*.71);
  bool tuft=kind==6||kind==16||kind==8||kind==13||kind==12||kind==10||kind==11;
  bool hot=kind==1||kind==2||kind==8||kind==11;
  float id=float(gl_VertexID);
  float scatter=0.,pin=0.;
  float clock=(1.83+.65*h)*time;
#if RAY
  float t=id/48.;
#else
  float f=hash(544.7*h+id);
  float t=fract((id+f)/74.+time*(.149+.094*h));
  scatter=hash(717.8*seed.y+id);
  scatter=scatter*scatter*scatter;
  pin=step(.974,f);
#endif
  float wave=sin(7.2*t-clock+phase)+.51*sin(13.41*t+.68*clock+tag*15.);
  float angle=phase+wave*.24+.42*scatter;
  float spread=tuft?.36:.152;
  float radius=.877+.285*h+spread*wave*.29+scatter*.55;
  vec2 ellipse=radius*vec2(cos(angle),sin(angle));
  float curl=phase+4.4*t-clock*.82;
  vec3 air=vec3(-.68+.28*wave,sin(curl)+.54*sin(2.34*curl),cos(curl+.85));
  float fly=smoothstep(.33,1.,t);
  float scale=lengthScale*(tuft?.13+.22*fly:.043);
  vec3 drift=air*scale*(.06+.53*h*h+scatter*.89+.34*accent)*t;
  if(tuft)drift.x-=fly*fly*lengthScale*(.021+.46*h*h+.15*accent+.36*burst);
  drift+=scatter*vec3(-.36,.145*cos(clock+phase),.174*sin(clock+tag*43.))*lengthScale*(.4+t+.31*burst);
  bool feather=bird>.5&&kind>=10&&kind<=14;
  bool shaft=feather&&h>.82;
  if(shaft){
    ellipse=vec2(.18*(h-.91)+.047*wave,sign(sin(phase))*1.13);
    drift*=.17;
  }
  if(feather&&h<.26){
    ellipse=vec2(sign(cos(phase))*(.97+.04*wave),.25*sin(phase));
    drift*=.33;
  }
  float p=t*track.y;
  int i=min(int(p),int(track.y)-1);
  int start=int(track.x)+i;
  vec3 a=locate(start,t,ellipse,accent,drift);
  vec3 b=locate(start+1,t,ellipse,accent,drift);
  vec3 world=mix(a,b,p-float(i));
  float dz=camera.y-world.z;
  depth=world.z;
  gl_Position=vec4(2.*world.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*dz-.08,dz);
  float pulse=.5+.5*sin(11.73*t-2.64*clock+tag*97.+phase);
  float flare=pow(pulse,6.);
  float glow=.42+.58*pow(.5+.5*cos(2.11*clock-4.2*t+44.*h),2.);
  float ends=smoothstep(.0,.153,t)*(1.-smoothstep(tuft?.52:.77,1.,t));
  float warm=hot?.59+.35*h:.17+.7*h*h;
  vec3 gold=mix(vec3(1.,.335,.019),vec3(1.,.875,.468),warm);
  vec3 red=mix(vec3(.83,.002,.032),vec3(1.,.08,.023),warm);
  if(hot||h>.94||kind==9)red=mix(red,vec3(1.,.62,.32),.68);
  vec3 color=mix(gold,red,bird);
  if(shaft)color=mix(vec3(1.,.242,.026),vec3(1.,.724,.26),pulse);
  if(feather&&h<.26)color=mix(red,vec3(1.,.48,.068),.42+.41*flare);
  color+=vec3(.23,.37,.24)*flare*(.29+.78*h)*(1.-.67*bird);
  vec4 span=10.*(.054+t*.64-beats);
  float front=dot(exp(-span*span),vec4(1.));
  float strength=glow*ends*(.42+.44*pulse+.8*flare)*(.61+.23*signal.y+.37*accent+.34*burst+.46*front);
  float projection=camera.x/880.*camera.y/max(.49,dz);
#if RAY
  strength*=mix(.036,.61,pow(h,6.))*(hot?1.57:1.)*min(1.23,projection);
#else
  gl_PointSize=clamp((1.37+.89*scatter+pin*1.56)*projection,1.13,3.66+pin*1.81);
  strength*=min(1.,.17+seed.z*.56)*(.29+pin*1.73)*(1.-.59*scatter);
#endif
  if(shaft)strength+=.61*glow*(.62+flare)*sin(t*3.02)*min(1.25,projection);
  if(kind==16)strength*=2.2;
  if(kind==1||kind==2)strength*=mix(.65,1.52,bird);
  light=color*strength*fade;
}
