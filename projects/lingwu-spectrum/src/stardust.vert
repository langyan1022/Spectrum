uniform int layer;
uniform vec4 trail[28];
uniform vec4 falling[108];
out vec3 ink;
out vec3 art;
flat out int type;
vec4 threadAt(float age){
  float n=min(26.999,age*27.);
  return mix(trail[int(n)],trail[int(n)+1],fract(n));
}
void main(){
  int idx=gl_VertexID;
  float id=float(idx)+.37;
  float a=random(id),b=random(id+1222.),c=random(id+712.),d=random(id+342.);
  float e=random(id+7212.),k=random(id+17011.);
  float size=1.;
  vec2 p=vec2(0.);
  art=vec3(0.);
  type=0;
  gl_Position=vec4(3.,3.,0.,1.);
  gl_PointSize=1.;
  ink=vec3(0.);
  if(layer==0){
    // 独舞时把更多的采样点分给人物，保留一圈稀疏采样覆盖水袖和发带。
    vec2 q=vec2(a,b);
    if(random(id+83.)<.77)q=(q-vec2(.5,.46))*vec2(mode==1?.93:.68,.92)+vec2(.5,.46);
    q+=.0018*vec2(cos(phase*1.25+d*TAU+q.y*34.),sin(phase*1.5+c*TAU+q.x*34.));
    vec2 f=spread>.9||idx>=people?vec2(0.):sampleAt(q);
    bool onBody=f.x>=.085;
    vec2 v=vec2(0.);
    if(!onBody){
      if(idx>=stars||spread<.2)return;
      int group=mode==1?min(2,int(a*3.)):0;
      vec2 head=atPoint(centers[group]);
      p=vec2(head.x,mix(foot,head.y,b));
    }else{
      vec2 diff=1.85/dims;
      vec2 dx=sampleAt(q+vec2(diff.x,0.))-sampleAt(q-vec2(diff.x,0.));
      vec2 dy=sampleAt(q+vec2(0.,diff.y))-sampleAt(q-vec2(0.,diff.y));
      float edge=sat(length(vec2(dx.x,dy.x))*1.98);
      float detail=fabric(q);
      float fold=sat(length(vec2(dx.y,dy.y))*3.6)*detail;
      float energy=band(1.-b);
      float lit=.24+.55*f.y+.084*(1.-detail)+(.74+.09*detail)*edge+.55*fold;
      float r=fract(c+phase*(.17+.12*d));
      float flash=pow(.5+.5*sin(d*256.+tm*(2.+e*7.)),9.);
      vec2 surface=atPoint(q);
      vec2 dl=surface-trail[0].xy,dr=surface-trail[0].zw;
      vec4 past=threadAt(.18);
      v=.19*((trail[0].xy-past.xy)*exp(-dot(dl,dl)*46.)+(trail[0].zw-past.zw)*exp(-dot(dr,dr)*46.));
      float speed=sat(length(v)*37.);
      float drift=pow(r,5.)*(.055*edge+.004+.016*energy+.034*surge);
      p=surface;
      float z=(d-.5)*(.035+.075*f.y)+.04*f.y;
      p+=z*look*vec2(.38,-.25);
      p+=vec2(sin(q.y*21.+phase*1.3+k*TAU),cos(q.x*28.+k*TAU-phase*.7)+.65)*drift;
      p-=v*pow(e,4.)*(1.68+3.6*edge+2.*kick);
      vec3 col=mix(hue(q,f.y),pearl,sat(.24*fold+.33*edge+.38*flash));
      size=(.7+1.75*pow(k,3.)+flash*1.27+.49*energy+.24*speed)*(.88+.31*edge);
      float energyScale=.68+.28*energy+.17*mid+.17*kick;
      ink=col*f.x*lit*energyScale*(.40+.68*c+.82*flash)*(1.-.45*r*r);
      if(k>.987&&flash>.32&&detail>.38){type=1;size*=2.55;ink*=1.48;}
    }
    if(spread>0.)crossSky(id,a,b,c,d,e,k,onBody,v,trail[0],p,ink,size,type,art);
  }else if(layer==1){
    // 外侧丝带的起点与水袖同步。发光经线的振幅分别取自 64 个频段。
    float signX=idx%2==0?-1.:1.;
    float age=a*a;
    vec4 c1=threadAt(a*.91);
    vec2 anchor=signX<0.?c1.xy:c1.zw;
    vec2 now=signX<0.?trail[0].xy:trail[0].zw;
    float energy=band(signX<0.?a*.5:1.-a*.5);
    float s=sin(a*PI),run=phase*1.42+signX*.65;
    float rail=floor(5.*b);
    float flow=run+rail*.27;
    float reach=min(ar*.39,.68);
    p=mix(now,anchor,smoothstep(0.,.21,a)*.72);
    p.x+=signX*reach*(a+.042*s*sin(a*10.-flow));
    p.y+=s*(.132*sin(6.*a-flow)+.037*cos(9.*a+flow)+.032*(rail-2.))-.08*age;
    p.y+=s*(.086+.067*bass)*energy*(d-.32);
    float strand=(c-.5)*.028*sin(a*PI)*cos(12.*a-flow+rail*.77);
    p.y+=strand;
    p+=vec2(cos(21.*e+phase+a*11.),sin(e*19.+phase*1.13+a*13.))*(.0024+(.035+.04*air)*pow(k,4.)*a);
    float shimmer=pow(.5+.5*cos(a*43.-phase*4.+16.*k),6.);
    float taper=pow(1.-a,1.4)*smoothstep(.0,.08,a);
    vec3 silk=mix(accent(),pearl,smoothstep(.49,.98,b));
    size=.65+1.21*pow(d,5.)+1.05*shimmer;
    p.y+=spread*spread*(.12+.26*k);
    ink=silk*(.106+.40*shimmer+.43*pow(d,7.))*taper*(.74+energy+mid*.64)*(1.-smoothstep(.04,.61,spread));
  }else if(layer==2){
    // 星空绕远处的天极转动，近处的星屑有独立的视差。
    p=vec2((a-.5)*(ar+1.55),b*2.17-.19);
    vec2 axis=vec2(.11,.89);
    float orbital=phase*(.012+.003*d);
    p=axis+spin(orbital)*(p-axis);
    if(p.y<.23)return;
    vec2 track=axis+spin(-phase*.011)*(p-axis);
    float galactic=bell((track.y-.867+.21*sin(track.x*3.57+.3)+.043*sin(track.x*18.))/.148);
    float v=smoothstep(.3,.66,p.y)*sat(.37+galactic*.91);
    float sparkle=pow(.5+.5*cos(c*TAU+tm*(1.+4.*d)),7.);
    float energy=band(.55+.44*d);
    float bright=pow(k,8.);
    size=1.14+bright*1.88+sparkle*1.06+energy;
    ink=mix(vec3(.48,.66,1.),pearl,e)*v*(.28+.63*bright+.92*sparkle+energy*.65);
    if(c>.963){type=1;size*=3.57;ink+=v*.42;}
  }else if(layer==3){
    // 桃花分簇，花枝摆动的相位随末端距离逐渐变化。
    vec2 root=vec2(0);
    int cluster=idx%7;
    if(cluster==0)root=vec2(.036,.067);
    if(cluster==1)root=vec2(.088,.101);
    if(cluster==2)root=vec2(.124,.062);
    if(cluster==3)root=vec2(.185,.037);
    if(cluster==4)root=vec2(.245,.081);
    if(cluster==5)root=vec2(.198,.133);
    if(cluster==6)root=vec2(.294,.084);
    vec2 screen=vec2(.5,horizon)+(root-vec2(.5,.73))*vec2(sceneWidth(),-(1.-horizon)/.73);
    p=screen-vec2(.5,0.);
    float swing=sin(tm*1.2+p.x*5.7)+.5*cos(tm*2.+p.x*8.);
    p+=spin(-.36)*vec2((a-.5)*.141,.058*(b-.5))*(.3+.7*d);
    p+=vec2(.007,.008)*(swing+.43*sin(tm*2.1+c*14.))*(.32+.85*d+.38*bass);
    size=3.+13.*pow(c,2.);
    type=2;
    art=vec3(d*TAU+swing*.35,.48+.52*e,c);
    ink=mix(vec3(1.,.153,.29),vec3(1.,.77,.68),e)*(.084+.22*c+.125*mid);
  }else if(layer==4){
    vec4 flower=falling[idx];
    if(flower.z<.0001)return;
    p=flower.xy;
    size=flower.z*1150.;
    art=vec3(k*TAU+tm*(1.+d)+sin(2.3*tm+e*TAU),.18+.82*abs(sin(tm*(1.24+d)+TAU*c)),a);
    type=3;
    ink=mix(vec3(1.,.218,.285),vec3(1.,.745,.585),c)*(.34+.47*a+.24*mid)*flower.w;
  }else{
    float t=fract(.052*phase*(.27+.7*d)+b);
    float angle=TAU*(a+.013*phase*(.47+d));
    float radius=.11+.84*k;
    p=vec2(cos(angle)*radius,foot+sin(angle)*radius*.13+(t*t)*.7);
    p.x+=sin(t*7.+c*TAU+tm*.3)*(.02+.015*mid);
    p+=look*(c-.5)*.07;
    float flash=pow(.5+.5*sin(e*TAU+tm*2.),5.);
    size=.74+1.47*e+1.3*flash+air;
    ink=mix(gold,pearl,c)*(.13+.73*flash+.48*kick)*sin(PI*t);
    if(c>.95){size*=2.4;type=1;}
  }
  gl_Position=vec4(p.x*2./ar,2.*p.y-1.,0.,1.);
  gl_PointSize=clamp(size*pow(res.y/860.,.78),1.,45.);
}
