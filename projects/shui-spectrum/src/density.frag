in float mass;
in float detail;
out vec4 rgba;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  if(r>=1.)discard;
  float h=sq(1.-r)*mass;
  if(reflection>.5)rgba=vec4(spring(variant)*h*(.28+.38*detail),0.);
  else rgba=vec4(h,h*variant,h*detail,0.);
}
