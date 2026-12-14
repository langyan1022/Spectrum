in vec3 position;
in vec4 aSeed;
out vec2 st;
flat out vec3 color;
void main(){
  vec4 s=aSeed;
  float u=fract(s.x+flow*(.08+.054*s.w));
  float lane=(s.y-.5)*2.;
  float side=gl_InstanceID%2==0?1.:-1.;
  vec3 p=streamPath(u,lane,side,s.z);
  vec3 v=normalize(streamPath(u+.001,lane,side,s.z)-p);
  p+=vec3(s.z-.5,s.w-.5,s.y-.5)*(.102+.4*sq(lane));
  vec3 crosswise=normalize(cross(v,vec3(0.,0.,1.)));
  float scale=(.033+.094*sq(s.z))*(1.+.58*flight+.28*charge);
  st=vec2(position.x*.5+.5,position.y);
  p+=(v*position.x*.68+crosswise*.058*position.y)*scale;
  float weight=smoothstep(.0,.11,u)*(1.-smoothstep(.83,1.,u));
  float depth=smoothstep(-1.9,1.5,p.z);
  float mask=smoothstep(.31,.69,length(p.xy));
  color=mix(sun,skyBlue,float(side<0.))*(.16+.24*depth+.47*sq(s.w));
  color*=weight*(.5+.41*mid+.71*flight+.51*light)*mask*(1.-.91*flight);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
