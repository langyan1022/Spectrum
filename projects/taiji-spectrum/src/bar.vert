in vec3 position;
in vec4 aMark;
out vec2 uv;
flat out vec4 state;
flat out vec3 rim,ink;
void main(){
  float group=aMark.x,id=aMark.y,row=aMark.z;
  bool big=id<0.;
  float count=big?3.:6.;
  float level=big?octave[int(group)]:levels[int(max(0.,id))];
  float selected=big||selectId.y<0.?atSector(group):atBand(id);
  float dim=selectId.x<0.?1.:mix(.34,1.45,selected);
  float off=big?0.:mod(id,8.)-3.5;
  float angle=(group+off/8.)*TAU/8.;
  vec2 ray=ringPoint(dir(PI*.5-angle),big);
  float a=atan(ray.x,ray.y);
  float grip=lure(ray)*(big?tide.x:tide.y);
  float r=big?.628+.035*row:.792+.0204*row;
  float wave=sweep(r+row*.024,a);
  float echo=ebb(r);
  float hit=pulse((big?.18:.315)+row*.026+abs(off)*.012);
  // 初爻至上爻依次填充，每一列仅有一格处于过渡中。
  float fill=clamp(count*level-row,0.,1.);
  float lift=.55*level+.27*hit+.47*selected;
  float z=big?.012:-.045;
  z+=lift*(big?.042:.056)+wave*(big?.086:.105)+.028*grip;
  r+=.004*lift+.004*wave;
  uv=position.xy*1.48;
  vec2 size=big?vec2(.158,.0237):vec2(.063,.013);
  vec2 p=ringPoint(rotate(-angle)*(vec2(0.,r)+uv*.5*size),big);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z,1.);

  float cold=smoothstep(-.20,.20,polarity(ray));
  float shine=.5+.5*cos(4.*a+1.21*flow+row*.4);
  vec3 metal=mix(vec3(1.,.433,.082),vec3(1.,.75,.35),shine);
  vec3 glow=mix(vec3(1.,.34,.031),vec3(.012,.50,1.),cold);
  vec3 light=mix(vec3(1.,.79,.31),vec3(.33,.89,1.),cold);
  rim=mix(metal,light,.21+.39*grip);
  rim*=dim*((big?1.13:.64)+.24*shine+.61*grip+.32*hit+.55*wave+.44*echo);
  ink=mix(glow,light,.08+.49*row/(count-1.));
  ink*=dim*(1.27+.24*hit+.32*grip+.48*wave+.26*echo);
  if(selected>.5){
    vec3 cue=big?vec3(1.,.66,.23):vec3(.25,.82,1.);
    rim=cue*2.4;
    ink=cue*1.77;
  }
  state=vec4(aMark.w,big?1.:0.,fill,a*3.+row*.8);
}
