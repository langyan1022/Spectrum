in vec2 uv;
uniform int wing;
out vec2 uvSilk;
out float mask;
out float response;
void main(){
  float u=uv.x;
  float s=float(wing%2);
  float lane=float(wing/2);
  float v=uv.y*2.-1.;
  float t=.48*flow+lane*1.96+.8*s;
  uvSilk=uv;
  if(wing>=4){
    float ribbon=(lane-2.5)*.69+v*.69;
    vec3 p=current(u,ribbon,s,response);
    mask=smoothstep(.0,.063,u)*(1.-smoothstep(.22,.97,u));
    mask*=.63+.23*sq(sin(u*9.-t*1.83+ribbon*2.));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    return;
  }
  float r=core+.034+u*(2.09+.15*lane)+.13*u*u;
  float hand=sin(2.*turn+u*3.3+.46*lane);
  float a=s*PI+.15+2.41*exp(-4.2*u)+.094*hand;
  float motion=sin(9.*u-t)+.49*sin(17.*u+t*.71);
  float breath=pulse(.16+u*.78);
  float w=sweep(r,a);
  a+=.27*exp(-5.*u)*cos(turn*2.+.66*lane)+.105*motion+.037*(lane-1.);
  a+=v*(.038+.136*u+.04*air+.077*w)*(.87+.43*sin(15.*u+t+1.1*v));
  float z=.164*sin(11.*u+v*2.+t)+.16*(lane-1.)+.24*u*sin(.62*t+v);
  vec3 p=vec3(dir(a)*r,z);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  response=w+.51*breath+.28*mid;
  float crossing=smoothstep(.49,.68,r)*(1.-smoothstep(.953,1.15,r));
  mask=smoothstep(0.,.15,u)*(1.-smoothstep(.42,.97,u))*(1.-.84*crossing);
  mask*=.86-.18*lane;
}
