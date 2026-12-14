in vec2 loc;
uniform vec3 contact;
uniform vec2 footprints[3];
out vec4 rgba;
void main(){
  if(reflection>.5)discard;
  float r=length(loc),a=atan(loc.y,loc.x);
  if(r>2.08)discard;
  float wet=mist(loc*vec2(12.,61.)+vec2(.33*time,1.67*time));
  float angle=a+flow*.83;
  float edge=.354+.121*sin(4.*angle)+.08*cos(angle*8.+time)+.27*force;
  float foam=hill(r-edge+.14*(wet-.5),.144)*(.35+.7*wet);
  float crest=r+wet*.069+.033*sin(5.*a+flow);
  float w=sin(47.*crest-6.1*flow+.52*sin(8.*angle));
  float curl=.057+.13*wet+.26*pow(.5+.5*w,8.);
  float ring=0.;
  for(int i=0;i<3;i++){
    float age=beats[i];
    if(age>1.562)continue;
    vec2 source=footprints[i]-contact.xz;
    float d=length(loc-source)+.054*(wet-.5);
    float dr=d-(age*1.186+.12);
    ring+=(hill(dr,.023)+.56*hill(dr+.123,.037)+.28*hill(dr+.198,.02))*exp(-age*1.427);
  }
  vec3 tint=spring(variant);
  vec3 spray=tint*(hill(r,.856)*curl+.451*foam+.48*ring);
  spray+=vec3(.73,.955,1.)*(.23*ring+.107*foam)*pow(wet,2.);
  rgba=vec4(spray*visible*(1.-smoothstep(1.27,2.076,r))*(.89+force-.55*leap),0.);
}
