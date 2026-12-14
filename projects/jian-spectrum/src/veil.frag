in vec3 st;
in float energy;
out vec4 rgba;
void main(){
  float u=st.x;
  float t=st.y;
  float knot=14.*u-2.35*flow;
  float d=t-.14*sin(knot);
  float wind=mist(vec2(u*6.-flow,25.*d));
  float wisp=.072*hill(d,.53)+.42*hill(d,.051)+.14*hill(d+.45,.035)+.09*hill(d-.63,.03);
  float thread=pow(.5+.5*sin(57.*d+2.*cos(knot)),7.)*.071;
  float shine=(.69+wind*.65)*(.71+.34*air+.48*light+.46*pulse(.28*u));
  vec3 color=mix(sun,jade,st.z)+.13*moon;
  rgba=vec4(color*(wisp+thread)*shine*energy,1.);
}
