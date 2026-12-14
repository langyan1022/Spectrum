in vec3 aGrid;
out vec3 coord;
out vec3 point;
out vec4 light;
void main(){
  float id=aGrid.z,v=aGrid.y,x=aGrid.x*2.-1.;
  float n=24.,slot=id,k=0.;
  if(id>=24.){n=18.;slot=id-24.;k=1.;}
  if(id>=42.){n=14.;slot=id-42.;k=2.;}
  if(id>=56.){n=8.;slot=id-56.;k=3.;}
  float band=mod(id*19.,64.);
  float amp=level(band);
  float beat=wave(.094*(3.-k)+.29*v);
  float az=(slot+.5)*TAU/n+k*1.69+pathTime*(.058*k)+.15*k*surge;
  float progress=smoothstep(.23+.114*(3.-k),1.48+.12*(3.-k),age)*(1.-smoothstep(3.86,6.34,age));
  float breath=.062*sin(2.*az+time*1.1)+.048*sin(time*.69+id*3.);
  float tilt=.19+.327*k+.31*breath-.082*amp+(.24*pulse-.267*progress)*(1.-k*.18);
  float length=.756-.113*k+.052*amp+.063*progress;
  float shape=pow(max(.00001,sin(PI*pow(v,.89))),.76);
  float w=(.212-.013*k)*shape*(.78+.32*v);
  float spine=.084*sin(PI*v*1.52)+(.125+.018*k)*pow(v,4.)-.063*sin(v*PI);
  float ridge=x*x*shape*.096+spine-.048*shape+.029*cos(3.14*x)*v;
  vec2 profile=rot(tilt)*vec2(v*length,ridge);
  float r=.091-.024*k+profile.x;
  vec3 p=vec3(x*w,-.144+.024*k+profile.y,r);
  p.y+=v*v*(.69*breath+.021*beat);
  p.xz=rot(az+.095*v+.082*progress)*p.xz;
  gl_Position=clip(p);
  point=(modelViewMatrix*vec4(p,1.)).xyz;
  coord=vec3(x,v,k);
  light=vec4(amp,beat,hash(id*3.21),id);
}
