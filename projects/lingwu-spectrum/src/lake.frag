in vec2 tex;
uniform vec4 rings[12];
uniform vec4 streak[4];
uniform vec3 contacts[6];
out vec4 outColor;

float noise(vec2 p){return texture(grain,p/256.).r;}
float mist(vec2 p){
  vec2 q=spin(.79)*p;
  return .51*noise(q)+.28*noise(q*2.31+34.1)+.14*noise(p*5.1-13.)+.07*noise(p*9.7+1.);
}
vec3 meteor(vec2 p){
  vec3 c=vec3(0);
  for(int i=0;i<4;i++){
    vec4 m=streak[i];
    if(m.z>1.6||m.w==0.)continue;
    float age=m.z;
    vec2 q=spin(-.47-.067*float(i))*(p-m.xy)+vec2(age*.635,0.);
    float visible=smoothstep(.0,.17,age)*(1.-smoothstep(.75,1.53,age));
    float core=bell(230.*length(q))+.22*bell(57.*length(q));
    float tail=exp(-max(0.,q.x)*8.)*smoothstep(-.004,.005,q.x)*bell(q.y*min(res.y,900.));
    c+=visible*(core*pearl+tail*vec3(.5,.73,1.))*m.w;
  }
  return c;
}
vec3 lanterns(vec2 uv){
  // 与飞檐上的灯笼位置相同，檐下光晕和湖面灯影共享亮度与相位。
  const vec2 loc[7]=vec2[7](vec2(.146,.306),vec2(.205,.505),vec2(.931,.48),vec2(.85,.373),vec2(.971,.514),vec2(.109,.506),vec2(.764,.597));
  vec3 glow=vec3(0.);
  for(int i=0;i<7;i++){
    vec2 q=(uv-loc[i])*vec2(1.778,1.);
    float k=float(i);
    float intensity=.65+.25*sin(tm*2.31+2.*k)+.14*sin(4.21*tm+k)+.46*band(.12*k)+.41*kick;
    float size=i==0?1.:.59;
    q.x-=.0031*size*sin(tm*1.42+k);
    float r=dot(q,q)/(size*size);
    glow+=intensity*gold*(.34*exp(-r*330.)+.39*exp(-r*3100.)+.4*exp(-r*14800.));
  }
  return glow;
}
vec3 vault(vec2 uv,vec2 p){
  vec2 axis=vec2(.11,.89);
  vec2 star=axis+spin(-phase*.011)*(p-axis);
  float extent=smoothstep(.23,.77,uv.y);
  float swash=star.y-.867+.21*sin(star.x*3.57+.3)+.043*sin(star.x*18.);
  float vapor=mist(star*vec2(5.2,8.)+vec2(5,tm*.032));
  float veil=mist(star*vec2(17.,22.)-2.*vapor);
  float path=bell((swash+.24*(vapor-.5))/.13);
  float cloud=(path+.18)*smoothstep(.2,.81,vapor)*(.32+.68*veil);
  vec3 shine=mix(vec3(.135,.304,.72),accent()*.63,smoothstep(.35,.79,veil));
  return extent*(shine*cloud*(.74+.28*air+.27*mid)+1.44*meteor(p));
}
vec3 palette(vec3 col){
  float warm=smoothstep(.0,.29,col.r-col.b);
  vec3 grade=paletteWeights.x*vec3(1.12,.83,1.03)+paletteWeights.y*vec3(.73,1.15,1.)+paletteWeights.z*vec3(1.16,.84,1.21);
  grade=mix(grade,vec3(1.05,.97,.9),warm);
  return col*grade;
}
vec3 glowAt(vec2 uv){
  vec3 one=textureLod(light,uv,0.).rgb;
  vec3 near=textureLod(light,uv,2.2).rgb;
  vec3 far=textureLod(light,uv,4.45).rgb;
  vec3 haze=textureLod(light,uv,6.42).rgb;
  return 1.26*one+.65*near+.54*far+.45*haze;
}
vec4 waves(vec2 p){
  float perspective=.038+.17*sat(1.-p.y/horizon);
  float height=0.,slope=0.,shine=0.;
  for(int i=0;i<12;i++){
    vec4 r=rings[i];
    if(r.w<=0.||r.z>3.4)continue;
    vec2 q=vec2(p.x-r.x,(p.y-r.y)/max(.058,.256-.211*r.y/horizon));
    float len=length(q);
    float d=len-sqrt(r.w)*(.033+r.z*.27);
    float amp=exp(-1.29*r.z)*r.w;
    float surface=bell((d+.045)*11.9)*amp;
    height+=sin(d*77.)*surface;
    slope+=cos(d*77.)*surface;
    shine+=bell(d*146.)*amp+bell((d+.048)*150.)*.48*amp;
  }
  vec2 n=vec2(p.x*8.,p.y*18./perspective);
  float wind=noise(n+vec2(phase*.45,tm))-.5+.59*(noise(n*1.88-tm*1.52)-.5);
  return vec4(height,slope,shine,wind);
}
vec3 water(vec2 p,vec2 uv){
  vec4 wave=waves(p);
  float path=smoothstep(0.,.23,horizon+.002-p.y);
  vec2 movement=vec2((wave.w*1.6+wave.y)*.011,(wave.w+.75*wave.x)*.013)*path;
  vec2 back=uv+movement;
  vec3 reflected=texture(sky,back).rgb;
  float warmth=smoothstep(.02,.38,reflected.r-reflected.b);
  reflected*=.78+warmth*(.33*sin(tm*1.7+uv.x*35.)+.46*bass+.57*kick);
  vec3 col=palette(reflected)+.36*lanterns(back*vec2(1,-1)+vec2(0.,1.46))*(.6+wave.w);
  float surface=foot;
  for(int j=0;j<6;j++){
      if(mode!=1&&j>=2)break;
      if(contacts[j].z<.001)continue;
      vec2 at=atPoint(contacts[j].xy);
      at.y=clamp(at.y,foot-.016,horizon-.014);
      vec2 drift=(p-at)*vec2(1.,8.3);
      float len=length(drift);
      vec3 tint=hue(contacts[j].xy,.4);
      float visible=(1.-smoothstep(.08,.57,spread))*contacts[j].z;
      col+=tint*(.13*bell(len*11.)+.085*bell((len-.054-.012*sin(tm*2.))*103.))*(.63+mid)*visible;
      surface+= (at.y-foot)*visible*(1.-smoothstep(.052,.155,abs(p.x-at.x)));
  }
  float fade=max(0.,surface-p.y);
  vec2 mirror=screenUV(vec2(p.x,2.*surface-p.y)+movement*vec2(2.8,3.8));
  float wet=(.55+.31*wave.w)*(1.-smoothstep(-.005,.007,p.y-surface))*exp(-fade*4.5);
  col+=wet*(textureLod(light,mirror,1.75).rgb+textureLod(light,mirror,4.).rgb);
  if(spread>.27){
    vec2 pool=vec2(uv.x,foot+.74*sat(1.-p.y/foot))+movement*vec2(2.8,3.8);
    col+=smoothstep(.27,.83,spread)*wet*(textureLod(light,pool,2.).rgb+.53*textureLod(light,pool,4.5).rgb);
  }
  float radial=length(vec2(p.x,(p.y-foot)*8.7));
  float caustic=bell(radial*2.35)*smoothstep(.46,.99,.5+.5*sin((radial+.022*wave.w)*149.-phase*3.));
  float disc=exp(-radial*3.9);
  vec3 tone=mix(accent(),pearl,.33);
  col+=tone*(.102*caustic+.135*disc+.71*wave.z+.095*wave.y+.085*wave.x)*(.68+bass*.49);
  col+=tone*bell((p.y-foot)*105.)*bell(p.x*4.)*(.1+.17*kick);
  return max(col,vec3(0.));
}
void main(){
  vec2 p=world(tex),uv=palace(tex);
  vec3 result;
  if(p.y<horizon){
    result=water(p,uv);
  }else{
    vec3 plate=texture(sky,uv).rgb;
    float red=smoothstep(.026,.48,plate.r-plate.b);
    float pulse=.82+.22*sin(uv.x*41.+tm*1.63)+.54*band(uv.x)+.34*kick;
    result=palette(plate)*mix(.74,pulse,red)+lanterns(uv)+vault(tex,p);
    float vapor=mist(vec2(5.*p.x-phase*.13,28.*p.y+tm*.1));
    result+=vec3(.158,.268,.46)*bell((p.y-horizon-.02-.16*(vapor-.5))/.071)*vapor*(.46+.33*mid);
    float beam=p.x+.3+(.95-p.y)*(.37+.12*sin(tm*.38))+.021*vapor;
    float rays=.045*bell(beam*8.)+.036*bell((beam+.13)*19.)+.047*bell((beam-.058)*53.);
    result+=vec3(.64,.77,1.)*rays*sat((p.y-.27)*2.)*(.63+bass*.74+.64*kick);
  }
  vec3 aura=mix(accent(),pearl,.3);
  result+=aura*bell(length((p-vec2(0.,.52))*vec2(4.6,2.45)))*(.055+.036*bass+.062*surge);
  result+=glowAt(tex);
  result*=1.-.30*smoothstep(.38,.77,length(tex-.5));
  result=result/(1.+.305*result);
  result+=.008*(rnd(gl_FragCoord.xy)-.5);
  outColor=vec4(result,1.);
}
