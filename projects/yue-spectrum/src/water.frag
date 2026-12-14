in vec2 loc;
out vec4 rgba;
void main(){
  if(reflection>.5)discard;
  float r=length(loc);
  float a=atan(loc.y,loc.x);
  float petal=.22+.35*sq(cos(4.*a+flow*.57));
  float h=mist(loc*vec2(16.,69.)+flow);
  float ripple=sin(r*66.-flow*8.+h*6.);
  float ring=hill(r-petal-.03*sin(a*16.+flow),.021)+.51*hill(r-1.51*petal,.016);
  float trail=hill(r-.502-.07*ripple,.011)+.7*hill(r-.833-.02*ripple,.012);
  float wave=.41*pulse(1.29*r);
  float glow=hill(r,.62)*(.36+.39*bloom+.38*accent)*(.53+.57*h);
  vec3 c=(pearl*(.41*ring+.23*trail+.72*wave)+tint*(.61*wave+glow))*(.29+.63*h+.32*ripple);
  rgba=vec4(c*(1.-smoothstep(.71,1.66,r))*visible*(1.-leap*2.),0.);
}
