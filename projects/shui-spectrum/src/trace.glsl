uniform highp sampler2D track;
uniform float fraction;
vec4 history(int joint,float t){
  float f=clamp(t*60.,0.,97.9);
  if(f<=fraction){
    return mix(texelFetch(track,ivec2(joint,0),0),texelFetch(track,ivec2(joint,1),0),f/max(.0001,fraction));
  }
  float pos=f-fraction+1.;
  int row=int(pos);
  return mix(texelFetch(track,ivec2(joint,row),0),texelFetch(track,ivec2(joint,row+1),0),fract(pos));
}
vec3 at(int joint,float t){return history(joint,t).xyz;}
