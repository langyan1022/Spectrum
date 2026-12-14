uniform highp sampler2D ribbon;
uniform float lane,tide;
in vec2 uv;
out vec2 thread;
void main(){
  float s=uv.x,x=2.*uv.y-1.;
  float n=min(62.999,s*63.);
  ivec2 id=ivec2(int(n),int(lane));
  vec3 a=texelFetch(ribbon,id,0).xyz,b=texelFetch(ribbon,id+ivec2(1,0),0).xyz;
  vec3 p=mix(a,b,fract(n));
  float curl=s*6.5+flow*1.23+lane*PI;
  float band=levels[int(s*63.)];
  float wave=pulse(s*1.31);
  float width=(.04+.098*sin(PI*s)+.047*band+.04*wave)*smoothstep(0.,.14,s);
  width*=lane<2.?1.:.68;
  float crease=sin(7.*x+curl+3.*s)*.11+.043*cos(curl*2.1-x*13.);
  p+=width*(x*vec3(.17*cos(curl),cos(curl),sin(curl))+crease*vec3(.08,.55,1.));
  thread=vec2(s,x);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
