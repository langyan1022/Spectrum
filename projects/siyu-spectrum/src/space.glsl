float cloud(vec2 p){
  float v=0.,a=.52;
  for(int i=0;i<5;i++){
    v+=a*noise(p);
    p=mat2(1.66,1.22,-1.22,1.66)*p+vec2(6.45,13.22);
    a*=.49;
  }
  return v;
}
vec3 stars(vec2 p,float scale,float density,float near){
  vec2 cell=floor(p*scale);
  float seed=hash2(cell);
  if(seed>density)return vec3(0);
  vec2 d=fract(p*scale)-.23-.54*vec2(hash2(cell+72.),hash2(cell-37.));
  float f=seed/density;
  float width=max(.012,scale/viewport.y)*(.64+f*f);
  float r2=dot(d,d)/(width*width);
  float glare=exp(-r2)*.84+exp(-r2*.083)*.084;
  if(near>.5)glare+=exp(-length(d)*13.)*(bell(d.x/width)+bell(d.y/width))*.44;
  return mix(vec3(.45,.67,1.),vec3(1.,.76,.47),hash2(cell+333.))*
    glare*(.48+f)*(.78+.22*sin(seed*300.+time*1.7));
}
vec3 heavens(vec2 p){
  float y=p.y-.44*p.x;
  float c=cloud(p*3.);
  float gas=cloud(p*vec2(5.,9.)+c*2.7);
  float milky=bell(y*2.8+.73+c*1.59);
  float lanes=pow(sat((c-.19)*1.68),2.3)*(.23+1.5*gas*gas);
  vec3 base=mix(vec3(.024,.097,.24),vec3(.23,.052,.145),smoothstep(.18,.91,gas));
  return vec3(.002,.005,.013)+lanes*base*(.41+milky*2.8)
    +stars(p,152.,.15,0.)*.27+stars(p,52.,.16,0.)*.6+stars(p,12.,.11,1.)*1.6;
}
