#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D layer, sky, haloA, haloB, haloC;
uniform highp sampler2D distanceMap;
uniform vec2 screen,pearl,mouse,eyeD,eyeP,visibility;
uniform float radius,time,burst;
uniform vec4 signal;
float rand(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),r=fract(p);
  vec2 w=r*r*(3.-2.*r);
  return mix(mix(rand(i),rand(i+vec2(1,0)),w.x),mix(rand(i+vec2(0,1)),rand(i+1.),w.x),w.y);
}
vec3 sun(vec2 p){
  float dist=length(p);
  vec3 gold=vec3(1.,.46,.082);
  vec3 color=gold*(.39/(.53+dist*dist*.4)+.016*exp(-dist*.066));
  color+=vec3(1.,.7,.19)*.54*exp(-abs(p.x)*.23-abs(p.y)*9.);
  if(dist<3.1){
    float a=atan(p.y,p.x);
    float flames=noise(vec2(3.*dist-time*1.8,cos(a*4.+time)+sin(a*7.-time)));
    float d=dist-.19*flames;
    float lava=.5+.5*sin(11.*d+3.*sin(4.*a+time*2.)+time*3.);
    color+=vec3(1.,.58,.18)*exp(-abs(d-1.)*6.)*(.37+lava);
  }
  return color*(.78+.48*signal.y+.74*burst);
}
vec3 jewel(vec2 p, vec3 outer){
  float r=length(p);
  if(r>1.08)return outer;
  float h=sqrt(max(0.,1.-r*r));
  vec3 normal=vec3(p,h);
  float tilt=time*1.26+2.7*h;
  vec2 swirl=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
  float fire=noise(swirl*3.3+time*.56);
  fire+=.54*noise(swirl*7.4+fire*1.6-time*.78);
  float thread=pow(max(0.,sin(13.*fire+5.*r-time)),5.);
  vec3 molten=mix(vec3(.76,.19,.018),vec3(1.,.82,.29),fire*.83);
  molten+=vec3(.66,.54,.23)*thread;
  molten+=vec3(1.33,1.34,.97)*exp(-7.*r*r)*(1.+signal.y);
  molten+=vec3(1.33,1.1,.85)*pow(max(0.,dot(normal,normalize(vec3(-.53,-.62,.51)))),24.);
  molten+=vec3(.77,.86,.79)*smoothstep(.78,.975,r);
  return mix(molten,outer,smoothstep(.99,1.08,r));
}
void main(){
  vec2 plane=vec2(uv.x,1.-uv.y);
  vec2 p=plane*screen;
  float aspect=screen.x/screen.y;
  vec2 scale=vec2(min(.895,aspect*.544),min(.94,2.08/aspect));
  vec2 st=(plane-vec2(.5,.732))*scale+vec2(.551,.706)+mouse*.006;
  vec3 back=texture(sky,st).rgb;
  float fog=noise(st*vec2(11.,21.)+vec2(-time*.023,.05*time));
  fog+=.51*noise(st*vec2(22.,74.)+vec2(-time*.066,0.));
  back*=.93+.15*fog;
  back+=vec3(.053,.082,.096)*smoothstep(.72,1.42,fog)*smoothstep(.47,.84,plane.y);
  float vignette=1.-.57*dot(plane-.5,plane-.5);
  back*=vignette*(.83+.17*smoothstep(.0,.54,plane.y));
  vec4 scene=texture(layer,uv);
  vec3 lit=scene.rgb;
  vec3 halo=texture(haloA,uv).rgb*.061+texture(haloB,uv).rgb*.122+texture(haloC,uv).rgb*.225;
  float front=1.92-.04/(1.004-texture(distanceMap,uv).r);
  float cover=1.-exp(-2.8*scene.a-4.6*smoothstep(.03,.66,front));
  lit+=halo*vec3(1.,.69,.44)*(.92+signal.w*.32);
  lit+=sun((p-pearl)/radius)*(1.-cover);
  vec3 emission=pow(1.-exp(-lit*1.69),vec3(.82));
  vec3 color=back*(1.-emission.r*.46)+emission;
  color=mix(jewel((p-pearl)/radius,color),color,cover);
  color+=(rand(p)-.5)/255.;
  result=vec4(color,1.);
}
