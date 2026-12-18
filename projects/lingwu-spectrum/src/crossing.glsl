uniform int people,stars;

// 交接点的位置只取决于粒子编号、音乐和舞台时钟。前后两个视频的裁切、人数都不会改变星河。
void crossSky(float id,float a,float b,float c,float d,float e,float k,bool onBody,vec2 velocityAtHem,vec4 hands,
              inout vec2 p,inout vec3 color,inout float size,inout int kind,inout vec3 tail){
  float side=flight<0.?-1.:1.;
  float beat=side*(1.-spread);
  float lane=min(2.,floor(a*3.));
  float signX=lane==1.?-1.:1.;
  float z=random(id+3654.);
  float depth=pow(z,4.);
  float drive=band(.04+.91*d);
  float wave=rippleFront(p);
  float launch=.015+.265*wave+.135*k-.035*drive;
  float t=smoothstep(max(.0,launch),.76+.12*e,spread);
  float curve=4.*t*(1.-t);
  float breath=.18*phase+.72*beat;
  float seed=random(id+73.);
  float radius=min(ar*.49,1.24);
  // 一部分星点随风散向高处，其余沿三条倾斜的光流穿过远近景。
  float v=fract(.53*a+.47*seed+.48*d);
  float u=v*2.-1.;
  float angle=4.3*u+breath+lane*2.094;
  float twist=angle*2.14+5.*fract(c*3.)+.85*sin(angle);
  float thickness=(.021+.13*pow(k,3.))*(.82+.26*drive+.21*kick);
  float ribbon=.61+.185*sin(angle)+.083*u*signX+.054*cos(1.71*angle-breath);
  vec2 skyPoint=vec2(u*radius,ribbon);
  skyPoint+=vec2(.071*cos(twist)*min(ar,1.),sin(twist)*.031);
  skyPoint+=vec2((e-.5)*min(ar,1.),b-.5)*thickness*2.;
  float dust=smoothstep(.57,.81,seed);
  float whirl=2.2*breath+6.*e;
  vec2 mist=vec2(radius*(a*2.-1.)+.06*min(ar,1.)*cos(whirl+b*5.),.24+.75*b+.061*sin(whirl+a*6.));
  skyPoint=mix(skyPoint,mist,dust);
  vec2 axis=vec2(0.,.57);
  skyPoint=axis+(skyPoint-axis)*(.94+.19*depth+.056*bass+.057*kick);
  skyPoint+=look*(z-.45)*.096;
  skyPoint=mix(axis+(skyPoint-axis)*.48,skyPoint,motion);
  // 水袖的光流决定离身方向。回聚时先分成几股，各自找到下一帧的衣纹。
  vec2 destination=skyPoint-p;
  vec2 curl=vec2(-destination.y*min(ar,1.),destination.x/max(1.,ar));
  vec2 wind=curl*(.37*signX+.10*sin(whirl+4.*b))+
            vec2((a-.5)*min(ar,.8)*.24,.082+.072*e)-side*clamp(velocityAtHem*3.,vec2(-.1),vec2(.1));
  p+=destination*t+wind*curve*motion;
  // 每股光流都从手腕、肩侧或衣摆延伸。最亮的线芯带着周围较松散的星尘一起回旋。
  float thread=1.-smoothstep(.24,.38,seed);
  float weave=thread*smoothstep(.18,.58,spread);
  if(weave>0.){
    float s=d*2.-1.;
    float path=3.35*s+.78*sin(phase*.49)+1.86*beat;
    float braid=path*1.8+.76*lane+breath;
    float wavelet=fract(7.*k);
    float strand=path+floor(5.*k)*.041;
    vec2 high=vec2(s+.115*sin(braid),.60+.183*signX*sin(strand)+.071*sin(braid));
    high.x*=radius;
    high+=vec2(.042*cos(strand*2.+lane),.045*sin(strand*1.92+lane))*(lane-1.);
    high+=vec2(c-.5,wavelet-.5)*(.005+.064*e*e*e+.014*kick);
    high=axis+(high-axis)*(.976+.045*bass+.036*kick);
    high+=.024*look*(b-.5);
    vec2 source=atPoint(centers[mode==1?int(lane):0])-vec2(0.,.12);
    if(mode!=1&&lane!=1.)source=mix(source,lane<1.?hands.xy:hands.zw,.79);
    float travel=smoothstep(.14+.132*abs(s)+.051*wavelet,.88+.066*k,spread);
    vec2 stream=mix(source,high,travel);
    stream+=4.*travel*(1.-travel)*vec2((lane-1.)*.12*min(ar,1.),.144+.122*signX*cos(strand));
    p=mix(p,mix(axis+(stream-axis)*.48,stream,motion),weave);
  }
  float flare=pow(.5+.5*sin(8.*tm+59.*v+7.*e+lane),8.);
  float glow=.59+.47*drive+.26*mid+.48*kick+.31*flare;
  vec3 silk=mix(vec3(.055,.73,1.),vec3(.72,.23,1.),smoothstep(-.61,.36,u+.43*cos(angle)));
  silk=mix(silk,accent(),.29);
  vec3 star=mix(silk,mix(vec3(1.,.39,.085),pearl,.22+.68*e),lane==0.?1.:smoothstep(.63,.98,k));
  star=mix(star,pearl,.48*flare+.19*depth);
  vec3 filament=lane==0.?vec3(1.,.49,.109):lane==1.?vec3(.043,.82,1.):vec3(.61,.168,1.);
  star=mix(star,filament,.89*weave);
  float crest=pow(.5+.5*cos(d*22.-phase*3.7-6.*beat),6.);
  float intensity=(.17+.44*e+depth*.25)*glow*(1.-.53*dust)+weave*(.19+.51*crest);
  float starSize=(.78+.92*e+1.63*depth+flare*.73+.41*drive);
  float glint=bell((spread-launch-.097)*9.5)*smoothstep(0.,.1,spread)*motion;
  float mainStar=float(gl_VertexID<stars);
  float opacity=onBody?1.-(1.-mainStar)*smoothstep(.31,.86,t):max(smoothstep(.09,.61,t),weave*.91);
  float blend=max(smoothstep(.005,.63,t),weave*.87);
  float exposure=1.-(.42+.09*float(mode==1))*bell((spread-.326)*6.71);
  exposure*=1.-.31*(1.-smoothstep(.52,1.36,ar))*smoothstep(.03,.5,spread);
  color=mix(color+pearl*.07*glint,star*intensity,blend)*opacity*exposure;
  size=mix(size*(1.+.12*glint),starSize,blend);
  if(blend>.72)kind=0;
  if(z>.967&&e>.77&&t>.14){
    kind=1;
    size*=1.+2.35*blend;
    color*=1.+.43*blend;
  }else if(d>.62&&curve>.32&&motion>.5&&weave<.4){
    vec2 tangent=destination+wind*4.*(1.-2.*t);
    float lengthening=curve*min(1.,2.*length(tangent));
    tail=vec3(atan(tangent.y,tangent.x),1.+(1.+3.*depth)*lengthening,0.);
    size*=tail.y;
    color*=.78;
    kind=4;
  }
}
