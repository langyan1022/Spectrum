// 头部是半椭球，后半段在两条相切圆弧之间逐渐收窄。外圈光丝沿相同截面穿过阴阳鱼。
vec3 body(float u,vec2 section,float time,float beat) {
  float a=(.75*u-.25)*TAU;
  vec2 center,across;
  float r,z;
  if (a<0.) {
    center=vec2(.478*sin(a),.5);
    across=vec2(0.,1.);
    r=.472*cos(a);
    z=.355*cos(a);
  } else {
    float w=cos(.5*a);
    center=vec2(.75*sin(a),.75*cos(a)-.25);
    across=vec2(sin(.5*a),w);
    r=.472*w;
    z=.355*pow(max(0.,w),1.78);
  }
  float flex=smoothstep(.31,1.,u);
  float ripple=sin(14.*u+time*2.13)+.44*sin(21.*u+time*3.6);
  float wave=(.016+.028*beat)*ripple*flex;
  float depth=.11*flex*sin(8.*u+time*2.12)+.034*flex*ripple;
  center+=wave*across;
  vec2 q=center+across*r*section.x-vec2(0.,.5);
  float spiral=(1.-smoothstep(.052,.545,length(q)))*(2.24+.37*sin(1.87*time)+.55*beat);
  q=mat2(cos(spiral),sin(spiral),-sin(spiral),cos(spiral))*q;
  return vec3(q+vec2(0.,.5),depth+z*section.y*(1.+.1*beat));
}
