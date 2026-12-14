#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D layer;
out vec4 result;
void main(){
  vec2 off=.96/vec2(textureSize(layer,0));
  vec2 flip=vec2(off.x,-off.y);
  vec3 color=texture(layer,uv).rgb*4.;
  color+=texture(layer,uv+off).rgb+texture(layer,uv-off).rgb;
  color+=texture(layer,uv+flip).rgb+texture(layer,uv-flip).rgb;
  result=vec4(color*.125,1.);
}
