in vec4 aSeed;
uniform int layer;
uniform float amount;
out vec3 power;
out float star;
void main(){
  vec4 s=aSeed;
  float side=mod(float(gl_VertexID),2.);
  float bright=1.,size=1.,heat=1.;
  vec3 p;
  star=0.;
  if(layer<=1){
    bool strand=layer==1;
    float i=floor(float(gl_VertexID)/2.);
    float band=floor(i/960.);
    float lane=(strand?noise21(vec2(band,4.)):s.y)*2.-1.;
    float u=strand?(mod(i,960.)+s.x*.76)/960.:fract(s.x+flow*(.087+.134*s.w));
    float force;
    p=current(u,lane,side,force);
    float crest=pow(.5+.5*cos(u*21.-flow*3.6+lane*5.),4.);
    float fade=smoothstep(.0,.066,u)*(1.-smoothstep(.19,1.,u));
    heat=.083+.45*crest+.17*s.z;
    if(strand){
      size=1.47+.56*crest;
      bright=(.075+.26*crest)*(.72+.28*sin(14.*u+flow+band));
    }else{
      p+=(s.zwx-.5)*(.019+sq(u)*.48+force*.074)*s.z;
      size=.85+1.98*s.w;
      bright=(.05+.92*pow(s.w,8.))*(.51+.49*sq(sin(8.*u-flow+s.y*42.)));
      if(s.w>.997){star=1.;size=8.+21.*s.z;bright*=2.8;}
    }
    bright*=fade*(.92+mid*.32+force*.83);
  }else if(layer==2){
    float r=.96+2.87*pow(s.y,1.28);
    float a=s.x*TAU+time*.013/(r*r);
    p=vec3(dir(a)*r,(s.z-.65)*3.);
    heat=s.y;
    float flicker=.6+.4*sin(s.x*443.+time*(1.52+s.w));
    size=.98+2.*s.w;
    bright=(.06+.75*pow(s.w,5.))*flicker*(.93+air);
    if(s.w>.982){star=1.;size=7.+23.*s.y;bright*=1.67;}
  }else if(layer==3){
    float t=fract(s.x+flow*(.093+.074*s.z));
    float a=TAU*s.y-.13*flow+t*(.71+s.z);
    int id=int(mod(floor((PI*.5-a)*64./TAU+4.),64.));
    float signal=bands[id]*.27+kick*.12+burst*.26;
    float r=.96+.43*t*t+t*signal+.079*cos(5.*a+s.w*.9+flow*.53);
    vec2 cloud=ringPoint(dir(a),false);
    p=vec3(cloud*r,.21*sin(3.*a+s.z*3.+flow)*t);
    heat=s.z;
    size=.86+s.w*1.93;
    bright=smoothstep(.0,.33,t)*pow(1.-t,1.34)*(.21+1.9*pow(s.w,7.))*(1.+signal*3.);
    if(s.w>.996){star=1.;size=11.+14.*s.z;bright*=1.82;}
    side=smoothstep(-.43,.43,polarity(cloud));
  }else if(layer==4){
    // 内圈接住鱼眼送出的光点，外圈从经过身旁的卦爻接力。
    // 两股粒子分别向外和向内行进，交接时沿切线弯曲。
    float id=mod(float(gl_VertexID),64.);
    bool bridge=gl_VertexID%3==0;
    bool back=mod(floor(float(gl_VertexID)/64.),2.)>.5;
    vec2 tip=ringPoint(dir(PI*.5-(id-3.5)*TAU/64.),false);
    float sec=floor(id/8.);
    float link=1.;
    if(bridge){
      vec2 q=inverse(mat2(guaPose))*tip;
      float k=atan(q.x,q.y)*8./TAU;
      sec=mod(floor(k+.5),8.);
      link=1.-smoothstep(.29,.498,abs(fract(k+.5)-.5));
    }
    vec2 hub=ringPoint(dir(PI*.5-sec*TAU/8.),true);
    float relative=polarity(hub);
    float eye=step(relative,0.);
    vec3 origin=fishPose*eyePosition(eye);
    vec3 middle=vec3(hub*.632,.038);
    vec3 stop=vec3(tip*(.79+.102*levels[int(id)]),-.021);
    float t=fract(s.x+flow*(bridge?.97:.56)*(1.+.52*s.y));
    if(back)t=1.-t;
    float bow=sin(t*PI);
    vec3 start=bridge?middle:origin;
    vec3 end=bridge?stop:middle;
    vec2 tangent=vec2(-hub.y,hub.x);
    float amountBow=(bridge?.034:.083)*((back?1.:-1.)+.21*sin(6.*t+flow+sec));
    p=mix(start,end,t);
    p.xy+=tangent*bow*amountBow;
    p.z+=bow*(back?-.036:.07);
    p+=(s.yzw-.5)*(.015+.031*bow)*(.67+.37*sin(6.*t+sec+flow));
    float focus=bridge?(selectId.y<0.?atSector(floor(id/8.)):atBand(id)):atSector(sec);
    float signal=bridge?levels[int(id)]:octave[int(sec)];
    float route=bridge?.66+.34*t:.66*t;
    float wave=back?pulse(.51+.42*(1.-route)):pulse(.42*route);
    float gate=smoothstep(.0,.14,t)*(1.-smoothstep(.85,1.,t));
    float lockOn=pow(min(1.,abs(relative)),12.);
    float energy=(.038+.21*signal+.66*wave+focus*.66+.65*burst);
    float spark=pow(.5+.5*cos(TAU*(1.8*route*(back?-1.:1.)-flow)),12.);
    energy+=lockOn*(.42+.52*signal+.64*wave+(back?tide.y:tide.x)*.69+spark*(.89+kick));
    energy+=back?1.98*ebb(route):1.26*sweep(route,atan(hub.x,hub.y));
    bright=gate*energy*link*smoothstep(.0,.22,abs(relative))*(.23+.77*s.w);
    bright*=mix(.086,1.,smoothstep(.04,.102,distance(p.xy,hub*.555)));
    side=back?eye:1.-eye;
    size=.78+1.21*s.w+.17*lockOn;
    heat=.29+.48*s.z;
    if(s.w>.989){star=1.;size=8.+9.*s.z;bright*=1.32;}
  }else if(layer==5){
    float id=float(gl_VertexID%8);
    bool inside=gl_VertexID<8;
    vec2 ray=dir(PI*.5-id*TAU/8.);
    vec2 mark=ringPoint(ray,inside)*(inside?.733:.988);
    float signal=octave[int(id)];
    p=vec3(mark,inside?0.:-.057);
    size=35.+signal*34.+kick*25.+24.*lure(mark);
    bright=.64+.98*lure(mark)+signal*.83+burst*1.3+ebb(length(mark));
    if(inside){bright*=.1+.37*signal;size*=.54;}
    side=smoothstep(-.24,.24,polarity(mark));
    if(gl_VertexID>=16){
      side=float(gl_VertexID-16);
      float force;
      p=current(0.,0.,side,force);
      size=73.+48.*force+24.*tide.y;
      bright=2.67+1.4*force+.87*tide.y;
      heat=.32;
    }
    star=1.;
  }else{
    float id=mod(float(gl_VertexID),64.);
    float base=PI*.5-(id-3.5)*TAU/64.;
    vec2 ray=ringPoint(dir(base),false);
    float t=fract(s.x+flow*(.17+.39*s.w));
    float freq=levels[int(id)];
    float full=smoothstep(.83,1.,freq);
    float focus=selectId.y<0.?atSector(floor(id/8.)):atBand(id);
    float call=sweep(.94+t*.73,atan(ray.x,ray.y));
    float reach=.064+freq*.258+focus*.16+call*.26+full*.26;
    float a=base+.46*sq(t)*reach+(s.y-.5)*(.014+t*.052);
    p=vec3(ringPoint(dir(a),false)*(.809+.092*freq+t*reach),-.04+t*reach*(.39+s.z));
    heat=.23+.64*s.z;
    size=1.+1.25*s.z;
    side=smoothstep(-.2,.2,polarity(ray));
    bright=(1.-t)*smoothstep(.03,.42,t)*(.56*sq(freq)+call*.89+focus*.68+full*.87)*(.27+.92*sq(s.w));
    if(s.w>.995){star=1.;size=13.;bright*=1.8;}
    if(gl_VertexID<64){
      p=vec3(ray*.914,.02);
      star=1.;
      size=26.+full*16.;
      bright=full*(.94+kick*.83+heat*.38);
    }
  }
  float width=clamp(radius/365.,.36,2.24);
  float target=width*size;
  gl_PointSize=max(1.44,target);
  bright*=sq(min(1.,target/gl_PointSize))*(layer==5?1.:amount);
  power=tint(side,heat)*bright;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
