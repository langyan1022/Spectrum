uniform sampler2D outline;
// 所有部位共享一条脊线，力量由头至尾依次传递。
vec3 bend(vec3 p){
  float u=sat((1.24-p.z)*.318);
  float a=swim-5.07*u;
  float k=u*u*(1.-morph);
  p.y+=k*(.525*sin(a)+.13*cos(swim*1.61-u*4.))*(1.+.35*bass+.16*kick);
  p.x+=k*.307*cos(.87*swim-3.4*u);
  p.z+=k*.176*sq(sin(a));
  p.y+=morph*.047*sin(stroke+2.*p.z)*sat(-p.z);
  // 展翼时颈部向前探，头部保持向前的视线。
  float neck=morph*smoothstep(.31,.68,p.z);
  float tilt=neck*(.054+.784*launch+.061*sin(stroke-.53));
  vec2 head=p.yz-vec2(.141,.563);
  p.yz=vec2(.141,.563)+vec2(dot(head,vec2(cos(tilt),-sin(tilt))),dot(head,vec2(sin(tilt),cos(tilt))));
  p.y+=neck*(.05+.092*launch);
  p.x*=1.+.146*neck;
  return p;
}
vec3 hide(float u,float a,float expansion){
  vec4 wh=textureLod(outline,vec2(sat(u),.5),0.);
  vec2 ring=dir(a)*expansion;
  vec3 kun=vec3(ring*wh.rg,1.54-3.*u);
  kun.y+=.046*cos(PI*u)-.043*sin(PI*u);
  vec3 peng=vec3(ring*wh.ba,1.01-1.92*u);
  peng.y+=.137*(1.-smoothstep(.135,.38,u))-.046*sin(u*PI)+.019;
  return mix(kun,peng,morph);
}
vec3 lateral(float u,float a,float side,float expansion){
  vec3 p=hide(u,a,expansion);
  p.x*=side;
  return p;
}
vec3 flapAt(vec3 p,float side,vec3 beat){
  float x=p.x;
  float elbow=.16*log(1.+exp((x-.92)/.16));
  vec2 curve=dir(beat.x)*(x-elbow)+dir(beat.y)*elbow;
  curve.y+=.082*sin(PI*min(1.,x*.55));
  curve.y+=p.y+.059*sin(beat.z-.68*x)*x*(.49-p.z);
  return vec3(side*curve.x,curve.y,p.z-.048*x*sin(beat.z-.46*x));
}
vec3 flap(vec3 p,float side){
  return flapAt(p,side,vec3(arm,hand,stroke));
}
// 胸鳍与翼面共享参数曲面。
vec3 foil(vec2 uv,float side){
  float u=uv.x;
  vec2 v=dir(uv.y*TAU);
  float leaf=sqrt(max(0.,sin(PI*u)));
  float sweep=sin(swim-.9-1.23*u);
  float w=.214*leaf*(1.-.29*u)+.121*sq(1.-u);
  vec3 fin=vec3((.311+.95*u-.355*u*u+.113*v.x*leaf*u)*side,
    -.122+u*(-.474+.32*sweep)+.083*sin(u*PI)+.046*leaf*v.y-.089*w*v.x,
    .564-.48*u-.71*u*u+w*v.x);
  vec3 wing=vec3(.028+u*1.61,.014+.103*v.y*(1.-.82*u),
    .189+.127*sin(PI*u)-.218*u+v.x*(.31-.254*u+.02*sin(u*PI)));
  wing.y+=.032*(1.-v.x*v.x)-.022*v.x;
  return mix(fin,flap(wing,side),morph);
}
vec3 fluke(vec2 uv,float side){
  float u=uv.x;
  vec2 v=dir(uv.y*TAU);
  float leaf=sqrt(max(0.,sin(PI*u)));
  float thickness=.067*(1.-u)+.025*leaf;
  float width=.192*(1.-u)+.144*leaf;
  vec3 f=vec3(.772*u*side,-.035+.13*u*u+.196*u*cos(swim-4.9)+v.y*thickness,
    -1.436-.438*pow(u,1.55)+width*v.x+.074*sin(u*TAU));
  f.z+=.024*sq(.5-.5*cos(u*94.))*leaf*(1.-v.x);
  vec3 fan=vec3(side*u*.42,.027-u*.139+v.y*thickness*.45,-1.012-.13*u+v.x*(.42-.29*u));
  return mix(f,fan,morph);
}
vec3 pinion(vec2 uv,vec4 part,float level,vec3 beat){
  float t=uv.x,side=part.y;
  float lane=(part.z+.5)/32.;
  float v=uv.y*2.-1.;
  float leaf=pow(max(0.,sin(t*PI)),.593);
  float primary=step(.5,fract(part.z*.5));
  // 羽根沿前臂分布，羽尖向外展开，各自读取所对应的频段。
  float palm=smoothstep(.491,1.04,lane);
  float reach=.896+.138*lane+.55*palm+.247*level+.164*primary;
  float tip=.081+.071*sin(5.*lane)+1.23*palm;
  float x=.118+1.51*lane;
  float z=.198+.117*sin(PI*lane)-.182*lane;
  vec2 xy=vec2(x,z)+t*reach*vec2(sin(tip),-cos(tip));
  xy.x+=.122*sin(t*PI)*(.19+palm);
  xy+=dir(tip)*v*(.066+.079*palm)*leaf;
  float y=.026+.039*lane-.042*v*v*leaf-.085*t-.017*t*t;
  y+=.168*t*t*sin(beat.z-lane*1.4-2.84*t)+.165*t*level+.151*t*t*palm;
  y+=.262*t*t*(1.-palm);
  return flapAt(vec3(xy.x,y,xy.y),side,beat);
}
vec3 plume(vec2 uv,vec4 part,float level){
  float t=uv.x,lane=(part.z+.5)/32.,v=uv.y*2.-1.;
  float leaf=pow(max(0.,sin(t*PI)),.593);
  float s=.226+lane*.583+t*(.061+.046*(1.-lane))+.0087*v*leaf;
  float angle=.18+.087*cos(8.*lane)+t*(1.26+.083*lane);
  vec3 scale=lateral(s,angle,part.y,1.012+.029*leaf);
  scale.y+=t*t*(.012+.139*level+.014*step(.5,fract(part.z*.5)));
  vec3 feather=pinion(uv,part,level,vec3(arm,hand,stroke));
  float unfold=smoothstep(.014+.19*lane,.916+.083*lane,morph);
  return mix(scale,feather,unfold);
}
vec3 covert(vec2 uv,float side,float id,float tier){
  float t=uv.x,v=uv.y*2.-1.;
  float f=(id+.5)/25.;
  float w=.085*sqrt(max(0.,sin(PI*t)));
  float x=.066+f*1.48+.404*t*f+.049*t+v*w;
  float z=.422-.315*f+.148*sin(PI*f)-(.781-.328*tier+.069*f+.078*sin(5.*id))*t;
  float y=.123+.041*tier-.055*f-.034*v*v-.135*t*t+.031*sin(PI*t);
  y+=.042*t*sin(stroke-2.*f)+.031*sq(t)*sin(4.*id);
  return mix(hide(.36+.281*f,.89,.58),flap(vec3(x,y,z),side),smoothstep(.26,.978,morph));
}
vec3 train(vec2 uv,float side,float idx){
  float u=uv.x,v=2.*uv.y-1.;
  float lane=(idx+.5)/11.;
  float w=.081*sqrt(max(0.,sin(PI*u)));
  float reach=3.36-2.46*lane+.2*cos(3.*idx);
  float x=.026+.079*lane+u*(.96+.17*cos(idx))*lane+v*w+.186*u*u*sin(6.*u+lane*2.-flow+side*.68);
  vec3 p=vec3(x*side,-.01-.27*u+u*u*.34*sin(stroke*.61-u*4.1+lane)-.279*u*lane-.032*v*v,
    -.615-u*reach);
  vec3 q=fluke(vec2(lane,.038+.36*u),side);
  q.z+=.026*v;
  return mix(q,p,morph);
}
vec3 dorsal(vec2 uv){
  float u=uv.x;
  vec3 p=hide(.538+.166*u+.078*uv.y*sq(sin(PI*u)),PI*.5,.957);
  p.y+=.173*uv.y*pow(max(0.,sin(PI*u)),1.72)*(1.-morph);
  return p;
}
vec3 eye(float side){
  return lateral(mix(.188,.085,morph),mix(-.043,.127,morph),side,1.013);
}
vec3 gaze(vec2 uv,float side){
  vec2 v=dir(TAU*uv.y);
  float t=PI*uv.x;
  vec3 b=vec3(.014*sin(t)*v.y,.015*sin(t)*v.x,.038*cos(t));
  b.y-=b.z*(.216+.12*morph);
  b.x-=b.z*(.153+.51*morph);
  b.x*=side;
  return eye(side)+b;
}
vec3 bill(vec2 uv){
  float u=uv.x;
  vec2 v=dir(uv.y*TAU);
  float w=pow(max(0.,1.-u),.645);
  vec3 p=vec3(.086*v.x*w,.118+.05*sin(u*PI)-.082*u*u*u+.059*v.y*w,.912+.223*u-.029*pow(u,6.));
  return mix(vec3(0.,.05,1.25),p,morph);
}
vec3 crest(vec2 uv,float side,float idx){
  float t=uv.x,v=uv.y*2.-1.;
  float l=idx/8.;
  float arc=sin(PI*t);
  float w=.043*pow(max(arc,0.),.63);
  vec3 ridge=eye(side);
  ridge+=vec3(side*(-.027+.068*t+.246*l*t+.72*v*w),.009+.093*arc-.17*t+.346*l*t+.063*sin(3.8*idx)*t*t+.037*v*arc,
    .072-t*(.365+.386*l+.064*sin(4.*idx)));
  ridge.y+=.031*t*sin(flow*1.8-4.*t+2.*l);
  vec3 curl=lateral(.179+.006*l+(.112+.165*l)*t,
    .027+.018*l+(.064+.413*l)*arc+.024*arc*v,side,1.016);
  curl.y+=.106*t*t*(.24+l)+.028*t*sin(swim-4.*t+2.*l);
  return mix(curl,ridge,morph);
}
vec3 ruff(vec2 uv,float side,float idx){
  float f=idx/19.;
  float t=uv.x;
  float a=3.12*(f-.5);
  float v=2.*uv.y-1.;
  vec3 p=lateral(.139+.196*t,a+.148*v*sin(PI*t),side,1.);
  float trail=.074*t*t*(1.+.25*cos(idx*3.));
  p+=vec3(side*cos(a),sin(a),-1.64)*(trail+.003);
  p.y+=t*t*(.058+.038*sin(flow*2.-2.*t+f*3.));
  return p;
}
vec3 streamer(vec2 uv,float side,float idx){
  float t=uv.x,v=uv.y*2.-1.,k=idx/4.;
  vec3 root=lateral(.196,.35+.69*k,side,.96);
  vec3 p=root+vec3(side*(.29+.159*k+.15*sin(5.*t-flow+k))*t,.071*t,-t*(2.36+.71*k));
  p.y+=t*(.24*k+.183*sin(7.8*t-flow*1.36+1.92*k))+.011*v*(1.-t);
  p.x+=.007*v;
  return p;
}
vec3 location3D(vec2 uv,vec4 part,float level){
  int key=int(part.x+.5);
  float side=part.y;
  vec3 p;
  if(key==0)p=hide(uv.x,uv.y*TAU,1.);
  else if(key==1)p=foil(uv,side);
  else if(key==2)p=fluke(uv,side);
  else if(key==3)p=plume(uv,part,level);
  else if(key==4)p=train(uv,side,part.z);
  else if(key==5)p=dorsal(uv);
  else if(key==6)p=gaze(uv,side);
  else if(key==7)p=bill(uv);
  else if(key==8)p=crest(uv,side,part.z);
  else if(key==9)p=streamer(uv,side,part.z);
  else if(key==12)p=ruff(uv,side,part.z);
  else p=covert(uv,side,part.z,part.x-10.);
  return bend(p);
}
