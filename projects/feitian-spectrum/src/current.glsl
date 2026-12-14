uniform sampler2D silhouette,following,velocity,folds;
uniform float phase,dance,scatter;
uniform vec2 waist,head;

// 在前一帧上逆向寻找粒子，再沿光流前进到下一帧。
vec2 wind(vec2 uv){return (texture(velocity,uv).rg*255.-128.)/(288.*4.);}
vec4 sampleField(vec2 uv){
  vec2 origin=uv-phase*wind(uv);
  vec2 delta=wind(origin);
  origin=uv-phase*delta;
  vec2 a=texture(silhouette,origin).rg;
  vec2 b=texture(following,origin+delta).rg;
  vec2 d=(255.*mix(a,b,phase)-40.)/8.;
  // 把最亮的衣缘收进轮廓内，绸扇保持原有光晕。
  d.x-=mix(.44,.59,step(1.5,dance))*(1.-smoothstep(-2.,1.,d.y));
  return vec4(d,texture(folds,origin).r,length(delta));
}
vec3 pigment(vec2 p,float silk,float tone,float id){
  float skirt=smoothstep(-.07,.145,waist.y-p.y);
  float fire=smoothstep(.1,.78,noise(p*5.+vec2(time*.16,-time*.22)));
  vec3 sun=mix(vec3(1.,.16,.026),vec3(1.,.73,.31),fire*.45+.48*id);
  vec3 river=mix(vec3(.06,.31,1.),vec3(.055,1.,.85),fire);
  vec3 rose=mix(vec3(1.,.07,.035),vec3(1.,.43,.17),fire);
  vec3 c=mix(sun,dance<.5?river:dance<1.5?rose:mix(river,sun,.14),skirt);
  if(dance>1.5)c=mix(c,vec3(.24,.58,1.),.15);
  c=mix(c,ivory,smoothstep(.77,1.,id)*.51);
  vec3 fabric=mix(mix(vec3(.94,.055,.027),amber,sat(tone*1.7)),mix(jade,vec3(.3,.83,1.),id),smoothstep(.3,.64,tone));
  return mix(c,fabric,silk);
}
