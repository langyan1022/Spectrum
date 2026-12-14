#version 300 es
precision highp float;
uniform vec2 screen, pearl, mouthD, mouthP, eyeD, eyeP, mouse, visibility, mouthZ;
uniform vec4 signal;
uniform float answer;
uniform vec2 voices;
uniform float time, flight, size, burst, radius, dpi;
out vec3 light;
const float tau=6.283185307;
float rand(float f){
  vec3 v=fract(f*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
void main(){
  float id=float(gl_VertexID)+14.;
  float a=rand(id),b=rand(id+37122.),c=rand(id+8564.);
  float glow=.6+.4*sin(time*(.64+2.3*a)+id);
  float d=max(1.,dpi);
  vec2 p=pearl;
  float depth=.02;
  float bright=0.;
  vec3 color=vec3(1.,.49,.086);
  if(gl_VertexID<2450){
    // 远景与前景的萤火有不同的景深、速度和视差。
    float z=b*b*b;
    depth=1.92*z-.4;
    float h=fract(c-flight*(.012+.031*z));
    p=vec2(fract(a+.014*flight+.047*sin(h*4.+time*.35+id)),h)*1.12-.06;
    p+=mouse*(z-.42)*.056;
    p*=screen;
    d=(1.2+2.4*z+step(.994,z)*7.)*dpi;
    color=mix(vec3(.38,.68,.93),vec3(1.,.51,.12),smoothstep(.33,.61,b));
    bright=(.094+z*.82)*glow*glow*(1.+signal.z)*(.53+.47*sin(h*3.14));
  }else if(gl_VertexID<6900){
    float v=fract(a+flight*(.26+.12*b));
    float theta=6.28*v+b*.52;
    float r=radius*(1.05+pow(c,2.)*(1.23+burst*3.1+signal.y));
    float tilt=theta+flight*.51;
    float curl=1.+.22*sin(3.*theta+time)+.13*cos(9.*theta-time*2.);
    p+=vec2(cos(tilt),sin(tilt))*r*curl;
    p+=vec2(b-.5,c-.5)*radius*.33;
    d=(1.1+b*b*2.8)*dpi;
    bright=(.04+.31*glow)*(1.-c*.9);
    color=vec3(1.,.56+.28*b,.12+.35*b);
  }else if(gl_VertexID<16600){
    // 从龙口、凤喙流向金珠，粒子在路径上缠绕、加速，接近金珠时汇聚。
    bool phoenix=gl_VertexID>=11750;
    vec2 start=phoenix?mouthP:mouthD;
    vec2 axis=pearl-start;
    float dist=max(length(axis),1.);
    vec2 ortho=vec2(-axis.y,axis.x)/dist;
    float stream=floor(b*6.);
    float v=fract(a+flight*(.45+.16*c)+.07*stream);
    if(phoenix)v=1.-v;
    float env=sin(v*3.14159);
    float phi=v*5.6-flight*2.1+stream*1.11;
    float spread=min(size*.13,dist*.29);
    float curl=sin(phi)*(.35+.3*c)+cos(phi*.51-.3*flight)*.24;
    float bend=phoenix?-.34:.34;
    float diff=rand(id+42431.)-.5;
    float braid=.51*sin(phi)+.31*cos(phi*.51-.3*flight);
    curl=mix(braid,curl,smoothstep(.26,.74,c));
    p=mix(start,pearl,v)+ortho*spread*env*(curl+bend+diff*(.06+c*c*.72));
    depth=mix(phoenix?mouthZ.y:mouthZ.x,0.,v)+.091*env*cos(phi);
    p+=axis/dist*spread*.12*env*cos(phi);
    d=(1.1+1.9*c*c)*dpi;
    float call=phoenix?voices.y:voices.x;
    bright=(phoenix?visibility.y:visibility.x)*(.025+.103*glow+.19*signal.y+.31*burst+.47*call+.66*answer);
    bright*=(.31+.69*env)*min(1.,dist/180.)*(.31+1.7*pow(max(0.,cos(phi)),4.));
    bright*=1.+3.*pow(max(0.,cos(18.*v-flight*6.)),8.);
    color=phoenix?vec3(1.,.19+.25*c+.24*answer,.07):vec3(1.,.63,.14+.19*answer);
  }else if(gl_VertexID<20500){
    float theta=tau*a+flight*.51;
    float t=fract(b+.11*flight+.08*c);
    float r=radius*(1.58+11.*t*t)*(1.+.6*burst);
    float strength=pow(1.-t,2.);
    p+=vec2(cos(theta+t*4.),sin(theta+t*4.))*r;
    d=dpi*(1.15+2.6*c*c);
    color=mix(vec3(1.,.22,.04),vec3(1.,.84,.3),c);
    bright=(.21+.4*signal.y+burst)*strength*glow;
  }else{
    bool bird=b>.5;
    float h=fract(flight*.15+a);
    float angle=c*tau+h*3.;
    float reach=size*h*h*(.05+.12*burst);
    p=(bird?eyeP:eyeD)+vec2(cos(angle),sin(angle))*reach;
    d=dpi*(1.2+.9*c);
    color=vec3(1.,.68,.24);
    bright=(bird?visibility.y:visibility.x)*(1.-h)*glow*.13;
  }
  float w=1.92-depth;
  gl_Position=vec4((p/screen*2.-1.)*vec2(w,-w),1.008*w-.08,w);
  gl_PointSize=d;
  light=color*bright;
}
