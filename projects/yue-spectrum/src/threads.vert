in vec4 stream;
out vec3 power;
out float star;

// 将少数星点集中在视线与动作轨迹相切的地方，沿着手势和衣带形成断续的光丝。
void main(){
  float u=stream.x,k=stream.y,s=stream.z,i=stream.w;
  float h=hash(vec2(u*997.+k,i*41.+s));
  float drift=hash(vec2(u*1151.+i,k*17.));
  vec3 eye=safe(vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z));
  float curve=sin(6.*u+flow*1.7+i*1.58);
  float pulse=.38+.62*sq(cos(5.*u-flow*1.3+i*.87+s));
  float spark=pow(h,7.);
  float gain=.69;
  vec3 color=mix(tint,moon,.246);
  vec3 pt;
  float blur=.004;
  float fast=smoothstep(.47,.94,groove);
  if(k==0.||k==1.||k==2.){
    mat3 axis=k==0.?mat3(chest):mat3(head);
    vec3 facing=eye*axis;
    float at=atan(facing.x,facing.z)/TAU;
    float v=at+s*.25+.019*i*curve;
    pt=figure(vec2(u,v),vec3(k,0.,0.));
    gain=(k==0.?1.12:.48)*(.18+1.04*pulse);
    if(k==1.){color=mix(moon,tint,.48);gain*=1.-smoothstep(.38,.884,u);}
    if(k==2.){gain*=.42;color=pearl;}
  }else if(k==3.||k==10.){
    int j=s<0.?0:(k==3.?5:4);
    vec3 A=k==3.?hands[j]:feet[j];
    vec3 B=k==3.?hands[j+1]:feet[j+1];
    vec3 C=k==3.?hands[j+2]:feet[j+2];
    float at=min(1.,u*(k==3.?1.23:1.));
    pt=along(A,B,C,at);
    vec3 tangent=safe(mix(B-A,C-B,smoothstep(.42,.58,at)));
    float width=.019+.023*(1.-smoothstep(.12,.93,at))+.004*hill(at-.66,.12);
    if(k==3.){
      float finger=sat((u-.813)*5.34);
      pt+=hands[j+3]*finger*.134;
      tangent=safe(mix(tangent,hands[j+3],smoothstep(.782,.858,u)));
      width*=1.-smoothstep(.906,1.,u);
      gain=.863;
    }else{
      width=.043+.028*hill(at-.23,.22)+.017*hill(at-.66,.16);
      gain=.013+.317*fast;
    }
    pt+=safe(cross(tangent,eye))*width*(i<.5?-1.:1.);
    color=mix(tint,moon,.38);
  }else if(k==5.){
    float angle=(i+.036*curve+.251*speed*u)/18.;
    pt=figure(vec2(u,angle),vec3(5.,s,mod(i,2.)));
    gain=(.27+.91*pulse)*smoothstep(0.,.246,u)*(1.-smoothstep(.81,1.,u))*(1.-.81*fast);
    color=mix(tint,pearl,.72*step(.75,fract(i*.31)));
    blur=.002+.007*u;
  }else if(k==6.){
    float v=i/8.+.073*curve;
    pt=figure(vec2(u,v),vec3(6.,s,0.));
    float edge=step(.477,abs(i/8.-.5));
    color=mix(tint,pearl,edge*.84);
    gain=(.432+1.331*edge)*(.64+.84*pulse)*(1.-smoothstep(.64,1.,u))*(1.-.54*groove);
    blur=.002+.004*u;
  }else{
    pt=figure(vec2(u,.5+.42*curve),vec3(7.,s,i*.57));
    gain=.48*(1.-smoothstep(.23,.86,u));
    color=mix(tint,pearl,.28);
  }
  float delay=k==7.?u*.81:k==5.?u*u*.44:k==6.?.024*i*sq(u):.046*i*dissolve;
  pt+=wake(k,s,u,delay);
  if(k<=3.||k==10.){
    gain*=1.-.65*dissolve;
    blur+=.024*sq(dissolve);
  }
  pt+=(blur*(1.+.57*accent)+.45*sq(1.-visible))*vec3(drift-.5,h-.5,drift-h);
  vec4 q=modelViewMatrix*vec4(pt,1.);
  gl_Position=projectionMatrix*q;
  gl_PointSize=clamp(radius*5.3/max(.3,-q.z)*(.0047+.0029*spark+.002*accent)*(1.-.41*reflection),1.,15.);
  star=0.;
  power=color*visible*gain*(.36+.79*spark)*pulse*(.78+.34*energy);
}
