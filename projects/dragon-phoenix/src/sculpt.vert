#version 300 es
precision highp float;
layout(location=0) in vec3 rest;
layout(location=2) in vec4 detail;
layout(location=3) in vec3 weights;
uniform mat4 joints[48];
uniform vec2 camera,screen;
uniform float time,burst,bird;
uniform vec4 signal;
uniform vec4 bands[16];
#include <flutter>
void main(){
  mat4 model=joints[int(weights.x)]*(1.-weights.z)+joints[int(weights.y)]*weights.z;
  int band=int(detail.w*63.);
  float accent=bands[band/4][band%4];
  vec3 world=(model*vec4(flutter(rest,detail.x,detail.z,detail.w,accent),1.)).xyz;
  float w=camera.y-world.z;
  gl_Position=vec4(2.*world.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*w-.08,w);
}
