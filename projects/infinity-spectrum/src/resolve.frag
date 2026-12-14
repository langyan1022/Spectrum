#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D sceneTex, b1, b2, b3, b4, b5, b6;
uniform vec2 screen;
uniform vec4 config;
uniform vec4 lens;
uniform mat3 camera;
uniform vec4 clock;
uniform vec4 sound;
out vec4 color;

// 用凸多面体的各个切面裁剪视线，得到进出晶体的两处交点。
struct Hit {
  float enter; float leave; float edge; float farEdge;
  vec3 n; vec3 back;
};
void plane(inout Hit hit, vec3 ro, vec3 rd, vec3 normal, float h) {
  float d=dot(normal,rd);
  float t=(h-dot(ro,normal))/(abs(d)<.00001 ? .00001 : d);
  if (d<0.) {
    if(t>hit.enter) {
      hit.edge=hit.enter; hit.enter=t; hit.n=normal;
    } else hit.edge=max(hit.edge,t);
  } else {
    if(t<hit.leave) {
      hit.farEdge=hit.leave; hit.leave=t; hit.back=normal;
    } else hit.farEdge=min(hit.farEdge,t);
  }
}
Hit traceGem(vec3 ro,vec3 rd) {
  Hit hit=Hit(-1e4,1e4,-1e4,1e4,vec3(0.),vec3(0.));
  // 两圈五边形错开 36 度。围绕腰部的十个三角面把两端的光分成不同色束。
  for(int i=0;i<10;i++) {
    float a=.628318531*float(i);
    float signY=i%2==0 ? 1. : -1.;
    vec3 face=vec3(cos(a),0.,sin(a));
    plane(hit,ro,rd,face+vec3(0.,.218*signY,0.),.597);
    plane(hit,ro,rd,face+vec3(0.,.662*signY,0.),.726);
  }
  return hit;
}
vec3 illumination(vec3 dir,vec3 pos,vec3 left,vec3 right) {
  vec3 tint=mix(left,right,smoothstep(-.16,.16,dir.x));
  vec3 sky=mix(vec3(.034,.009,.21),vec3(.008,.073,.17),config.x);
  float a=abs(dir.y+.53*dir.x+.21*pos.y-.18*pos.x);
  float b=abs(dir.x-.33*dir.z+.53*pos.x);
  float c=dot(dir,normalize(vec3(-.4,.75,.45)));
  float ribbon=1.64*exp(-a*15.)+.69*exp(-b*18.);
  float white=1.73*exp(-a*135.)+.83*exp(-b*124.)+pow(max(c,0.),38.)*2.;
  return tint*(.006+.11*max(0.,dir.y)+ribbon)+sky*abs(dir.z)+vec3(white);
}
float glint(vec2 p,vec3 tip) {
  vec2 delta=abs(p-tip.xy*vec2(1.,.89)*lens.w/(lens.w-tip.z));
  float rays=exp(-delta.x*11.-delta.y*280.)+.48*exp(-delta.x*320.-delta.y*20.);
  return 2.33*rays+1.49*exp(-length(delta)*27.);
}
vec3 crystal(vec2 p,vec3 background,float amount) {
  float size=.75+.185*amount+.04*sound.x+.032*sound.w;
  float turn=clock.y*.343+.26;
  float lean=.19*sin(clock.x*.37)+.205;
  float pitch=.3*cos(clock.x*.28)+.115;
  float c=cos(turn),s=sin(turn);
  mat3 rotor=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  c=cos(lean);s=sin(lean);
  mat3 tilt=mat3(c,s,0.,-s,c,0.,0.,0.,1.);
  c=cos(pitch);s=sin(pitch);
  mat3 pitchAxis=mat3(1.,0.,0.,0.,c,s,0.,-s,c);
  mat3 pose=camera*tilt*pitchAxis*rotor;
  vec3 left=mix(vec3(1.,.023,.147),vec3(1.,.42,.038),config.x);
  vec3 right=mix(vec3(.009,.37,1.),vec3(.001,.91,.75),config.x);
  vec3 tip=pose[1]*(size*.726/.662);
  float flash=.53+.47*cos(turn*5.+pitch);
  vec3 gleam=glint(p,tip)*(.26+flash)*mix(right,vec3(1.),.52)
            +glint(p,-tip)*(1.26-flash)*mix(left,vec3(1.),.52);
  gleam*=1.+clock.w;
  vec3 eye=transpose(pose)*vec3(0.,0.,lens.w/size);
  vec3 ray=transpose(pose)*normalize(vec3(p.x,p.y/.89,-lens.w));
  Hit first=traceGem(eye,ray);
  float gap=first.enter-first.leave;
  if (gap>0.) return background+amount*gleam;
  vec3 front=eye+first.enter*ray;
  vec3 n=normalize(first.n);
  vec3 bounce=illumination(pose*reflect(ray,n),pose*front,left,right);
  vec3 rd=refract(ray,n,1./1.54);
  vec3 ro=front;
  vec3 facets=vec3(.006,.008,.026);
  float energy=1.;
  // 全反射的光线继续追踪下一个切面，出射光线读取同一帧的粒子纹理。
  for(int j=0;j<4;j++) {
    Hit inside=traceGem(ro,rd);
    vec3 crossPoint=ro+rd*inside.leave;
    vec3 facet=normalize(inside.back);
    vec3 outRay=refract(rd,-facet,1.54);
    vec3 mirrorRay=reflect(rd,facet);
    bool tir=dot(outRay,outRay)<.001;
    vec3 lightDir=pose*(tir?mirrorRay:outRay);
    vec3 exitPoint=pose*crossPoint;
    vec3 tint=mix(left,right,smoothstep(-.19,.19,lightDir.x));
    float internal=exp(-abs(inside.farEdge-inside.leave)*lens.z*.91);
    float weight=tir?.115:.84;
    vec2 optics=exitPoint.xy*size+.86*lightDir.xy;
    vec2 pixel=lens.z/screen;
    vec2 coord=uv+(optics-p)*pixel;
    vec2 shift=(.022+.014*float(j))*lightDir.xy*pixel;
    vec3 through=vec3(texture(sceneTex,coord+shift).r,texture(sceneTex,coord).g,
                      texture(sceneTex,coord-shift).b)/config.z;
    through+=.29*texture(b3,coord).rgb/config.z;
    vec3 env=illumination(lightDir,exitPoint,left,right);
    float caustic=exp(-abs(dot(exitPoint.xy,normalize(lightDir.xy+vec2(.0001)))-.42)*32.);
    facets+=energy*(weight*(.74*through+.8*env)+(.55*internal+.36*caustic)*tint);
    rd=mirrorRay;
    ro=crossPoint-.0001*facet;
    energy*=tir?.84:.22;
    if(energy<.045)break;
  }
  float fresnel=pow(clamp(1.+dot(n,ray),0.,1.),3.);
  float lines=exp(-abs(first.enter-first.edge)*lens.z*3.22);
  float edge=exp(gap*lens.z*1.09);
  vec3 foil=mix(left,right,smoothstep(-.33,.33,p.x));
  vec3 tint=mix(left,right,smoothstep(-.22,.22,(pose*n).x));
  facets+=bounce*(.17+1.48*fresnel)+tint*(.014+.29*fresnel)+background*.032;
  facets+=mix(foil,vec3(1.),.68)*(lines*1.2+edge*2.62)*(1.+.72*clock.w);
  return mix(background,facets+gleam,amount);
}
void main() {
  vec2 p=(uv*screen-lens.xy)/lens.z;
  float aura=config.x;
  vec3 sharp=texture(sceneTex,uv).rgb;
  vec3 light=.17*texture(b1,uv).rgb+.23*texture(b2,uv).rgb+.29*texture(b3,uv).rgb
    +.36*texture(b4,uv).rgb+.29*texture(b5,uv).rgb+.31*texture(b6,uv).rgb;
  vec3 hdr=(1.25*sharp+light*mix(.82,.96,aura))/config.z;
  if (clock.z>.001 && dot(p,p)<1.62) hdr=crystal(p,hdr,clock.z);
  vec3 cool=mix(vec3(.018,.11,.31),vec3(.011,.175,.16),aura);
  vec3 warm=mix(vec3(.27,.035,.062),vec3(.29,.126,.036),aura);
  vec3 sky=vec3(.0024,.0048,.011);
  sky+=mix(warm,cool,smoothstep(-1.,1.,p.x))*.102*exp(-dot(p,p)*.046-abs(p.y)*.26);
  float luma=dot(hdr,vec3(.26,.59,.15));
  hdr=max(vec3(0.),mix(vec3(luma),hdr,1.073));
  vec3 mapped=1.-exp(-hdr*1.045);
  mapped=pow(mapped,vec3(.84));
  float vignette=1.-.46*smoothstep(.37,.79,length(uv-.5));
  color=vec4(vignette*(mapped+sky),1.);
}
