#version 300 es
precision highp float;
uniform vec2 camera,screen;
uniform mat4 rings[58];
void main(){
  int row=gl_VertexID/49;
  float v=float(gl_VertexID%49)/48.;
  float a=6.2831853*v;
  mat4 bone=rings[row];
  vec3 r=bone[1].xyz*cos(a)+bone[2].xyz*sin(a);
  vec3 p=bone[3].xyz+r;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*(camera.y-p.z)-.08,camera.y-p.z);
}
