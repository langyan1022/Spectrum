uniform sampler2D scene,light1,light2,light3,light4,previous;
uniform float dissolve;
in vec2 uv;
out vec4 rgba;
void main(){
  vec3 raw=texture(scene,uv).rgb;
  vec3 bloom=.12*texture(light1,uv).rgb+.17*texture(light2,uv).rgb
            +.23*texture(light3,uv).rgb+.36*texture(light4,uv).rgb;
  vec3 color=raw+bloom*.52+max(vec3(0),bloom-.15)*.48;
  color=1.-exp(-color*1.12);
  color+=smoothstep(vec3(1.15),vec3(4.),raw)*.092;
  color*=1.-.34*smoothstep(.35,.73,length(uv-.5));
  color+=(hash2(gl_FragCoord.xy)-.5)*.004;
  if(dissolve<1.)color=mix(texture(previous,uv).rgb,color,smoothstep(0.,1.,dissolve));
  rgba=vec4(color,1.);
}
