#version 300 es
#define RAY 0
precision highp float;
uniform mat4 rings[58];
uniform vec2 camera,screen;
uniform vec4 signal,beats;
uniform float time,fade,burst,dpi,lengthScale;
out vec3 light;
out float depth;
float hash(float x){
  vec3 v=fract(x*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
  float id=float(gl_VertexID);
#if RAY
  float thread=float(gl_InstanceID);
  float seed=hash(thread),n=hash(thread+689.);
  float bundle=floor(6.*seed);
  float angle=bundle*1.0472;
  float u=id/143.;
  float phase=u*15.-time*2.05+angle;
  float curl=angle+.327*sin(phase)+.336*sin(.47*phase+angle)+.39*(n-.5)
    +.137*cos(24.*u+seed*24.-time*2.);
  float row=u*56.999;
  int j=int(row);
  float f=fract(row);
  mat4 basis=rings[j]*(1.-f)+rings[j+1]*f;
  vec3 outward=cos(curl)*basis[1].xyz+sin(curl)*basis[2].xyz;
  float swell=.5+.5*sin(phase+6.*seed);
  vec3 p=basis[3].xyz+outward*(.89+.173*seed+.13*sin(phase*1.72+n));
  p+=normalize(outward)*lengthScale*(.019+.026*signal.x+.081*burst)*n*n*swell;
  vec4 d=(u-1.04*beats)*9.;
  float fire=dot(exp(-d*d),vec4(1.));
  float knot=.5+.5*sin(42.*u-5.6*time+seed*25.);
  float power=(.019+.113*pow(n,4.))*(.22+.92*knot+.45*swell+.77*fire);
  light=vec3(1.,.416+.324*seed,.053+.326*seed)*power*fade;
  light*=smoothstep(.01,.072,u)*(1.-smoothstep(.84,1.,u));
  depth=p.z;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*(camera.y-p.z)-.08,camera.y-p.z);
#else
  bool plume=id>=119000.;
  bool ridge=id<65000.;
  float strand=floor(id/(plume?214.:82.));
  float seed=hash(strand), other=hash(strand+545.);
  float rand=hash(id+231.);
  float u=plume?.78+.192*other:seed*.905;
  if(ridge)u=.027+floor(29.*seed)/33.+other*.025+.011*sin(21.*seed);
  float s=fract(id/(plume?214.:82.));
  float curl=3.14159+(.5-other)*(plume?6.28:2.);
  if(!plume&&!ridge&&other>.54)curl=seed*394.;
  if(ridge)curl=3.14159+.41*(other-.5)+.26*sin(time*2.4-u*11.-s*2.);
  float phase=time*3.-u*13.-s*5.;
  float length=plume?.107+.179*seed:.043+.135*other;
  if(ridge)length=.071+.044*other+.014*sin(16.*seed);
  float tilt=.91+.1*sin(phase)+.05*signal.x;
  float pos=min(1.,u+s*length*tilt)*56.99;
  int joint=int(pos);
  float f=fract(pos);
  mat4 basis=rings[joint]*(1.-f)+rings[joint+1]*f;
  vec3 away=basis[1].xyz*cos(curl)+basis[2].xyz*sin(curl);
  float radius=lengthScale*(plume?.046+.035*seed:.036+.036*seed);
  float envelope=sin(s*2.78);
  if(ridge){
    radius=lengthScale*(.042+.026*other)*(1.-.66*u);
    envelope=sin(pow(s,.72)*2.45)*(.85+.15*sin(time*2.-u*9.));
  }
  vec3 fur=normalize(away)*radius*envelope*(ridge?.87:.67+.42*sin(phase+other));
  vec3 p=basis[3].xyz+away+fur;
  p-=basis[0].xyz*max(0.,u+length*s-1.)*lengthScale;
  p+=lengthScale*s*vec3(.002*sin(phase),.012*cos(phase+seed*2.),.011*sin(phase));
  p+=s*s*normalize(away)*(rand-.5)*lengthScale*(.005+burst*.164);
  float spark=step(.966,rand);
  gl_PointSize=dpi*(1.38+.52*other+spark*1.54);
  float intensity=(plume?.193:ridge?.364:.127)*(.61+seed)*(.6+rand+spark);
  intensity*=.72+.31*sin(phase)+signal.w*.41;
  intensity*=min(1.45,pow(camera.x/(778.*dpi),1.6)*lengthScale);
  light=vec3(1.,.416+.21*other,.07+.21*seed)*intensity*fade*(1.-s*s)*smoothstep(.0,.058,u);
  depth=p.z;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*(camera.y-p.z)-.08,camera.y-p.z);
#endif
}
