in vec2 uv;
uniform highp sampler2D history;
uniform int head;
out vec2 path;
out vec3 hue;
void main(){
  int count=textureSize(history,0).y;
  int j=(head+count-int(uv.x*float(count-1)+.5))%count;
  vec4 wing=texelFetch(history,ivec2(4,j),0);
  mat4 transform=mat4(texelFetch(history,ivec2(0,j),0),texelFetch(history,ivec2(1,j),0),
                      texelFetch(history,ivec2(2,j),0),texelFetch(history,ivec2(3,j),0));
  int k=gl_InstanceID%64;
  float side=k%2==0?1.:-1.;
  float copyId=float(gl_InstanceID/64);
  float lane=float(k/2)/31.;
  float energy=texelFetch(history,ivec2(5+k/4,j),0)[k%4];
  float r=hash(vec2(float(k/2),copyId));
  float delay=max(0.,time-wing.w);
  float u=sat(delay/(.49+.44*lane+.373*r));
  float v=2.*uv.y-1.;
  vec3 p=pinion(vec2(1.-.036*r,.5),vec4(3.,side,float(k/2),float(k)),energy,wing.xyz);
  float a=lane*10.+r+copyId*PI+u*6.-.79*flow;
  p.z-=delay*(2.54+.76*r);
  p.xy+=vec2(side*cos(a),sin(a))*(.38+.31*r)*u;
  p.x+=side*(u*(.27+.42*lane)+launch*(.61+.837*lane)*sin(PI*u));
  p.y+=.36*u*u;
  vec4 eye=modelViewMatrix*transform*vec4(p,1.);
  float width=(.016+.029*r+.022*energy)*(1.-.47*u);
  eye.xy+=v*width*dir(r*PI+.62*u+copyId);
  gl_Position=projectionMatrix*eye;
  path=vec2(delay,v);
  vec3 ink=mix(mix(cyan,skyBlue,r),mix(ember,gold,r),smoothstep(.19,.95,lane+.09*copyId));
  float b=(.047+1.21*r*r)*(.18+.65*energy+.43*air+.26*launch);
  hue=ink*b*sq(1.-u)*smoothstep(.78,1.,morph)*(.45+.48*lane)*(1.-quietMotion*.76);
}
