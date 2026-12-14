in vec2 uv;
out vec3 dye;
// 从玉璧向外依次为系绳、悬玉和丝穗。加速时穗尾随风上扬。
vec3 path(float u,float seed){
  float v=max(0.,(u-.29)/.71);
  float t=flow*1.72;
  float gust=.24*charge+.33*flight+.061*focus;
  float breath=.077*sin(t*.8-4.*u)+.036*cos(t*1.19-6.*u);
  float x=.094+(.217+.077*sin(t*.68)+breath)*u+.088*v*v+u*gust;
  float y=.925-u*(.688-.46*gust)+v*v*(.071*cos(t-6.*u)+.09*gust);
  float z=.02+.09*u*sin(t*.53-5.*u)+v*.112;
  float a=seed*TAU+u*3.6;
  float spread=v*(.014+.049*v*v)+.027*smoothstep(.278,.361,u);
  float lane=cos(a)*(.37+.63*hash(vec2(seed,1.)));
  x+=spread*(lane+.62*v*sin(10.*u-t*1.47+seed*21.));
  y+=v*v*(.087*seed+.029*sin(seed*28.+u*3.-t));
  z+=spread*sin(a)*1.5;
  return vec3(x,y,z);
}
void main(){
  float id=float(gl_InstanceID);
  float u=uv.x;
  float v=uv.y*2.-1.;
  float strand=hash(vec2(id,3.));
  vec3 p=path(u,strand);
  vec2 line=path(u+.003,strand).xy-p.xy;
  vec2 right=vec2(-line.y,line.x)/max(length(line),.00001);
  float bead=sqrt(max(0.,1.-sq((u-.187)/.031)));
  float knot=sqrt(max(0.,1.-sq((u-.275)/.035)));
  float cap=smoothstep(.283,.317,u)*(1.-smoothstep(.326,.335,u));
  float silk=smoothstep(.29,.37,u);
  float width=mix(.005+.014*bead+.011*knot+.013*cap,.0018+.0027*strand,silk);
  float angle=id*2.4+u*49.;
  p.xy+=right*(v*width+.0026*sin(angle)*(1.-silk));
  p.z+=.005*cos(angle)*(1.-silk);
  float gleam=.64+.32*sin(15.*u-flow*2.+strand*1.43)+.24*charge;
  dye=vec3(.78,.023,.009)*gleam*(.57+.75*strand+.38*(1.-v*v));
  float gilt=max(hill(u-.144,.008)+hill(u-.225,.008),cap);
  if(gl_InstanceID%11==2&&u>.33)gilt=.46;
  dye=mix(dye,gold*(1.-v*v*.38),gilt);
  if(bead>.0)dye=mix(vec3(.011,.132,.086),skyBlue,bead*(1.-v*v)*.64);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
