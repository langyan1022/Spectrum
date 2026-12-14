#version 300 es
precision highp float;
in vec3 light;
out vec4 result;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  float a=max(0.,1.-dot(uv,uv));
  result=vec4(light*a*a,0.);
}
