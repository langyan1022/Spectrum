in vec2 uv;
out vec4 rgba;
void main(){
  vec2 p=(uv-.5)*viewport/min(viewport.x,viewport.y);
  vec2 sky=rot(-.18-.009*pathTime)*p+look.xy*.063;
  vec3 bg=heavens(1.1*sky);
  float r=length(p);
  float a=atan(p.y,p.x);
  bg+=ice*bell((r-.34)*7.)*.077;
  float rays=pow(.5+.5*cos(a*28.-pathTime),36.);
  bg+=ice*surge*rays*bell((r-.42)*9.)*.117;
  float ru=fract(a/TAU*260.+pathTime*.51);
  float tick=bell((ru-.5)*5.)*bell((r-.462)*174.);
  bg+=ivory*(tick*.176+.11*bell((r-.464)*621.)+.067*bell((r-.472)*710.))*(.89+kick*.45);
  rgba=vec4(bg,1.);
}
