in vec4 aSeed;
uniform int layer;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  vec3 p;
  float b=1.,sz=1.;
  float glare=pow(s.w,7.);
  vec3 color=mix(skyBlue,moon,s.z);
  star=0.;
  if(layer==0){
    float t=fract(s.y+flow*(.021+.067*s.z));
    p=vec3(9.*(s.x-.5)+.12*sin(8.*t+flow),6.6*(t-.5),6.8*s.z-4.3);
    p.x-=morph*.45*t;
    sz=.94+1.82*s.w;
    b=(.037+.57*glare)*(.2+.8*sq(sin(t*19.+flow*1.38+s.x*247.)))*sin(t*PI);
    if(s.w>.987){star=1.;sz=11.+17.*s.z;b*=1.64;}
  }else if(layer==1){
    float t=fract(s.x+flow*(.114+.029*s.w));
    float side=gl_VertexID%2==0?1.:-1.;
    float k=float(gl_VertexID%7);
    float spread=.026+.119*sq(s.z)+.27*t;
    float phase=6.7*t-1.27*flow+1.013*k;
    vec3 wake=vec3(side*(.223+.073*k+.41*t+.26*t*sin(phase)),.021+.096*k+.28*t*cos(phase),.96-4.35*t);
    vec3 wind=vec3(side*(.57+.29*k+.19*sin(4.*t+flow)),.21+.42*sin(stroke-.16*k-4.*t),-.074-4.85*t);
    p=mix(wake,wind,morph);
    p+=(s.zyw-.5)*spread;
    b=sin(PI*t)*(.039+.67*glare)*(.46+.89*mid+.63*spray);
    sz=.53+1.38*s.w;
    color=mix(mix(cyan,moon,step(3.,k)),gold,morph);
    if(s.w>.997){star=1.;sz=9.+13.*s.z;b*=2.;}
  }else if(layer==2){
    float a=TAU*s.x;
    float dt=min(age-1.72,descent-.94)-.47*s.w;
    float t=max(dt,0.);
    float jet=pow(.5+.5*sin(17.*a+.4*cos(29.*a)),.64);
    float r=.31+(.871+2.64*s.y)*t+.178*s.w;
    p=vec3(r*sin(a),-.91+t*(1.36+3.03*s.z+1.69*jet)-3.32*t*t,r*cos(a));
    p.y+=.2*sin(6.*a+s.y*3.7);
    b=smoothstep(.0,.124,dt)*(1.-smoothstep(.47,1.51,dt))*(.39+1.89*glare)*(1.-.61*launch);
    b*=1.-.84*quietMotion;
    sz=1.44+2.82*s.w;
    color=mix(cyan,moon,s.z);
    if(s.w>.992){star=1.;sz=9.+26.*s.y;}
  }else{
    float t=fract(s.x+.073*flow);
    float a=TAU*s.y+flow*.36+t*2.13;
    float r=(.738+1.6*t+.46*sq(s.z))*(1.-.56*focus);
    p=vec3(dir(a)*r*vec2(1.36,.86),-1.08+1.28*sin(a*2.3)+.52*t);
    p.y+=.17*cos(3.*a+flow)+.17*(s.w-.5);
    b=sin(PI*t)*(.023+.71*glare)*(.21+.42*air+.49*focus+.67*morph);
    sz=.76+1.57*s.w;
    color=mix(gold,skyBlue,step(.6,s.z));
    if(s.w>.995){star=1.;sz=7.+17.*s.z;b*=1.73;}
  }
  vec4 v=modelViewMatrix*vec4(p,1.);
  float size=sz*clamp(radius/381.,.38,1.61)*clamp(5.3/max(.3,-v.z),.47,1.89);
  gl_PointSize=clamp(size,1.24,85.);
  power=color*b*sq(min(1.,size/gl_PointSize));
  gl_Position=projectionMatrix*v;
}
