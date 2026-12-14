vec3 spiral(float u,float lane,float side){
  float bend=pow(max(0.,sin(PI*u)),.79);
  float angle=u*TAU*1.28-flow*1.12+side*PI+.22*lane+.17*sin(u*15.+lane*1.5-flow);
  float r=.196+.042*sin(u*9.+side*2.+flow)+.095*charge+.165*focus+.066*lane;
  vec2 arc=dir(angle)*r*bend*(1.+.51*advance);
  return vec3(arc.x,mix(-.956,.395,u)+.027*bend*lane,arc.y+.09*pow(u,7.));
}
float translucence(vec3 p){
  return (.045+.955*smoothstep(.037,.145,abs(p.x)))*(1.-.5*advance);
}
