in vec3 eyeSpace;
in vec2 st;
flat in vec4 key;
flat in float intensity;
out vec4 rgba;
float pen(float x,float w){
  return 1.-smoothstep(w,w+max(fwidth(x)*.92,.0001),abs(x));
}
float grain(vec2 q){
  return .5*mist(q)+.28*mist(q*2.11)+.15*mist(q*5.8)+.07*mist(q*17.);
}
// 把卷云、星斑和金线直接画在曲面坐标里。
float cloud(vec2 q){
  float a=atan(q.y,q.x+.00001);
  float r=length(q);
  float arc=abs(fract(.15915*a-1.48*r)-.5);
  return (1.-smoothstep(.16,.87,r))*(hill(arc,.027)+.48*hill(arc-.084,.02));
}
vec3 torso(float u,float angle,float lightSide,float rim,float glitter){
  float h=sin(angle);
  float side=asin(clamp(h,-.999999,.999999));
  float mouth=-.093-.136*sin(min(1.,u/.218)*PI)+.27*smoothstep(.204,.45,u);
  float lip=(h-mouth);
  float throat=(1.-smoothstep(-.74,-.29,h))*(1.-smoothstep(.04,.85,u));
  float m=1.-smoothstep(.146,.215,u);
  throat=mix(throat,1.-smoothstep(-.036,.01,lip),m);
  vec2 q=vec2(u*5.8,side);
  float colorField=grain(q*vec2(3.1,4.)+vec2(-.13*flow,0.));
  float veins=grain(vec2(u*4.1,side*5.73+colorField)-vec2(.14*flow,.015*flow));
  float fire=pulse(.052+.53*u);
  vec3 dark=mix(indigo,vec3(.004,.174,.276),.21+.68*colorField);
  vec3 seaTint=mix(dark,jade*.61,1.3*smoothstep(.32,.88,veins));
  vec3 kun=seaTint*(.21+.83*lightSide+.88*sq(max(0.,h)));
  float ribs=abs(fract((angle+PI*.5)*7.69+.42*sin(13.*u+1.3*h))-.5);
  vec3 chin=mix(vec3(.023,.078,.214),vec3(.52,.843,.969),veins);
  kun=mix(kun,chin*(.34+.69*lightSide+.16*fire)*(.55+.42*smoothstep(.0,.24,ribs)),throat);
  kun*=1.-.94*pen(lip,.017)*m;
  kun+=gold*(pen(lip+.038,.003)*.58+hill(lip-.026,.013)*.28)*m;
  float current=side-.125*sin(u*13.5+.22*flow)-.46*sin(u*4.83)+.134;
  float line=hill(current,.015)+.5*hill(current-.063,.009);
  line+=.84*hill(current+.34-.121*cos(u*29.),.013)*smoothstep(.217,.38,u);
  line+=hill(side-.34-.195*sin(9.*u),.018)*(1.-smoothstep(.13,.3,u));
  float scroll=cloud((q-vec2(1.52,.37))*1.32)+cloud((q-vec2(2.34,.02))*vec2(-1.56,1.56));
  scroll+=cloud((q-vec2(3.36,-.35))*1.5)+cloud((q-vec2(4.27,-.262))*1.49);
  float sparkle=pow(sat(veins*1.18),9.)*(1.-throat);
  kun+=mix(cyan,skyBlue,colorField)*(.26+.58*fire+.49*mid)*sparkle;
  kun+=mix(gold,sun,veins)*(.51+.57*fire+.45*mid)*(line+1.42*scroll);
  float shoal=grain(vec2(18.*q.x-1.1*flow,16.*side+6.*veins));
  float starDust=mist(vec2(q.x*226.,side*97.));
  float freckles=pow(starDust,14.)*smoothstep(.24,.81,shoal);
  kun*=.52+.66*shoal+.23*starDust;
  kun+=mix(skyBlue,gold,sat(1.9*veins-.49))*freckles*(4.+4.3*air+3.*fire);
  kun+=cyan*(.14+.17*fire)*hill(veins-.58,.018)*smoothstep(.32,.65,shoal);
  kun+=skyBlue*glitter*(.08+.44*sq(veins));
  kun+=mix(cyan,moon,.39+.36*h)*(.47+.26*fire+.26*hover)*rim;
  // 鹏的头冠、颈羽与胸部
  float darkEye=hill(u-.112,.092)*hill(h-.11+1.61*(.114-u),.4);
  float thread=side+.42*u+.24*sin(u*8.+side*2.-.74*flow)+.12*veins;
  float twine=abs(fract(thread*5.71)-.5);
  float rays=mist(vec2(thread*183.,u*5.-1.7*flow));
  vec3 bird=mix(jade*.28,sun,.21+.44*veins)*(.25*rays+.21*shoal);
  bird+=mix(gold,moon,rays)*(.79*hill(twine,.041)+.74*line+1.53*scroll+.89*pow(rays,6.));
  bird+=mix(sun,skyBlue,veins)*(.68*hill(veins-.562,.028)+.47*fire)*shoal;
  bird*=1.-.94*darkEye;
  bird+=gold*(1.13*rim+.081*glitter+3.58*freckles);
  return mix(kun,bird,morph);
}
vec3 vane(vec2 uv,float index,float level,float rim,float sideLight){
  float u=uv.x,v=uv.y*2.-1.;
  float x=abs(v);
  float line=hill(x,.056)+.17*hill(x,.17);
  float strand=fract(u*41.-x*4.79+sin(u*4.1));
  float barbs=.12+.41*pow(strand,3.9)+.28*mist(vec2(138.*u-17.*x,9.*v));
  float edge=smoothstep(.83,.98,x);
  float gilded=.5+.5*cos(index*2.43);
  float full=1.-smoothstep(level-.018,level+.022,u);
  float peak=hill(u-level,.018)*smoothstep(.0,.21,level);
  float gleam=hill(u-fract(flow*.43-index*.027),.09);
  float f=sin(PI*u);
  float fibre=v+.137*sin(8.*u-.77*flow+index*.31)+.142*sin(5.*v+8.*u);
  float flame=mist(vec2(16.*fibre,6.71*u-1.7*flow));
  float glimmer=mist(vec2(59.*fibre,4.*u-1.4*flow));
  float point=pow(mist(vec2(396.*u,48.*v)),9.);
  float hot=smoothstep(.04,.84,u+.26*gilded+.26*flame-.24);
  vec3 thread=mix(mix(jade,skyBlue,.62*gilded),mix(ember,gold,.08+.75*gilded),hot);
  vec3 bird=thread*(.036+.18*full+.053*barbs)*(.196+.97*flame);
  bird+=thread*(1.13*hill(x,.027)+.69*edge+.58*pow(glimmer,5.)+.28*pow(strand,15.));
  float surgeLine=hill(u+.22*index/32.-(age-2.42)*1.74,.137);
  bird+=mix(gold,moon,glimmer)*surgeLine*(.71*glimmer+.54*line+edge);
  bird+=mix(thread,moon,.32)*(.22*line+.47*peak+2.67*point+.27*gleam);
  bird*=.58+.73*flame+.25*level+.35*launch;
  bird+=mix(sun,moon,gilded)*(.73+.91*level)*pow(u,12.);
  bird+=mix(ember,sun,gilded)*(.5+level)*pow(max(0.,sin(PI*u)),.6)*hill(x-.81,.096);
  vec3 cold=mix(cyan,gold,.051+.92*pow(gilded,3.));
  vec3 fish=cold*(.104*barbs+.31*line+.16*edge+.52*full+.81*peak+.24*gleam);
  fish*=.22+.78*f;
  return mix(fish,bird,morph);
}
void main(){
  vec3 n=safe(cross(dFdx(eyeSpace),dFdy(eyeSpace)));
  vec3 view=-safe(eyeSpace);
  float edge=1.-sat(abs(dot(view,n)));
  float rim=pow(edge,2.29);
  vec3 source=safe(mix(vec3(-.52,1.,.34),vec3(.46,.81,-.29),morph));
  float lighting=.16+.84*max(0.,dot(n,source));
  float glitter=pow(sat(dot(reflect(-view,n),source)),9.);
  float u=st.x,v=st.y;
  int kind=int(key.x+.5);
  vec3 color;
  if(kind==0){
    color=torso(u,v*TAU,lighting,rim,glitter);
  }else if(kind==1||kind==2||kind==5){
    float z=cos(TAU*v);
    float a=abs(z);
    float vein=abs(fract((z+.24*sin(5.*u)+.27*sin(4.*u+3.*z))*7.4)-.5);
    float striation=mist(vec2(14.*u,131.*z+.34*sin(11.*u)));
    vec3 blue=mix(indigo,jade, (.061+.34*striation+.33*a*a)*(.51+lighting));
    blue+=mix(skyBlue,gold,smoothstep(.86,.98,a))*(.091*hill(vein,.068)+.28*rim+.56*pow(a,18.)+.074*glitter);
    if(kind==5)blue+=cyan*(.095+.53*pow(v,8.));
    float layers=fract(u*24.+.36*cos(9.*z)-2.3*z);
    vec3 stream=mix(cyan,gold,smoothstep(.24,.92,u+.19*z));
    stream*=.064*striation+.117*pow(layers,10.)+.21*hill(vein,.041)+.23*pow(striation,6.);
    stream+=mix(gold,skyBlue,u)*(.49*rim+.21*pow(a,16.));
    color=mix(blue,stream,morph);
  }else if(kind==3||kind==4||kind>=10){
    if(kind==4&&morph<.37)discard;
    if(kind>=10&&morph<.47)discard;
    color=vane(st,key.z,intensity,rim,lighting);
    if(kind>=10){
      float plumeMask=hill((v-.5)*2.,.73);
      color*=.29+.36*plumeMask;
      color+=.065*cyan*pow(1.-u,3.);
    }
  }else if(kind==6){
    float d=length(vec2((u-.5)*2.4,cos(v*TAU)*.54));
    color=mix(ember,moon,.24)*(hill(d-.405,.14)*2.7+hill(d,.47)*.094);
    color+=gold*(.64+.72*air)*hill(d-.83,.08)+glitter*moon;
  }else if(kind==7){
    float seam=sin(v*TAU)+.24+.16*sin(u*6.);
    color=mix(ember,gold,.63+.27*cos(v*TAU))*(.062+.16*lighting+.84*rim+.26*glitter);
    color+=gold*1.34*hill(seam,.087);
    color*=1.-.76*hill(u-.48,.079)*hill(sin(v*TAU)-.31,.164);
    color+=gold*(.55*rim+.54*pow(abs(cos(v*TAU)),8.)+.167);
  }else if(kind==8){
    float x=abs(2.*v-1.);
    vec3 feather=mix(sun,moon,.18+.52*pow(x,5.))*(.38+.52*lighting+.42*air+hill(x,.129));
    vec3 brow=mix(jade,gold,.35+.48*sq(cos(key.z)))*(.19+.77*hill(x,.18)+.41*pow(x,4.));
    color=mix(brow,feather*(.43+.611*sq(cos(key.z)))*(.33+.59*hill(x,.16)+.79*pow(x,5.)),morph);
  }else{
    float x=abs(2.*v-1.);
    color=mix(mix(cyan,gold,step(1.99,key.z)),gold,morph)*(.52+air+.66*intensity);
    color*=sq(1.-u)*(.11+.61*hill(x,.26)+.38*hill(x-.78,.13));
  }
  float opacity=1.;
  if(kind==3)opacity=morph;
  if(kind==9)opacity=0.;
  float dissolve=mist(st*vec2(286.,71.));
  float molten=sin(PI*morph);
  // 星云在羽脉与脊线附近凝聚，云海从羽丝间透过。
  float spirit=smoothstep(.17,.83,morph);
  if(kind!=6&&kind!=9){
    float haze=mist(st*vec2(11.,16.)+vec2(-flow*.72,key.z));
    float vapor=kind==0?.39:kind==7?.31:kind==1||kind==2?.59:.383;
    float threshold=.27*molten+spirit*(vapor+.24*(.5-haze));
    color*=mix(1.,.13+.87*smoothstep(threshold-.086,threshold+.094,dissolve),spirit);
    if(dissolve<threshold-.105)discard;
    opacity*=1.-spirit*(kind==0?.76:.95);
    color*=mix(1.,.56+.72*haze+.31*pow(dissolve,8.),spirit);
  }
  color+=mix(cyan,gold,morph)*molten*(.064+.36*rim+.14*dissolve);
  color*=.99+.194*light+.098*mid;
  rgba=vec4(color,opacity);
}
