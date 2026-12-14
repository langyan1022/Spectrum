precision highp float;
precision highp int;
uniform float time, pathTime, bass, mid, air, kick, pulse, surge, age, attack, pixels, motion;
uniform float levels[64];
uniform vec4 beats;
uniform vec2 viewport;
uniform vec3 look;
const float PI=3.141592653589793, TAU=6.28318530718;
const vec3 amber=vec3(1.,.46,.09), ivory=vec3(1.,.83,.49), jade=vec3(.08,.83,.76), ice=vec3(.27,.62,1.);
float sat(float x){return clamp(x,0.,1.);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float power2(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float hash(float p){
  p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);
}
float hash2(vec2 p){
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
float level(float id){return levels[clamp(int(id),0,63)];}
float wave(float d){
  vec4 delta=beats-vec4(d);
  return dot(exp(-delta*delta*90.),vec4(.85,.62,.46,.34));
}
