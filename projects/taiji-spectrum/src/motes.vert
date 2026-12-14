in vec4 aSeed;
uniform float amount;
uniform int layer;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  float u=s.x;
  float heat=0.,size=1.,bright=0.;
  vec3 p;
  star=0.;
  if(layer==0){
    u=fract(s.x-flow*(.105+.078*s.w));
    float theta=TAU*s.y+.62*sin(11.*u+s.y*8.+flow*1.35);
    float density=.99-.61*pow(s.z,4.);
    p=fish(u,dir(theta)*density);
    p+=.021*(s.yzw-.5);
    float sparkle=pow(s.w,8.);
    heat=.074+.76*sparkle+.13*s.z;
    size=.75+s.w*1.44+.47*air;
    bright=(.093+1.49*sparkle)*(.67+.33*sin(theta*17.+flow*2.+16.*u));
    bright*=.53+.47*sq(sin(s.z*41.+flow*2.));
    if(s.w>.9974){star=1.;size=8.+21.*s.z;bright*=2.6;}
  }else if(layer==1){
    // 同一束光丝沿连续截面向前推进。
    float lane=floor(float(gl_VertexID)/420.);
    float seed=noise21(vec2(lane,3.));
    u=(mod(float(gl_VertexID),420.)+s.x*.77)/420.;
    float theta=seed*TAU+.56*sin(9.*u-flow*1.45+seed*12.)+.15*sin(20.*u-flow*2.+lane)+.66*u;
    float r=.939+.071*noise21(vec2(lane,4.))+.033*cos(21.*u+seed*39.+flow*2.);
    p=fish(u,dir(theta)*r);
    float streak=pow(.5+.5*sin(20.*u+flow*(2.+seed)+lane),5.);
    size=1.12+.46*streak;
    heat=.26+.61*streak;
    bright=(.096+.6*streak)*(.7+.59*seed);
  }else{
    u=fract(s.x+flow*(.124+.11*s.z));
    float v=.64+.57*u;
    float a=TAU*(.5-.75*v);
    float drift=u*(.047+.135*s.z);
    float r=.994+u*(.037+.16*s.y)+drift*sin(13.*u-flow*2.+s.y*5.);
    p=vec3(dir(a)*r,.15*cos(9.*u-flow+s.z));
    p=mix(fish(min(1.,v),vec2(1.,.0)),p,smoothstep(0.,.48,u));
    p+=(s.yzw-.5)*(.019+u*u*.193);
    heat=.23+.54*s.w;
    size=.78+1.31*s.z;
    bright=smoothstep(.0,.23,u)*pow(1.-u,1.62)*(.13+1.3*pow(s.w,6.));
  }
  if(layer!=2){
    bright*=smoothstep(.0,.19,u)*(1.-smoothstep(.58,.994,u));
    bright*=smoothstep(.094,.18,length(p.xy-vec2(0.,.5)));
    bright*=.48+.52*smoothstep(-.04,.21,p.z);
  }
  float response=pulse(.035+u*.23);
  float scale=clamp(radius*core/160.,.39,3.45);
  float prefer=size*scale;
  gl_PointSize=clamp(prefer,1.37,100.);
  bright*=sq(min(1.,prefer/gl_PointSize))*amount;
  bright*=(.97+response*.8+mid*.41+burst*.33)*mix(1.,.715,side);
  power=tint(side,heat)*bright;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(place(p),1.);
}
