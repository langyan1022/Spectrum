uniform sampler2D first,second,motionMap;
uniform vec2 waist,crop;
uniform float alpha,size,origin,scatter,modern,partner,reach,weight;
uniform vec3 center,hue,trim;
uniform vec2 crown;
vec3 embroidery;
in vec4 aSeed;
void paint(float inside,float edge,float pleats,float skirt,float hot,float sparks,float r,float scale,float opacity);

vec2 wind(vec2 uv){return (texture(motionMap,uv).rg*255.-128.)/(4.*size);}
vec3 sampleMotion(vec2 uv){
  vec2 flow0=wind(uv);
  vec2 delta=wind(uv-alpha*flow0);
  vec2 from=uv-alpha*delta;
  vec4 flowMap=texture(motionMap,from);
  float a=texture(first,from).r,b=texture(second,from+delta).r;
  return vec3((mix(a,b,alpha)*255.-40.)/8.-.48,flowMap.b,flowMap.a-.502);
}
void main(){
  vec4 r=aSeed;
  float k=r.w,seed=173.*k+21.*r.z,t=time*(.68+r.z);
  vec2 uv=r.xy+.006*dir(seed+t);
  vec3 field=sampleMotion(uv);
  float d=field.x;
  float border=smoothstep(0.,.052,min(uv.x-crop.x,crop.y-uv.x));
  if(d< -3.65||border<.004||any(greaterThan(abs(uv-.5),vec2(.4999)))){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;
    paint(0.,0.,0.,0.,0.,0.,0.,0.,0.);return;
  }
  float f=sat(1.-uv.y);
  float band=levels[int(f*63.)];
  float inside=smoothstep(-1.,.81,d);
  float edge=exp(-abs(d-.23)*1.24);
  float skirt=smoothstep(-.045,.155,uv.y-waist.y);
  float hot=pow(.5+.5*sin(seed*19.+time*(2.1+4.3*k)),6.);
  float thin=pow(r.z,8.);
  float sparks=thin*hot;
  float cloth=sin(90.*(uv.x-waist.x)/(1.+abs(uv.y-waist.y)*2.)+11.*field.y+flow*1.74);
  float pleats=mix(.48,1.36,.5+.5*cloth)*(.51+sat(2.35*field.y)*1.05);
  vec2 axis=normalize(waist-crown+vec2(.0,.0001));
  float along=dot(uv-waist,axis);
  float across=dot(uv-waist,vec2(axis.y,-axis.x));
  float belt=hill(along+.06-.18*abs(across),.009)*(1.-smoothstep(.061,.1,abs(across)));
  float silk=smoothstep(.058,.192,abs(across))*(1.-smoothstep(.012,.33,along));
  float braid=hill(field.y-.43,.096)*inside;
  embroidery=vec3(belt,silk,braid);
  float fly=pow(k,7.)*(.24+.51*band+.43*accent);
  float depth=.012+.087*sqrt(sat((d+1.)/23.));
  vec3 p=vec3((uv.x-.5+origin)*mirror,.966-uv.y,field.z*.31)*reach;
  p.z+=(2.*r.z-1.)*depth+.013*cloth*skirt;
  // 转身时从衣纹里飞散的光点继承原来的运动方向。
  vec2 delta=wind(uv)*vec2(mirror,-1.);
  p.xy+=fly*(reach*delta*1.74+(.026+.085*edge)*dir(seed+t));
  p.z+=fly*(r.z-.5)*.29;
  p.xy+=(1.-border)*.091*dir(seed-t);
  float dissolve=smoothstep(k*.54,k*.54+.46,scatter);
  vec3 cloud=vec3((.36+.86*r.z)*sin(seed+t),1.+.97*cos(seed*1.43-t),.63*sin(t+seed*2.));
  p.xy=vec2(0.,1.)+rot(dissolve*(1.5+k))*(p.xy-vec2(0.,1.));
  p=mix(p,cloud,dissolve);
  p+=center;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float scale=radius*5.3/max(1.,-eye.z)*(1.-.46*reflection);
  float intensity=visible*weight*border*(1.-.85*dissolve)*(1.-.89*smoothstep(.85,1.,scatter));
  float music=.85+.26*band+.23*pulse(.79*uv.y)+.21*accent+.096*air;
  paint(inside,edge,pleats,skirt,hot,sparks,r.z,scale,intensity*music);
}
