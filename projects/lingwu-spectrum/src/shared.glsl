uniform sampler2D dance,sky,grain,light;
uniform vec2 res,dims,look;
uniform vec3 neck;
uniform vec3 paletteWeights;
uniform vec2 centers[3];
uniform vec4 stage,tune,crop;
uniform int mode;
uniform float bins[64],surge,flight,motion;
#define spread abs(flight)
#define tm stage.x
#define phase stage.y
#define ar stage.z
#define foot stage.w
#define horizon (foot+.082+.109*paletteWeights.y)
#define bass tune.x
#define mid tune.y
#define air tune.z
#define kick tune.w
const float PI=3.14159265;
const float TAU=6.2831853;
const vec3 gold=vec3(1.,.588,.176);
const vec3 pearl=vec3(1.,.875,.64);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float random(float t){
  vec3 a=fract(vec3(t)*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
}
float rnd(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1371,.1673,.1197));
  a+=dot(a,a.yzx+31.32);
  return fract((a.x+a.y)*a.z);
}
float band(float x){
  float i=clamp(x*63.,0.,62.999);
  return mix(bins[int(i)],bins[int(i)+1],fract(i));
}
vec2 world(vec2 uv){return vec2((uv.x-.5)*ar,uv.y);}
vec2 screenUV(vec2 p){return vec2(p.x/ar+.5,p.y);}
float sceneWidth(){return min(max(1.778,ar),ar*1.24);}
vec2 palace(vec2 uv){
  float sy=uv.y<horizon?.27/horizon:.73/(1.-horizon);
  return (uv-vec2(.5,horizon))*vec2(ar/sceneWidth(),-sy)+vec2(.5,.73);
}
vec2 atPoint(vec2 uv){return (uv-crop.xy)*vec2(crop.w,-1.)*crop.z+vec2(0,foot);}
vec2 inFrame(vec2 p){return (p-vec2(0,foot))/vec2(crop.w,-1.)/crop.z+crop.xy;}
// 同一个波前扫过衣纹和粒子。裙摆先上扬，回聚时袖尖比衣摆更早显形。
float rippleFront(vec2 p){
  float curl=sin(17.*p.x+7.*p.y+phase*.52)+.45*sin(31.*p.y-13.*p.x+phase);
  return sat(.84*(p.y-foot)+.17+.105*curl-.31*abs(p.x));
}
float fabric(vec2 uv){
  float low=mix(neck.x,neck.y,smoothstep(.26,.40,uv.x));
  low=mix(low,neck.z,smoothstep(.60,.74,uv.x));
  vec2 ratio=vec2(crop.w,1.);
  float d=length((uv-centers[0])*ratio);
  if(mode==1)for(int i=1;i<3;i++)d=min(d,length((uv-centers[i])*ratio));
  float size=mode==1?.090:.112;
  float edge=smoothstep(size,size+.066,d);
  return edge*(.83+.17*smoothstep(low-.04,low+.12,uv.y));
}
vec2 sampleAt(vec2 uv){
  vec2 p=clamp(uv,1./dims,1.-1./dims)*vec2(.5,.8);
  float a=textureLod(dance,p,0.).x;
  float veil=fabric(uv);
  float silk=textureLod(dance,p+vec2(.5,0),0.).x;
  return vec2(mix(smoothstep(.14,.83,a),a,veil),mix(.395*a,silk,veil));
}
vec2 velocity(vec2 uv){
  vec2 p=vec2(0,.8)+clamp(uv,3./dims,1.-3./dims)*vec2(.125,.2);
  vec2 v=vec2(textureLod(dance,p,0.).x,textureLod(dance,p+vec2(.125,0),0.).x)-.502;
  return v*vec2(1,-1)*102.*crop.z/dims.y;
}
vec3 accent(){
  return paletteWeights.x*vec3(1.,.22,.174)+paletteWeights.y*vec3(.11,.91,1.)+paletteWeights.z*vec3(.68,.285,1.);
}
vec3 hue(vec2 uv,float l){
  float t=uv.y;
  if(mode==0){
    float f=smoothstep(.12,.9,t*.87+.33*sin(uv.x*22.+t*3.+phase*.77)+.21*(1.-l));
    return mix(mix(vec3(.65,.866,1.),vec3(1.,.85,.56),l),mix(vec3(1.,.06,.125),vec3(1.,.465,.185),l),f);
  }
  if(mode==1){
    vec3 a=mix(vec3(1.,.53,.15),vec3(.048,.957,1.),smoothstep(.26,.428,uv.x));
    return mix(a,vec3(.714,.255,1.),smoothstep(.63,.79,uv.x))+.12*l;
  }
  float w=.5+.5*sin(uv.x*24.+uv.y*4.6+phase*.56);
  return mix(mix(vec3(.205,.35,1.),vec3(.85,.2,1.),w),vec3(1.,.625,.20),smoothstep(.18,.83,l+.135*(1.-t)));
}
