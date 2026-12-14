in vec2 local;
uniform int layer;
out vec4 rgba;
float pen(float x,float w,float aa){
  return 1.-smoothstep(w-aa*.52,w+aa*.52,abs(x));
}
void main(){
  float d=length(local);
  float a=atan(local.y,local.x);
  float px=max(fwidth(d),.0003);
  float pa=max(fwidth(a),.0003);
  float field=0.;
  vec3 ink=gold;
  if(layer==0){
    float r=d+.008*sin(4.*a+time);
    float k=a+.31*spin;
    float wave=pulse(.28*r);
    float marks=abs(fract(k*96./TAU)-.5);
    field=.78*pen(d-.391,.003,px)+.49*pen(d-.416,.001,px);
    field+=.79*pen(d-.635,.002,px)+.44*pen(d-.7,.0017,px);
    field+=.33*pen(d-.927,.0014,px)+.22*pen(d-1.02,.0012,px);
    field+=.68*pen(marks,.041,pa*96./TAU)*pen(d-.667,.024,px);
    field+=.19*pen(abs(cos(8.*k))*.19+d-.641,.002,px);
    field+=.22*pen(d-.79-.07*sin(12.*a-1.88*spin),.002,px);
    field+=hill(r,.39)*(.31+.23*wave)+hill(r,.13)*.58;
    field+=hill(r-(age-3.43)*2.2,.034)*.94;
    field*=1.-smoothstep(0.,.57,age)+smoothstep(3.14,3.49,age);
    field*=.62+.53*sq(sin(a*3.1+flow))+.63*wave+.61*light;
    ink=mix(sun,moon,.45+.26*cos(6.*a-time));
  }else{
    float k=a+.24*spin;
    float p=abs(fract(k*12./TAU+.5)-.5)*TAU/12.;
    float x=d*sin(p),y=d*cos(p);
    field=.44*pen(d-.935,.002,px)+.66*pen(d-.956,.0038,px);
    field+=.4*pen(d-.694,.002,px)+.6*pen(d-.741,.002,px);
    field+=.8*pen(abs(y-.855)+2.*x-.137,.003,px*1.5);
    field+=.34*pen(abs(y-.855)+2.*x-.106,.002,px*1.5);
    field+=.58*pen(d-.852,.0017,px)*smoothstep(.089,.133,p);
    field+=.44*pen(abs(fract(144.*k/TAU)-.5),.077,pa*144./TAU)*pen(d-.716,.012,px);
    field+=.38*pen(y-.628,.0015,px);
    field+=.26*pen(d-.57-.09*cos(6.*k),.0018,px);
    field+=.16*hill(d-.82,.13)+.9*hill(x,.016)*hill(y-.86,.034);
    field*=.39+.26*sq(cos(3.*a-time))+.58*focus+.24*light;
    ink=mix(gold,sun,.52);
  }
  rgba=vec4(ink*field,1.);
}
