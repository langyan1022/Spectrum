in vec3 N,P;
uniform float order;
out vec4 rgba;
void main(){
  vec3 n=normalize(N);
  float rim=pow(1.-sat(abs(n.z)),.73);
  float light=dot(n,normalize(vec3(-.61,.7,.19)));
  vec3 hue=order<1.5?vec3(1.,.211,.047):order<2.5?jade:order<3.5?ice:order<4.5?amber:vec3(.57,.18,.92);
  float bands=noise(vec2(P.z+time*.33,P.y*6.+noise(P.xz*4.)));
  vec3 color=hue*(.37+.64*bands+.74*light+.57*level(order*12.));
  float fx=pow(sat(dot(n,normalize(vec3(-.51,.45,.82)))),32.);
  float trim=bell((abs(P.z)-.29)*31.);
  color+=ivory*(rim+.83*trim+.171*surge)+vec3(2.33)*fx;
  rgba=vec4(color,1.);
}
