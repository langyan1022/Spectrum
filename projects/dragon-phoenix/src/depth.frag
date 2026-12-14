#version 300 es
#define RAY 0
precision highp float;
uniform highp sampler2D distanceMap;
in vec3 light;
in float depth;
out vec4 result;
void main(){
  float weight=1.;
#if !RAY
  vec2 uv=gl_PointCoord*2.-1.;
  float a=max(0.,1.-dot(uv,uv));
  weight=a*a;
#endif
  float z=texelFetch(distanceMap,ivec2(gl_FragCoord.xy),0).r;
  float delta=1.92-.04/(1.004-z)-depth;
  // 外表面后的光丝按穿入距离衰减，贴近的羽枝和鬃毛仍可相互透光。
  float through=exp(-max(0.,delta-.003)*43.);
  weight*=through*(1.-.49*smoothstep(.0,.83,-depth));
  result=vec4(light,dot(light,vec3(.83,.14,.03))*smoothstep(-.048,.052,depth))*weight;
}
