in vec2 coord;
out vec4 rgba;
void main(){
  vec4 f=sampleField(coord);
  float d=max(f.x,f.y);
  if(d<=-3.95)discard;
  vec2 p=(coord-.5)*vec2(1,-1);
  float silk=smoothstep(-1.,1.,f.y-f.x);
  vec3 pigmentNow=pigment(p,silk,f.z,.54);
  float l=level(63.*(1.-coord.y));
  float trim=bell((d-.17)*3.7);
  float lace=pow(.5+.5*sin(d*2.4+time*1.8),10.)*exp(-.13*abs(d));
  float light=.67+.51*noise(p*vec2(78,42)+time*.38);
  float fold=length(vec2(dFdx(f.z),dFdy(f.z)));
  float gauze=smoothstep(-.8,1.,d)*(.012+2.7*fold+.068*lace);
  vec3 stroke=mix(pigmentNow,ivory,.39)*trim*(.81+.16*l);
  vec3 c=stroke+pigmentNow*(gauze+.108*exp(-.84*abs(d))+.045*lace);
  rgba=vec4(c*light*(1.+.21*l+kick*.16)*(1.-smoothstep(.01,.53,scatter)),1.);
}
