uniform highp sampler2D ribbon;
uniform float scatter,modern,partner;
uniform vec3 hue,trim;
in vec4 aSeed;
out vec3 power;
out float star;
vec3 positionAt(float t,float side){
  float index=min(62.99,t*63.);
  ivec2 p=ivec2(int(index),int(side));
  return mix(texelFetch(ribbon,p,0).xyz,texelFetch(ribbon,p+ivec2(1,0),0).xyz,fract(index));
}
void main(){
  vec4 r=aSeed;
  float side=step(.5,r.w),s=fract(r.x-flow*.037);
  float x=2.*r.y-1.,seed=41.*r.z+193.*r.w;
  float curl=s*6.5+flow*1.23+side*PI;
  vec3 p=positionAt(s,side);
  float level=levels[int(63.*s)],wave=pulse(s*1.31);
  float fabric=mix(x,sign(x)*.91,step(.51,r.z)*.87);
  float width=(.04+.098*sin(PI*s)+.047*level+.04*wave)*(1.-.52*modern)*smoothstep(0.,.14,s);
  p+=vec3(.17*cos(curl),cos(curl),sin(curl))*width*fabric;
  float glitter=pow(.5+.5*sin(time*3.+seed*4.+s*31.),7.);
  float burst=pow(abs(x),9.)*(.027+.078*level+.18*wave+.099*accent);
  p+=vec3(sin(seed+time*1.7),cos(seed+time),sin(seed*2.-time))*(burst+.006+.031*pow(r.z,9.));
  float fade=(1.-smoothstep(.38,1.,s))*(1.-scatter)*visible*(1.-.35*partner);
  vec3 c=mix(hue,trim,smoothstep(.46,.98,r.z));
  float val=.067+.086*level+glitter*(.49+.44*wave+.32*air);
  star=step(.94,glitter)*step(.89,r.z);
  power=c*fade*val*(1.+star);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(radius*(.0036+.002*r.z+.027*star)*5.3/max(1.,-eye.z)*(1.-.44*reflection),1.,40.);
}
