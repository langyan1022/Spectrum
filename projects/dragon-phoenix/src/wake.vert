#version 300 es
precision highp float;
uniform vec4 track[54];
uniform vec2 screen,camera;
uniform float time,bird,dpi,intensity;
out vec3 light;
out float depth;
float hash(float x){
  vec3 v=fract(x*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
  float id=float(gl_VertexID);
  float a=hash(id), b=hash(id+6.8), c=hash(id+317.);
  float s=a*51.;
  int i=int(s);
  vec4 place=mix(track[i],track[i+1],fract(s));
  vec3 dir=track[i+2].xyz-track[i].xyz;
  float lengthSq=dot(dir,dir);
  vec3 side=normalize(vec3(-dir.y,dir.x,.0004));
  float line=floor(b*7.);
  float phase=a*9.-time*2.6+line*.78;
  float width=place.w*(.018+.046*a);
  vec3 push=side*width*(sin(phase)*.66+(c-.5)*(.09+1.74*b*b));
  push.y-=a*a*.037;
  push.z+=width*.66*cos(phase);
  vec3 p=place.xyz+push;
  depth=p.z;
  gl_Position=vec4(2.*p.xy*camera.x*camera.y/screen*vec2(1.,-1.),1.008*(camera.y-p.z)-.08,camera.y-p.z);
  float spark=step(.974,c)*(.5+.5*cos(time*3.+id));
  gl_PointSize=dpi*(1.32+1.47*b*b+2.4*spark);
  float lum=(.068+.21*spark)*intensity*place.w*(1.-a)*(1.-a);
  lum*=smoothstep(.000001,.00086,lengthSq)*(.56+.6*cos(phase)*cos(phase));
  light=mix(vec3(1.,.51,.083),vec3(1.,.13+.16*c,.034),bird)*lum;
}
