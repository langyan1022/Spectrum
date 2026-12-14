// 远处两列剑影沿空间曲线穿过云层，随主阵归拢。
vec3 streamPath(float u,float lane,float side,float seed){
  float t=2.*u-1.;
  float v=flow*.32+lane*1.3;
  float x=t*3.71;
  float y=-.62+.21*sin(t*6.1+v)+.61*t*t+.124*lane;
  float z=-.49+sin(t*4.4+v*.59)*1.19+.25*lane;
  float angle=TAU*(u+.108*lane)+spin*.71+side*PI;
  float r=.94+.57*seed+.2*lane;
  vec3 field=vec3(side*x,y+.17*t*side,z-.54*side);
  vec3 vortex=vec3(r*cos(angle),r*sin(angle)*.88,.86*sin(angle*2.+lane));
  vec3 p=mix(field,vortex,smoothstep(.0,1.,flight+.44*ring));
  p.y+=.045*sin(17.*u+v)*lane;
  p*=1.-focus*.58;
  p.x*=narrow;
  return p;
}
