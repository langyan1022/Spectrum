#version 300 es
precision highp float;
precision highp int;
uniform vec4 config,taiji,sound;
uniform vec2 surges[6];
uniform int layer;
in vec3 position;
in vec4 path;
in vec4 grain;
out vec4 ink;
const float TAU=6.28318530718;

vec3 pigment(float side,float light) {
  vec3 fire=mix(vec3(1.,.028,.043),vec3(1.,.39,.033),config.x);
  vec3 frost=mix(vec3(.014,.17,.94),vec3(.008,.54,.46),config.x);
  vec3 silk=mix(vec3(1.,.58,.44),vec3(1.,.92,.61),config.x);
  vec3 ice=mix(vec3(.28,.87,1.),vec3(.27,1.,.84),config.x);
  return mix(mix(fire,frost,side),mix(silk,ice,side),clamp(light,0.,1.));
}

void main() {
  float u=path.x, theta=path.y, side=path.z;
  float time=taiji.z, beat=taiji.w;
  float flow=TAU*u*1.63+time*2.88;
  float wave=pow(.5+.5*cos(flow),5.);
  float crest=0.;
  for(int j=0;j<6;j++) {
    float distanceToTail=surges[j].x-.195*(u-.333333);
    crest+=surges[j].y*(1.-smoothstep(0.,.043,abs(distanceToTail)));
  }
  vec3 color;
  float opacity=0.;
  if (layer==0) {
    vec3 n=normalize(cross(dFdx(position),dFdy(position)));
    if (n.z<0.) n=-n;
    float fresnel=pow(1.-clamp(n.z,0.,1.),2.18);
    float soft=max(0.,dot(n,normalize(vec3(-.53,.68,.49))));
    float reflectance=pow(max(0.,dot(n,normalize(vec3(-.39,.43,.82)))),18.);
    float seam=theta+.31*sin(flow*.52+theta)+.24*cos(12.*u+time+2.*theta);
    float threads=.5+.5*sin(27.*seam+4.*sin(seam*8.+time+5.*u));
    float silk=.5+.5*sin(8.*seam+2.*cos(12.*u+theta)+time);
    float intensity=.023+.077*soft+.15*reflectance+.28*fresnel+.091*silk*silk+.026*threads;
    float nearEye=smoothstep(.075,.23,path.w);
    float face=.42+.58*smoothstep(-.27,.28,position.z);
    float heat=.05+.45*soft+.4*fresnel+.13*wave;
    color=pigment(side,heat)*intensity*face*mix(1.06,.46,side);
    color*=nearEye*(.82+.26*wave+.14*beat)*(.92-.47*smoothstep(.7,1.,u));
    opacity=.23*face;
  } else if (layer==5) {
    // 两端的星云在鱼眼内旋进，保留一圈暗部，衬托相反颜色的星核。
    vec2 p=vec2(2.,-2.)*(gl_PointCoord-.5);
    float r=length(p);
    if(r>1.) discard;
    float radius=.4+.045*beat;
    vec2 q=p/radius;
    float d=length(q);
    float z=sqrt(max(0.,1.-d*d));
    float a=atan(q.y,q.x);
    float swirl=pow(.5+.5*sin(4.*a+14.*d-time*3.),3.);
    float rim=exp(-abs(1.-d)*25.);
    float glow=exp(-d*d*4.5);
    float rays=exp(-abs(q.y)*64.-abs(q.x)*1.9)+.37*exp(-abs(q.x)*76.-abs(q.y)*3.);
    vec3 jewel=pigment(1.-side,.13+.72*glow);
    color=jewel*(.86*z*z+.9*rim+2.27*glow+.5*swirl*exp(-abs(d-.89)*3.));
    color+=vec3(1.,.97,.88)*(3.9*exp(-d*d*24.)+.96*rays);
    color*=.98+.43*beat;
    opacity=1.-smoothstep(1.07,2.28,d);
    opacity*=grain.x;
    color*=grain.x;
  } else {
    vec2 p=gl_PointCoord*2.-1.;
    float r2=dot(p,p);
    if(r2>=1.) discard;
    float dotLight=(1.-r2)*(1.-r2);
    if (grain.z>.5) {
      float spike=exp(-abs(p.x)*6.-abs(p.y)*88.)+.52*exp(-abs(p.x)*96.-abs(p.y)*7.);
      dotLight=exp(-97.*r2)*2.6+exp(-7.*sqrt(r2))+.87*spike;
    }
    float heat=.23+.75*grain.y+.17*wave;
    if (layer==3) heat=.6+.27*grain.y;
    color=pigment(side,heat)*dotLight*grain.x*(.78+.47*wave+.22*beat);
    color*=mix(1.08,.84,side);
  }
  if(layer!=5) color*=1.+.54*min(1.,crest);
  ink=vec4(color*config.z,opacity)*taiji.x;
}
