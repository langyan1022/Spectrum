in vec3 power;
in float star;
out vec4 rgba;
void main(){
  vec2 v=2.*gl_PointCoord-1.;
  float d=dot(v,v);
  if(d>1.)discard;
  float profile=sq(1.-d);
  if(star>.5){
    vec2 p=abs(v);
    profile=1.83*exp(-169.*d)+.43*exp(-6.5*sqrt(d))+.63*exp(-p.x*5.-p.y*104.)+.4*exp(-p.y*7.-p.x*111.);
  }
  rgba=vec4(power*profile,1.);
}
