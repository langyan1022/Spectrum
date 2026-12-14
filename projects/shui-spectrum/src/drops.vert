in vec4 aSeed;
#ifdef GLEAM
out vec3 power;
out float star;
#else
out float mass;
out float detail;
#endif
void main(){
  vec4 r=aSeed;
  float size,weight,glow;
  vec3 pt=spill(r,size,weight,glow);
  float id=fract(57.3*r.z+2.764*r.w+184.17*r.x);
  float rate=5.3*radius*(1.-.51*reflection);
  float flux=bandAt(r.z);
  float blink=pow(.5+.5*cos(id*TAU+flow*(1.76+6.2*r.y)),6.);
  #ifdef GLEAM
  float gas=pow(r.w,2.)*(.032+.215*force+.112*flux);
  pt+=vec3(sin(r.x*110.+time),cos(r.y*74.+time)+.41,sin(r.z*58.+time))*gas;
  star=step(.986,id)*smoothstep(.54,.93,blink);
  vec3 hue=mix(spring(variant),vec3(.675,.975,1.),r.w);
  vec3 color=mix(hue,vec3(1.,.597,.181),smoothstep(.67,.86,r.w));
  color=mix(color,vec3(.93,1.,1.),.32*pow(r.y,4.));
  power=color*(.124+.21*flux+.131*accent+1.19*blink)*glow*(.21+1.28*pow(fract(r.x*765.97),3.1))*(1.+3.9*star);
  size=(.0033+.0034*r.w+.0039*blink+.041*star)/sqrt(budget);
  #else
  mass=weight;
  size/=sqrt(budget);
  detail=.19+.36*flux+.68*blink+.43*id;
  #endif
  vec4 eye=modelViewMatrix*vec4(pt,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(size*rate/max(.51,-eye.z),1.,64.);
  if(pt.y<0.||size<.0001)gl_Position=vec4(2.,2.,2.,1.);
}
