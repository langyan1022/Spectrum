precision highp float;
precision highp int;
const float PI=3.141592653589793;
const float TAU=2.*PI;
uniform mat4 modelViewMatrix,projectionMatrix;
uniform float time,flow,age,count,trio,bloom,energy,push,accent,quietMotion,flash;
uniform float bass,kick,air,mid,radius,hover;
uniform float reflection,groove;
uniform float variant,force,handSpeed,confluence;
uniform float visible,leap,speed,sway,trail,phase,mirror;
uniform vec2 screen,shift;
uniform float levels[64];
uniform vec4 beats;
const vec3 sun=vec3(1.,.434,.087);
const vec3 gold=vec3(1.,.746,.312);
const vec3 jade=vec3(.047,.645,.766);
const vec3 skyBlue=vec3(.41,.867,1.);
const vec3 moon=vec3(1.,.969,.77);
const vec3 cyan=vec3(.035,.815,1.);
const vec3 indigo=vec3(.003,.024,.105);
const vec3 ember=vec3(1.,.25,.029);
float sat(float x){return clamp(x,0.,1.);}
vec3 safe(vec3 v){return v*inversesqrt(max(dot(v,v),1.e-15));}
float sq(float x){return x*x;}
float hill(float x,float w){return exp(-sq(x/w));}
vec2 dir(float a){return vec2(cos(a),sin(a));}
mat2 rot(float a){vec2 v=dir(a);return mat2(v,v.yx*vec2(-1.,1.));}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float mist(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float pulse(float r){
  vec4 d=abs(beats-r);
  return dot(1.-smoothstep(vec4(0.),vec4(.155),d),vec4(1.,.64,.335,.17));
}
vec3 spring(float index){
  vec3 blue=vec3(.022,.784,1.);
  vec3 lilac=vec3(.49,.376,1.);
  vec3 green=vec3(.025,.964,.619);
  return mix(mix(lilac,blue,smoothstep(.02,.48,index)),green,smoothstep(.52,.98,index));
}
float bandAt(float x){
  float at=sat(x)*62.999;
  int i=int(at);
  return mix(levels[i],levels[i+1],smoothstep(0.,1.,fract(at)));
}
