in vec2 q;
uniform float side;
out vec4 rgba;
void main(){
  vec2 p=q/(.34+.034*kick+.062*burst+.029*tide.y);
  float d=length(p);
  float a=atan(p.y,p.x);
  float z=sqrt(max(0.,1.-d*d));
  float v=sin(4.*a+15.*d-flow*3.);
  float edge=exp(-abs(d-1.)*35.);
  float corona=pow(.5+.5*v,2.)*exp(-abs(d-.86)*4.5);
  float rays=exp(-abs(p.x)*1.91-abs(p.y)*70.)+.42*exp(-abs(p.x)*103.-abs(p.y)*3.);
  vec3 color=tint(1.-side,.04+.81*sq(z));
  color*=1.06*sq(z)+1.21*edge+.81*corona+.47*exp(-1.3*d);
  color+=vec3(1.,.97,.85)*(2.7*exp(-14.*d*d)+2.6*rays);
  color+=tint(side,.74)*.51*exp(-abs(d-1.23)*43.);
  rgba=vec4(color*(1.-smoothstep(.68,.99,length(q)))*(1.+.57*kick+.44*burst+.54*tide.y+1.3*ebb(.08)),1.);
}
