in vec3 N,P;
out vec4 rgba;
float rule(float a){
  float w=max(.004,fwidth(a));
  return 1.-smoothstep(.003,.003+w,abs(fract(a)-.5));
}
void main(){
  float r=length(N.xy),z=max(.0,N.z);
  vec2 pos=vec2(atan(P.z,P.x)/TAU,asin(clamp(P.y,-.99999,.99999))/PI);
  float v=cloud(P.xy*2.8+P.z*.71+vec2(.0,pathTime*.093));
  float f=cloud(P.yz*7.+P.x*4.+v*3.);
  float halo=exp(-abs(.95-r)*12.);
  vec3 hue=mix(vec3(.016,.079,.23),vec3(.072,.79,.87),sat(v*f*2.+.51*halo));
  vec3 color=hue*(.17+v*.89+.33*mid);
  float mist=bell((v-.63)*16.);
  color+=vec3(.69,.51,.22)*mist*(.27+.72*f);
  float lines=rule(pos.x*24.)+rule(pos.y*12.);
  color+=ivory*lines*(.07+.25*z);
  color+=stars(pos,49.,.52,1.)*2.14;
  color+=vec3(.28,.88,1.)*(.28*halo+.85*pow(r,17.));
  color+=ivory*bell(r*8.)*1.86+ice*bell(r*3.)*(.65+.53*surge);
  color+=ice*bell(N.y*72.)*bell(N.x*2.2)*.84;
  rgba=vec4(color,1.);
}
