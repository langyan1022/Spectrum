in vec3 position;
#ifndef FORMATION
in vec4 anchor,axis,across;
#endif
out vec3 local;
flat out vec4 key;
flat out float strength;
void main(){
  #ifdef FORMATION
  procession();
  strength=radiance;
  #else
  strength=1.;
  #endif
  local=position;
  vec3 forward=normalize(cross(across.xyz,axis.xyz))*length(across.xyz);
  vec3 p=anchor.xyz+axis.xyz*(position.y-.5)+across.xyz*position.x+forward*position.z;
  float id=float(gl_InstanceID);
  float wave=pulse(.1+.24*fract(id*.618)+.13*axis.w);
  key=vec4(anchor.w,axis.w,wave,across.w);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
