in vec3 p,eye;
flat in float kind;
uniform sampler2D script,chop;
out vec4 rgba;
void main(){
  vec3 axis=cross(dFdx(eye),dFdy(eye));
  vec3 n=axis/max(length(axis),1.e-12);
  vec3 r=reflect(normalize(eye),n);
  float x=abs(p.x);
  float y=p.y;
  float fire=pulse(.11+(.42-y)*.19);
  float ray=hill(y-(1.-2.*fract(flow*.23)),.118)+advance*hill(y+.96*fract(age*2.29),.086);
  float reflection=dot(r,normalize(vec3(.54,.48,1.)));
  float sheen=.26+.51*abs(r.x)+.47*hill(r.y-.07,.27)+1.6*hill(reflection-.79,.095);
  float glint=.5+.5*sin(11.*r.x+5.*r.y+4.*y+time*.63);
  float scratch=mist(p.xy*vec2(350.,60.));
  vec3 metal=mix(vec3(.53,.199,.033),vec3(1.,.697,.249),glint);
  float trim=hill(fract((p.y-.79*x*x)*47.)-.5,.097);
  vec3 color=metal*sheen*(.64+.15*trim)+moon*.67*pow(glint,12.);
  if(kind<.5){
    float stream=mist(vec2(x*218.,y*8.+flow*.95));
    color=mix(jade,skyBlue,.31+.28*r.x)*(.17+sheen*.29+.23*glint+.55*ray+.48*stream);
    color+=gold*(.097+.18*glint+.24*fire);
    float grain=mist(vec2(x*789.,y*15.-flow*2.));
    float wave=mist(p.xy*vec2(185.,34.)+vec2(grain,-flow*3.));
    color*=mix(1.,.31+.48*grain+.42*wave+.34*pow(wave,6.),advance);
    color+=moon*advance*pow(grain,6.)*(.68+ray);
  }else if(kind>1.5&&kind<2.5){
    color=vec3(.007,.017,.037)+jade*(.025+.032*glint+.026*r.x)*sheen;
    if(y<.38){
      float nearInk=advance*advance;
      vec2 uv=vec2(p.x/(.056-.015*nearInk)+.5,(y+.192+.518*nearInk)/(.384+.432*nearInk));
      uv.y=mix(uv.y,log2(1.+clamp(uv.y,0.,1.)*1.54)/1.345,nearInk);
      float ink=texture(script,clamp(uv,.001,.999)).a;
      color+=gold*ink*(1.75+air+ray+fire*.72);
      float line=hill(x,.0017)*(1.-smoothstep(-.38,-.265,y));
      float k=abs(fract((y+.03)*11.)-.5);
      float brocade=hill(k+x*17.-.48,.042)*smoothstep(.182,.218,abs(y));
      color+=jade*(brocade*.51+line)*(1.16+ray+air)*(1.-.951*nearInk);
      float stamp=y+.231+.54*nearInk;
      float border=max(x,abs(stamp)*(.97-.68*nearInk));
      float seal=hill(border-.009,.00059);
      float mark=texture(chop,clamp(vec2(p.x/.016,stamp*(.97-.68*nearInk)/.016)+.5,.001,.999)).a;
      color+=vec3(1.,.149,.012)*(.66*seal+.48*(1.-smoothstep(.007,.009,border)));
      color+=gold*(1.38*mark+.54*seal);
      color+=gold*hill(x-.023,.0011)*(.38+air);
      float edge=smoothstep(-.94,-.747,y);
      float pattern=cos(105.*y+cos(315.*x))+cos(237.*x+2.*sin(y*83.));
      color+=nearInk*jade*edge*(.071+.46*hill(pattern-.33,.16)*smoothstep(.013,.021,x)+scratch*.081);
      color+=nearInk*skyBlue*hill(x-.017*edge,.00048)*(.42+.55*ray+fire);
    }
  }else if(kind>2.5&&kind<3.5){
    color=mix(vec3(.006,.16,.213),skyBlue,glint)*(.53+sheen*.6+fire+ray);
  }else if(kind>3.5&&kind<4.5){
    color=mix(sun,moon,.55)*(.63+sheen*.29+.41*fire+ray);
  }else if(kind>4.5&&kind<5.5){
    float patina=mist(p.xy*75.)+mist(p.xy*192.)*.4;
    color=mix(vec3(.003,.029,.035),vec3(.026,.257,.194),patina*.53+.19*r.x);
    color*=.53+sheen*.47+.3*ray;
    color+=gold*pow(glint,14.)*.057;
  }else if(kind>5.5){
    color=vec3(.426,.036,.014)*(.61+sheen*.35+.25*glint);
  }
  if(kind>.5&&kind<1.5){
    float vein=mist(p.xz*vec2(231.,52.)+vec2(9.*y,0.));
    color*=mix(1.,.39+vein*.64+.41*hill(abs(p.z)-.024,.0019),advance);
    float emboss=abs(fract(28.*x+.5)-.5)+abs(p.z)*12.;
    float relief=hill(emboss-.32,.032)+hill(emboss-.21,.024);
    float panel=advance*(1.-smoothstep(.024,.032,abs(p.z)))*smoothstep(.12,.17,x);
    color=mix(color,mix(vec3(.006,.087,.079),gold,relief*.91+.084*vein),panel);
  }
  color+=moon*hill(y+.96,.009)*(.56+3.2*advance);
  color*=.87+.17*scratch+.13*mid+.27*light;
  rgba=vec4(color,1.);
}
