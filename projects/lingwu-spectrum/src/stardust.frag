in vec3 ink;
in vec3 art;
flat in int type;
out vec4 outColor;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  if(r>1.)discard;
  float lum=exp(-r*2.92);
  if(type==1){
    vec2 q=abs(p);
    lum=.98*exp(-r*14.)+.48*exp(-min(q.x,q.y)*24.)*(1.-sqrt(r))+.18*exp(-r*2.2);
  }
  if(type==4){
    p=spin(art.x)*p;
    p.y*=art.y;
    lum=exp(-dot(p,p)*3.7);
  }else if(type>=2){
    p=spin(art.x)*p;
    p.y/=art.y;
    float a=atan(p.y,p.x);
    if(type==2){
      float petal=.56+.20*cos(a*5.)-.07*cos(a*10.);
      lum=1.-smoothstep(petal-.18,petal+.17,length(p));
      lum+=bell(length(p)*6.)*1.13;
    }else{
      p.y+=.16*(p.x*p.x-.5);
      float edge=.32*sqrt(max(0.,1.-sq(p.x/.81)))*(1.+.42*p.x);
      lum=(1.-smoothstep(edge-.07,edge+.07,abs(p.y)))*(.79+.3*sin(p.x*4.+art.z));
      lum+=.23*exp(-r*2.);
    }
  }
  outColor=vec4(ink*lum,1.);
}
