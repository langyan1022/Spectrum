in vec3 position;
out vec2 stroke;
flat out vec3 shade;
void main(){
  procession();
  float t=position.y+.5;
  stroke=vec2(position.x,t);
  float rush=flight*(.51+across.w);
  vec3 path=axis.xyz*(.25+1.86*rush);
  vec3 p=anchor.xyz-.27*axis.xyz-path*t+across.xyz*position.x*(.091+.11*t);
  shade=mix(sun,jade,axis.w)*(.47+.89*rush)*radiance;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
