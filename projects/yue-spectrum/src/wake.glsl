uniform highp sampler2D track;
uniform float dissolve;
vec3 displacement(int col,float delay){
  float y=clamp(delay*45.,0.,44.99);
  int r=int(y);
  vec3 p=mix(texelFetch(track,ivec2(col,r),0).rgb,texelFetch(track,ivec2(col,r+1),0).rgb,fract(y));
  return p-texelFetch(track,ivec2(col,0),0).rgb;
}
vec3 wake(float k,float s,float u,float delay){
  int j=s<0.?0:3;
  if(k==3.||k==4.||k==9.){
    float t=k==4.?1.:u;
    return mix(mix(displacement(j,delay),displacement(j+1,delay),smoothstep(0.,.5,t)),
      displacement(j+2,delay),smoothstep(.5,.94,t));
  }
  if(k==10.||k==11.){
    int m=s<0.?9:11;
    return mix(displacement(m,delay),displacement(m+1,delay),k==11.?1.:smoothstep(.36,.92,u));
  }
  if(k==6.)return displacement(j+2,delay)*(1.-u);
  if(k==1.||k==2.||k==7.||k==8.)return displacement(8,delay);
  if(k==0.)return mix(displacement(6,delay),displacement(7,delay),u);
  return displacement(6,delay);
}
