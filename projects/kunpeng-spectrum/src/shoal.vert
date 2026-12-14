in vec2 uv;
in vec4 aSeed;
out vec3 color;
out vec2 local;
vec3 course(float a,float group,vec4 s){
  float r=(1.67+1.2*group+.52*s.w)*(1.-focus*.58);
  float y=.37*sin(a*2.+group*1.61)+.41*sin(a+.23*flow)+group*.89-.41;
  vec3 p=vec3(cos(a)*r,y+.314*(s.x-.5),sin(a)*1.61-.59+.31*s.y);
  p.y+=.08*cos(flow*1.34+18.*s.z)+.094*air*s.y;
  return p;
}
void main(){
  vec4 s=aSeed;
  float squad=float(gl_InstanceID%3);
  float group=squad*.5;
  float signDir=squad==1.?-1.:1.;
  float t=flow*signDir*(.268+.054*group)+squad*2.1;
  float a=t+s.z*4.14+.23*sin(t+s.y*PI)+.062*s.w;
  vec3 p=course(a,group,s);
  vec3 f=safe(course(a+.002*signDir,group,s)-p);
  vec3 n=safe(cross(f,vec3(0.,0.,1.)));
  float x=uv.x,y=uv.y*2.-1.;
  float w=.156*pow(max(0.,sin(PI*pow(x,.619))),1.27)+.192*smoothstep(.73,1.,x);
  float len=.013+.055*sq(s.w);
  float sway=x*x*.124*sin(flow*10.2+24.*s.x-x*7.);
  local=vec2(x,y);
  p+=(f*(.5-x)+n*(y*w+sway))*len;
  color=mix(skyBlue,gold,step(.36,group))*(.119+.89*pow(s.w,5.)+.46*air);
  color*=smoothstep(.49,1.04,length(p.xy))*(1.-smoothstep(.0,.72,morph));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
