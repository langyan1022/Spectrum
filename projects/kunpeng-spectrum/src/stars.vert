in vec4 aSeed;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  float side=gl_VertexID%2==0?1.:-1.;
  float u=fract(s.x+.046*flow+.017*flow*s.w);
  float v=s.y;
  float scatter=s.z*s.z;
  float flare=pow(s.w,8.);
  float i=float(gl_VertexID%64);
  float level=levels[int(i)];
  float size=1.02+1.56*flare;
  float b=.7;
  vec3 p;
  vec3 col=mix(skyBlue,moon,step(.7,s.z));
  star=0.;
  if(s.z<.488){
    p=hide(u,v*TAU,1.+.069*sq(s.z*2.));
    b=(.042+1.21*flare)*(.68+.32*sin(991.*s.y+flow*2.3))*(.68+level);
    col=mix(cyan,gold,step(.61,s.y));
    if(s.z>.195){
      vec3 feather=plume(vec2(u,v),vec4(3.,side,floor(i*.5),i),level);
      p=mix(p,feather,smoothstep(.13,.97,morph));
      b*=1.-.5*morph;
    }
    if(s.w>.996){size=7.+18.*s.x;star=1.;b*=1.81;}
  }else if(s.z>=.488&&s.z<.682){
    p=s.z<.59?foil(vec2(u,v),side):fluke(vec2(u,v),side);
    b=(.042+.69*flare)*(.61+.7*level);
    col=mix(cyan,gold,step(.49,v));
  }else if(s.z<.904){
    p=plume(vec2(u,v),vec4(3.,side,floor(i*.5),i),level);
    b=sin(u*PI)*(.028+.91*flare)*(.58+level);
    col=mix(cyan,gold,step(.74,s.w));
  }else{
    p=streamer(vec2(u,v),side,float(gl_VertexID%5));
    b=sin(PI*u)*(.058+.93*flare)*(.53+level);
    col=mix(gold,skyBlue,step(.52,s.y));
  }
  float cloud=.014+.061*sq(s.w)+.26*spray+.069*morph*sq(s.y);
  p+=vec3(hash(s.xy),hash(s.yz),hash(s.wx)) *cloud-.5*cloud;
  p=bend(p);
  b*=(.94+.49*air+.33*pulse(u*.39))*(1.-.36*spray);
  float blaze=smoothstep(.15,.91,u+.19*sin(i*.67)+.12*s.w);
  col=mix(col,mix(mix(jade,cyan,s.w),mix(ember,gold,s.w*s.w),blaze),morph);
  b*=1.-morph*(s.z<.195?.48:.13)+launch*.33;
  size*=1.+morph*.13;
  if(s.w>.998&&morph>.62){star=1.;size=12.+23.*s.z;b*=1.61;}
  if(gl_VertexID<2){
    p=bend(eye(side))+vec3(side*.023,0.,.014);
    star=1.;
    size=42.;
    b=1.19+air+light;
    col=sun;
  }
  vec4 q=modelViewMatrix*vec4(p,1.);
  float scale=clamp(radius/367.,.44,1.86)*clamp(5.3/(-q.z),.58,2.34);
  gl_PointSize=clamp(size*scale,1.12,149.);
  power=col*b*sq(min(1.,size*scale/gl_PointSize));
  gl_Position=projectionMatrix*q;
}
