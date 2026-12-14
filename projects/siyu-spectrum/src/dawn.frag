in vec2 local;
uniform float radiance;
out vec4 rgba;

// 让翻卷的火光和背后的薄雾以不同速度升起。
float mist(vec2 p){
  mat2 turn=mat2(1.68,1.32,-1.32,1.68);
  float v=.54*noise(p);
  p=turn*p+3.7;
  v+=.263*noise(p);
  p=turn*p+8.4;
  v+=.134*noise(p);
  return v+.063*noise(turn*p);
}
void main(){
  float r=length(local);
  if(r>.81)discard;
  float t=pathTime*.36+time*.1;
  vec2 p=local*vec2(7.8,7.35);
  vec2 flow=p-vec2(.17*sin(t),t);
  vec2 wind=vec2(mist(flow*1.14),mist(flow*1.23+7.3))-.5;
  vec2 curl=rot(.54*bell(r*5.9))*p+wind*.86;
  float density=mist(curl*2.71-vec2(.0,t*1.43));
  float vapor=mist(flow*vec2(1.8,3.2)+wind*1.53);
  float fire=pow(sat(.28+vapor-.39*abs(density-.5)),3.);
  float dist=length(curl)*.65+length(p)*.35;
  float haze=exp(-r*4.68)*(.69+.53*vapor);
  vec2 dir=local/max(r,.0001);
  float shafts=noise(dir*9.+vec2(.12*t,.09*t));
  float ray=pow(shafts,3.)*(.4+noise(dir*61.+t*.086));
  vec3 color=vec3(.48,.167,.047)*haze*(1.+1.66*ray);
  float cloud=bell(dist*.74)*(.23+.9*fire)*(.52+density);
  float gold=bell(1.08*dist)*(.57+1.37*fire);
  float core=bell(length(p+.37*wind)*1.97);
  color+=vec3(1.,.21,.032)*cloud+vec3(1.,.54,.097)*gold;
  float filament=bell((density+.23*vapor-.66)*19.)*bell(dist*.78);
  color+=vec3(1.,.38,.046)*filament*(.16+.5*fire);
  color+=vec3(1.33,1.,.49)*core*(1.4+.95*density);
  color+=vec3(1.,.56,.16)*.14*bell(local.y*37.+.2*wind.x)*bell(local.x*3.83);
  color*=1.-smoothstep(.53,.805,r);
  rgba=vec4(color*radiance,1.);
}
