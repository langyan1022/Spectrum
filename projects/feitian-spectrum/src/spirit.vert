uniform float partner;
void main(){
  float id=aSeed.w,r=aSeed.z,seed=id*81.+r*13.;
  float t=time*(.45+.7*r);
  vec2 uv=aSeed.xy+.012*vec2(cos(seed+t),sin(seed*1.64-t));
  vec4 field=sampleField(uv);
  float d=max(field.x,field.y);
  if(d<=-3.9||max(abs(uv.x-.5),abs(uv.y-.5))>.499){
    gl_Position=vec4(2,2,2,1);
    gl_PointSize=1.;glow=vec3(0);return;
  }
  float silk=smoothstep(-.8,.8,field.y-field.x);
  vec2 xy=(uv-.5)*vec2(1,-1);
  float l=level(63.*(1.-uv.y));
  float rim=exp(-mix(1.27,.92,silk)*abs(d-.34));
  float body=smoothstep(-1.1,.7,d);
  float edge=1.-smoothstep(.4,4.,d);
  float twinkle=.5+.5*sin(seed*61.+time*(2.+r*4.));
  float gleam=pow(twinkle,9.)*pow(r,8.);
  float freePart=pow(id,8.)*(.26+.43*l+.37*kick)*mix(.61,1.,silk);
  vec3 c=pigment(xy,silk,field.z,r);
  float dress=smoothstep(-.03,.09,waist.y-xy.y);
  float stripes=sin(87.*(xy.x-waist.x)/(1.1+abs(xy.y-waist.y)*3.)+field.z*12.+pathTime*1.5);
  float threads=mix(1.,.45+.98*pow(.5+.5*stripes,3.),dress);
  float bloom=.45+smoothstep(.12,.78,field.z)*.52;
  float beat=wave(uv.y*.78);
  float depth=.003+.036*sqrt(sat((d+1.)/23.));
  vec3 p=vec3(xy,depth*(r*2.-1.)+.011*sin(44.*xy.x+field.z*8.)+.018*silk);
  p.xy+=freePart*(.012+.024*edge)*vec2(sin(t+seed),cos(t-seed));
  p.z+=freePart*(r-.5)*.19;
  float breakup=smoothstep(id*.57,id*.57+.43,scatter);
  p.xy=rot(breakup*(1.75+id))*p.xy;
  p+=breakup*vec3(.26+.9*r,.37,.49)*vec3(sin(seed+time),cos(seed*1.24-time),sin(r*31.+time));
  float power=(body*threads*(.12+.41*bloom)*(.3+.69*twinkle)+rim*(1.25+.76*r)
             +.12*exp(-.9*abs(d)))*(1.-.19*silk);
  power*=.77+.29*l+.33*beat+.17*kick+.16*air+.14*attack;
  power+=gleam*(1.46+1.4*l)*smoothstep(-1.,0.,d);
  power*=1.-.79*breakup;
  power*=1.-.65*smoothstep(.72,1.,scatter);
  c=mix(c,ivory,.27*rim*r+.18*gleam);
  if(partner>0.)c=mix(c,vec3(.14,.77,.96),.37);
  float size=1.38+1.33*r+5.38*gleam+.26*rim+.19*l;
  size*=1.-.13*edge*(1.-silk);
  emit(p,size*(1.-.21*partner),c*power*(1.-.39*partner));
}
