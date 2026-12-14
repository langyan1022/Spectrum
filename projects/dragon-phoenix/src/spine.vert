#version 300 es
precision highp float;
uniform mat4 rings[58];
uniform vec2 camera,screen;
uniform vec4 signal,beats;
uniform float time,fade,burst,cry,lengthScale;
out vec3 light;
out float depth;
uint hash(uint x){
  x=(x^(x>>16u))*0x7feb352du;
  x=(x^(x>>15u))*0x846ca68bu;
  return x^(x>>16u);
}
float rand(uint n){return float(hash(n))*(1./4294967296.);}
void main(){
  uint id=uint(gl_VertexID);
  float a=rand(id+334102u),b=rand(id+1378163u),c=rand(id+1103321u);
  float q=rand(id+68235u),h=rand(id+910771u),e=rand(id+529245u);
  float u=1.-pow(1.-q,1.22);
  float theta=a*6.2831853;
  bool crest=id>=390000u;
  float gilding=0.;
  if(crest){
    uint mark=id-390000u;
    float i=float((mark/54u)%18u);
    float j=float(mark/(54u*18u));
    float s=(float(mark%54u)+b)/27.-1.;
    float arc=1.-s*s;
    float axial=j+.5*mod(i,2.)+.66*arc+.058*(e-.5);
    u=.019+.941*(axial/69.)*(1.15-.15*axial/69.);
    theta=.349066*(i+.515*s+.037*(c-.5));
    gilding=arc*(.49+.51*sin(1.391*i+6.524*j+time*2.14));
  }
  float phase=u*16.-time*2.36;
  float stream=sin(phase+theta*3.)+.38*sin(phase*2.24-theta*4.);
  float row=floor(22.*a);
  float side=fract(22.*a)-.5;
  float belly=smoothstep(.62,.94,cos(theta));
  float tile=u*(53.+14.*u)+mix(fract(row*.5)+side*side*1.44,.4*cos(theta),belly);
  float edge=pow(1.-abs(fract(tile)-.87),16.);
  float vein=pow(.5+.5*sin(6.*theta+stream*2.+phase),7.);
  float r=.24+.74*pow(b,.37)+.13*(c-.5)+.054*stream;
  float tendril=pow(h,6.)*(.29+.71*pow(sin(phase+theta),2.));
  r+=tendril*(.4+.16*signal.w+.84*burst+.28*cry);
  float drift=.046*stream+.062*edge;
  if(crest){
    tendril=0.;
    drift=.051*sin(19.*u-1.98*time+theta);
    r=1.014+.041*stream+.041*(h-.5);
  }
  float s=min(56.999,57.*u);
  int i=int(s);
  float f=fract(s);
  mat4 basis=rings[i]*(1.-f)+rings[i+1]*f;
  vec3 radial=cos(theta+drift)*basis[1].xyz+sin(theta+drift)*basis[2].xyz;
  vec3 p=basis[3].xyz+radial*r;
  p+=lengthScale*basis[0].xyz*(.0023*stream+.0017*edge-.027*tendril);
  float w=camera.y-p.z;
  depth=p.z;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*w-.08,w);
  vec4 delta=(u-1.04*beats)*10.;
  float beat=dot(exp(-delta*delta),vec4(1.));
  float flicker=.5+.5*sin(37.*u+theta*5.-time*4.11+6.28*e);
  float pin=step(.971,c);
  float size=(1.51+.89*e+pin*1.82*flicker)*camera.x/873.*camera.y/max(.48,w);
  if(crest)size*=.82;
  gl_PointSize=clamp(size,1.,4.3+1.7*pin);
  float scale=clamp(size/gl_PointSize,.31,2.39);
  float m=.091+.16*belly+.25*vein+.36*edge+.048*stream+.48*pin*flicker;
  if(crest)m=.057+.51*gilding+.24*vein+.18*beat;
  m*=.59+.58*flicker+.61*beat+.29*signal.x+.53*cry;
  m*=fade*(1.-smoothstep(.65,1.,u))*(1.-.63*tendril);
  vec3 color=mix(vec3(1.,.218,.009),vec3(1.,.764,.285),.17+.23*vein+.34*edge+.16*belly+.21*c);
  if(crest)color=mix(vec3(1.,.341,.021),vec3(1.,.875,.44),.22+.78*gilding);
  light=color*m*scale*scale;
}
