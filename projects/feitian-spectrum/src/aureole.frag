in vec2 p;
out vec4 rgba;
float stroke(float d,float w){
  return 1.-smoothstep(w,w+max(.001,fwidth(d)),abs(d));
}
void main(){
  float r=length(p);
  float a=atan(p.y,p.x)/TAU+.5;
  float u=a+pathTime*.009;
  float v=a-pathTime*.0053;
  float z=abs(fract(24.*v)-.5)*2.;
  float y=abs(fract(48.*u)-.5)*2.;
  float note=level(floor(fract(u)*64.));
  float glow=pow(.5+.5*sin(8.*TAU*v),2.);
  float motif=.54*stroke(r-.632,.0006)+.38*stroke(r-.642,.0007);
  motif+=.41*stroke(r-.779,.0008)+.22*stroke(r-.798,.0008);
  motif+=.46*stroke(r-.843,.0007)*smoothstep(.5,.9,glow);
  motif+=.42*stroke(r-.649-.119*pow(1.-z,1.76),.00043);
  motif+=.28*stroke(r-.66-.09*pow(1.-z,3.),.00042);
  motif+=.19*stroke(r-.709-.055*sqrt(max(.0,1.-y*y)),.0004);
  float beads=length(vec2((fract(v*96.)-.5)*.053,r-.815));
  motif+=.84*stroke(beads-.0035,.00064);
  float bar=abs(fract(u*64.)-.5);
  motif+=.29*stroke(bar-.049,.005)*step(.855,r)*(1.-smoothstep(.864+.085*note,.87+.085*note,r));
  float spark=length(vec2((fract(u*16.)-.5)*.29,r-.787));
  motif+=.56*bell(spark*116.)+.37*bell(spark*41.);
  float wash=.093*bell((r-.672)*7.);
  vec3 c=mix(amber,ivory,.18+.36*glow);
  float ageLight=.094*wave(abs(r-.41)*1.13);
  float brightness=.074+.052*glow+.1*note+.053*surge+ageLight;
  rgba=vec4(c*(motif+wash)*brightness,1.);
}
