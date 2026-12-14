in vec2 uvSilk;
in float mask,response;
uniform int wing;
out vec4 rgba;
void main(){
  float t=flow*.52-float(wing)*11.;
  // 曲面掠过视线时，三角形边缘的插值可能越过纹理边界。
  vec2 coords=clamp(uvSilk,0.,1.);
  float u=coords.x,v=coords.y;
  float a=noise(vec2(u*7.-t,v*5.+t*.41));
  float b=noise(vec2(u*12.-t,a*2.1+v*12.));
  float c=noise(vec2(u*21.-t*1.8,v*57.+b*2.4));
  float plume=pow(.27*a+.38*b+.35*c,3.);
  float g=v*4.+a*.49+.11*b+.17*sin(u*11.-t);
  float streak=pow(.5+.5*cos(g*TAU),23.);
  float edge=pow(max(0.,4.*v*(1.-v)),2.47);
  float fine=pow(.5+.5*cos(g*TAU*5.+b*3.),9.);
  float bright=.65*plume+.132*streak+.053*fine+.024;
  float side=float(wing%2);
  if(wing<4)side=mix(side,1.-side,smoothstep(-.67,.67,sin(.61-turn)));
  vec3 value=tint(side,.036+.52*plume+.28*streak);
  if(wing>=4){
    bright+=.34*pow(.5+.5*cos(g*TAU*2.+a*2.),38.);
    value*=mix(vec3(1.2,.89,.68),vec3(.62,1.26,1.3),side);
  }
  rgba=vec4(value*bright*edge*mask*(.91+response+.54*air),1.);
}
