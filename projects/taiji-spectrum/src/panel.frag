in vec2 uv,local,oriented;
uniform sampler2D ink;
uniform int layer;
out vec4 rgba;
void main(){
  float alpha=texture(ink,uv).a;
  if(alpha<.001)discard;
  float a=atan(oriented.x,oriented.y);
  float d=length(local);
  float arc=.5+.5*cos(a*2.+turn*2.);
  int sector=int(mod(floor(atan(local.x,local.y)*8./TAU+.5)+8.,8.));
  float signal=octave[sector];
  float seen=atSector(float(sector));
  float glint=pow(.5+.5*sin(a*4.+time*.83+d*4.),8.);
  float strength=1.;
  vec3 color=vec3(1.,.623,.246);
  if(layer==0){
    strength*=1.47+.83*signal+.47*arc;
    color=vec3(1.,.725,.383);
    strength*=selectId.x<0.?1.:.38+1.01*seen;
  }else if(layer==1){
    strength*=.46+.41*arc+.48*signal+seen*.82+.52*glint;
  }else if(layer==2){
    strength=.58+.38*arc+.69*glint+seen*.71+.42*pulse(.46);
  }else{
    strength=.37+.74*glint+.45*air;
    color=mix(color,tint(1.,.6),arc);
  }
  float grip=lure(oriented)*(layer<2?tide.x:tide.y);
  color=mix(color,tint(step(0.,polarity(oriented)),.67),grip*.57);
  rgba=vec4(color*strength*alpha*(1.+.81*sweep(d,a)+.64*grip+.58*ebb(d)),1.);
}
