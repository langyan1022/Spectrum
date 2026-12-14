in vec4 aSeed;
uniform int layer;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  float side=gl_VertexID%2==0?1.:-1.;
  float bright=1.,size=1.;
  vec3 p;
  vec3 color=mix(sun,moon,s.z);
  star=0.;
  if(layer==0){
    float a=TAU*s.x+.021*time;
    p=vec3(dir(a)*(.54+3.7*s.y),s.z*4.-3.);
    size=.87+1.85*s.w;
    bright=(.068+.73*pow(s.w,6.))*(.18+.82*sq(sin(s.z*231.+time*1.3)));
    if(s.w>.987){star=1.;size=7.+21.*s.z;bright*=1.68;}
    color=mix(moon,skyBlue,s.z);
  }else if(layer==1){
    float t=fract(s.x+flow*(.066+.079*s.y));
    float lane=2.*s.y-1.;
    p=streamPath(t,lane,side,s.z);
    p+=(s.wzy-.5)*(.026+.24*sq(lane));
    color=mix(side>0.?sun:jade,moon,.34*s.w);
    float edge=smoothstep(.0,.14,t)*(1.-smoothstep(.82,.995,t));
    bright=(.042+.72*pow(s.w,7.))*edge*(.42+.28*mid+.61*light+.32*flight);
    bright*=smoothstep(.36,.79,length(p.xy));
    size=.64+1.86*s.w;
    if(s.w>.996){star=1.;size=8.+21.*s.z;bright*=1.74;}
  }else if(layer==2){
    float u=fract(s.x+flow*(.054+.119*s.z));
    float a=TAU*s.y-spin*.98+u*3.;
    float ripple=pulse(u*.51+.165);
    float r=(.11+1.46*sq(u))*(1.+.16*sin(7.*a+flow+u*4.)+.13*charge);
    r*=1.+.22*light-.48*focus;
    p=vec3(r*cos(a)*narrow,-.981+.021*s.z+sq(u)*(.17+.49*pow(s.w,6.)),r*sin(a));
    size=.97+s.w*1.43;
    bright=(.067+.79*pow(s.w,8.))*sin(u*PI)*(.61+.41*ripple+.72*light);
    if(s.w>.998){star=1.;size=10.+20.*s.z;bright*=1.7;}
  }else{
    float t=fract(s.x+flow*(.102+.22*s.z));
    float a=s.y*TAU+spin*.64+.69*t;
    float level=levels[gl_VertexID%64];
    float k=.311+t*(.95+.55*level+.35*s.w);
    float flare=hill(age-.63-t*.69,.22);
    k*=1.-focus*.44+flare*.5;
    p=vec3(dir(a)*k*vec2(1.19*narrow,.95),-.82+.28*sin(6.*a-flow)+t*.64*s.w);
    size=.76+1.51*s.w;
    bright=sin(t*PI)*(.03+.68*pow(s.w,8.))*(.7+.44*level+.62*flare);
    color=mix(gold,skyBlue,step(.63,s.z));
    if(s.w>.997){star=1.;size=13.+16.*s.z;bright*=1.56;}
  }
  float target=clamp(radius/350.,.46,1.92)*size;
  if(layer==2)bright*=1.-smoothstep(.0,.59,age)+smoothstep(3.32,3.5,age);
  if(layer==1)bright*=1.-.78*flight;
  gl_PointSize=max(1.24,target);
  power=color*bright*sq(target/gl_PointSize);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
