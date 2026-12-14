uniform float scatter,dance;
in vec3 fabric;
out vec4 rgba;
void main(){
  float s=fabric.x,x=fabric.y,lane=fabric.z;
  float t=pathTime;
  float value=level(63.*s);
  float pattern=sin(17.*s+lane*2.-1.8*t);
  float weave=.5+.5*sin(33.*x+pattern*6.+4.*cos(24.*s+lane-t));
  float fold=.5+.5*cos(7.2*x+8.*s+pattern*3.2+sin(7.*s-2.*t+lane));
  float inner=.5+.5*sin(x*92.+34.*s+4.*fold);
  float gold=bell(22.*(abs(x)-.947))+.43*bell(31.*(abs(x)-.76));
  float petals=bell(22.*(abs(x)-.465-.13*sin(187.*s+x*2.)))*.31;
  float peak=wave(1.4*s);
  float light=pow(.5+.5*sin(28.*s-t*2.+lane),12.);
  vec3 c=mix(vec3(.013,.48,.62),vec3(.048,.94,.81),fold);
  vec3 flame=mix(vec3(.85,.045,.018),vec3(1.,.4,.09),fold);
  if(abs(lane-1.5)<.8)c=flame;
  c=mix(c,ivory,.16*weave);
  float end=(1.-smoothstep(.58,1.,s))*smoothstep(.0,.09,s);
  vec3 thread=mix(amber,ivory,.33+.45*fold);
  vec3 v=c*(.029+.134*pow(fold,3.)+.031*inner*weave+.047*abs(x));
  v+=thread*(gold+petals)*(.13+.37*fold+.5*light+.22*peak);
  rgba=vec4(v*end*(.78+.5*value+.23*peak+.21*surge)*(1.-.88*scatter)*(lane>=2.?.55:1.),1.);
}
