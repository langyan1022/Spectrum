in vec3 local,eyeSpace;
in vec2 path;
uniform float side;
out vec4 rgba;
void main(){
  vec3 normal=cross(dFdx(eyeSpace),dFdy(eyeSpace));
  vec3 n=normal/max(length(normal),1.e-12);
  float edge=pow(max(0.,1.-abs(n.z)),1.86);
  float y=path.y*TAU;
  float u=path.x;
  float d=length(local.xy-vec2(0.,.5));
  vec2 stream=vec2(u*4.8-flow*.26,cos(y)*4.+sin(12.*u-flow));
  float a=noise(stream);
  float b=noise(stream*vec2(1.32,4.68)+a*2.6);
  float c=noise(stream*vec2(4.26,26.)+b*4.);
  float wisps=pow(.26*a+.38*b+.36*c,3.);
  float light=.5+.5*dot(n,normalize(vec3(.38,.75,.85)));
  float airiness=mix(.95,.36,side);
  float gleam=.012+.026*light+.296*edge+wisps*(.51+mid*.34);
  float response=pulse(.28*u);
  vec3 value=tint(side,clamp(.23+.35*edge+.59*wisps,0.,1.))*gleam*(1.+response*.85);
  value*=.57+.43*smoothstep(-.05,.2,local.z);
  value*=mix(airiness,.91,edge);
  value*=smoothstep(.116,.238,d);
  value*=1.-.9*smoothstep(.79,1.,u);
  rgba=vec4(value,1.);
}
