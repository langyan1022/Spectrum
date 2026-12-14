in vec4 aSeed;
uniform int layer;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  vec3 p;
  float size=1.,b=1.;
  star=0.;
  vec3 color=mix(jade,moon,s.z);
  if(layer==0){
    float k=fract(s.y+flow*(.157+.33*s.w));
    float y=.346-1.3*k;
    float r=(.073-.033*k)*(1.-smoothstep(.835,1.01,k));
    float a=TAU*s.x+2.6*sin(k*9.+flow*1.4)+k*3.;
    r*=.92+.47*sq(s.z)+.084*sin(k*17.+s.z*6.+flow*3.);
    p=vec3(cos(a)*r,y,sin(a)*r*.56);
    float edge=smoothstep(.022,.069,abs(p.x));
    b=sin(PI*k)*(.026+1.34*pow(s.w,9.))*(.025+.975*edge)*(.48+.52*sq(sin(flow*2.+s.x*231.)));
    b*=(1.+.67*pulse(k*.32)+.44*light)*(1.-.48*advance);
    color=mix(skyBlue,gold,s.w);
    size=.64+1.28*s.w;
    if(s.w>.997){star=1.;size=7.+13.*s.z;b*=1.5;}
  }else if(layer==1){
    float u=fract(s.x+flow*(.157+.095*s.y));
    float side=float(gl_VertexID%2);
    float lane=(s.z-.5)*2.;
    p=spiral(u,lane,side);
    p+=(s.ywz-.5)*(.043+.201*sq(lane))*sin(u*PI);
    color=mix(mix(gold,skyBlue,side),moon,.24*s.w);
    b=sin(u*PI)*(.022+.81*pow(s.w,9.))*translucence(p)*(.62+.52*charge+.4*light);
    size=.73+1.27*s.y;
    if(s.w>.998){star=1.;size=8.+18.*s.z;b*=1.56;}
  }else if(layer==2){
    float k=fract(s.x+flow*(.14+.45*s.y));
    float t=TAU*s.z;
    float r=k*(.075+.57*s.w+.21*kick+.46*light);
    p=vec3(r*cos(t),-.953+k*(.098+s.w*.53)*(1.-k),r*sin(t));
    b=(.16+pow(s.y,4.))*sq(1.-k)*(1.-.984*face);
    size=1.+1.7*s.y;
    color=mix(sun,moon,s.w);
  }else{
    int id=gl_VertexID;
    p=vec3(id==2?-.065:0.,id==0?-.962:id==1?.395:id==2?.987:.263,id==1?.09:id==0?.001:.078);
    size=id==0?136.:id==1?74.:id==2?29.:21.;
    color=id==1?jade:sun;
    star=1.;
    b=(id==0?4.1:id==1?2.14:.77)+1.85*light+kick+1.27*hover;
    if(id==1)b+=1.9*focus+.89*pulse(.32);
    if(id==0){size*=1.+1.35*advance;b+=3.2*advance;}
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  gl_PointSize=clamp(size*radius/328.,1.,210.);
  power=color*b;
}
