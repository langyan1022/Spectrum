precision highp float;
precision highp int;
const float TAU=6.28318530718;
const float PI=3.14159265359;
uniform vec2 screen;
uniform float time,flow,turn,kick,bass,mid,air,radius,core,burst,accent,age;
uniform float bands[64];
uniform float levels[64];
uniform vec3 spread;
uniform float octave[8];
uniform vec4 beats;
uniform vec2 selectId;
uniform mat3 guaPose,hexPose,fishPose;
uniform vec2 tide;
uniform mat4 modelViewMatrix,projectionMatrix;
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec2 dir(float a){return vec2(cos(a),sin(a));}
vec2 ringPoint(vec2 local,bool inside){
  if(inside)return (guaPose*vec3(local,0.)).xy;
  return (hexPose*vec3(local,0.)).xy;
}
float polarity(vec2 p){return dot(normalize(p),dir(turn+.5*PI));}
float lure(vec2 p){return pow(min(1.,abs(polarity(p))),12.);}
vec3 eyePosition(float side){
  vec2 xy=dir(turn+PI*.5+side*PI)*.5;
  return vec3(xy,.295)*core+vec3(0,0,.034);
}
float sq(float x){return x*x;}
vec2 sq(vec2 v){return v*v;}
float noise21(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(noise21(i),noise21(i+vec2(1,0)),f.x),
             mix(noise21(i+vec2(0,1)),noise21(i+vec2(1)),f.x),f.y);
}
vec3 tint(float side,float heat){
  vec3 fire=mix(vec3(1.,.281,.027),vec3(1.,.91,.59),heat);
  vec3 ice=mix(vec3(.008,.321,.84),vec3(.749,1.,1.),heat);
  return mix(fire,ice,side);
}
float pulse(float d){
  vec4 b=abs(beats-d);
  return dot(1.-smoothstep(vec4(.0),vec4(.133),b),vec4(1.,.72,.5,.33));
}
float atSector(float s){return 1.-step(.3,abs(s-selectId.x));}
float atBand(float b){return 1.-step(.3,abs(b-selectId.y));}
float sweep(float r,float a){
  float front=age*1.53-r-.091*cos(2.*a+turn*2.);
  return accent*exp(-sq(front/.25));
}
float ebb(float r){
  return accent*exp(-sq((age-1.72+.58*r)/.19));
}

