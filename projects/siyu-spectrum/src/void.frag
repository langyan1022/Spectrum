in vec2 uv;
out vec4 rgba;
uniform sampler2D geodesic,turbulence;
float grain(vec2 p){return texture(turbulence,p/512.).r;}
float radiusAt(float b,float angle){
  vec2 k=vec2(b/12.*2048.-.5,angle/TAU*(191./1.5));
  ivec2 i=clamp(ivec2(floor(k)),ivec2(0),ivec2(2046,190));
  vec2 f=fract(k);
  float a=mix(texelFetch(geodesic,i,0).r,texelFetch(geodesic,i+ivec2(1,0),0).r,f.x);
  float c=mix(texelFetch(geodesic,i+ivec2(0,1),0).r,texelFetch(geodesic,i+1,0).r,f.x);
  return 1./max(.0001,mix(a,c,f.y));
}
vec4 plane(float b,float theta,vec2 axis,float tilt,float order){
  float r=radiusAt(b,theta);
  if(r<2.02||r>16.)return vec4(0);
  // 每条光路与盘面有多个交点。后方的光会在临界圆周围形成倒像。
  vec3 P=vec3(axis*sin(theta),cos(theta));
  vec2 d=vec2(P.x,P.z*cos(tilt)-P.y*sin(tilt));
  float f=sat(log(r/2.1)/1.93);
  float freq=f*63.;
  float amp=mix(level(freq),level(freq+1.),fract(freq));
  float omega=pow(3./r,1.24);
  // 叠加两股角速度不同的流体，限制长时间播放造成的纹理拉伸。
  float phase=pathTime*.39+look.x;
  d=rot(phase+f*4.+omega*1.37*sin(.34*pathTime-3.*f))*d;
  float adv=pathTime*.252;
  float spiral=f*66.+adv+dot(d,vec2(1.6,2.));
  float eddy=grain(vec2(spiral,d.x*2.3+d.y*2.8+f*12.));
  float ridge=spiral+.85*eddy+.43*sin(f*18.+time*.36);
  float p=grain(vec2(ridge*3.37,d.y*5.+d.x*7.));
  float fleck=grain(vec2(ridge*7.8,d.y*11.-d.x*18.));
  vec2 flow=rot(1.72*phase+3.*f)*d;
  float torus=grain(vec2(f*27.-eddy*.56,flow.x*2.-flow.y*3.+adv*.34));
  float ring=sin(f*405.+3.78*eddy+adv*5.);
  float filaments=.088+pow(.29*eddy+.31*p+.16*fleck+.24*torus,3.)*3.9+.12*ring;
  float band=bell((fract(freq)-.48)*6.);
  float swirl=.36+1.51*pow(torus,1.7)+.37*eddy;
  float density=smoothstep(2.02,2.84,r)*(1.-smoothstep(6.5,15.8,r))*swirl;
  float doppler=clamp(1.-.58*P.x*sqrt(3./r),.36,1.74);
  float light=(.73+.43*amp+band*amp*1.32+.26*kick+.48*surge)*filaments;
  float heat=pow(3./r,1.62)*doppler;
  vec3 color=mix(vec3(1.1,.14,.027),vec3(1.3,.57,.167),sat(heat*.88));
  color=mix(color,vec3(1.24,1.08,.91),smoothstep(.57,1.61,heat+amp*.14));
  color=mix(color,vec3(.5,.72,1.35),.74*surge*smoothstep(.94,1.84,heat));
  float fwd=.55+.45*smoothstep(-.1,.5,P.z);
  float opacity=sat(density*(.56+.35*p)*(.99-.095*order));
  return vec4(color*light*density*heat*fwd*(2.18-.33*order),opacity);
}
vec3 jet(vec2 p){
  float y=abs(p.y),x=p.x*sign(p.y);
  float w=.04+.066*y+.09*surge;
  float t=pathTime*5.9-y*2.;
  float v=x/w;
  float strand=grain(vec2(v*8.+.62*sin(v*4.+t),t*1.15));
  float cone=bell(v*.64)*(.11+.9*strand*strand)+bell(v*2.)*.93;
  cone+=.18*bell(v*.2);
  return mix(vec3(.14,.31,.8),vec3(.45,.85,1.33),bell(v))*
    (surge+.14*pulse)*cone*smoothstep(.94,1.34,y)*(1.51+.5*kick+.59*air);
}
void main(){
  vec2 screen=(uv-.5)*viewport/viewport.y;
  float ar=viewport.x/viewport.y;
  float zoom=look.z*min(1.,ar/1.18);
  float scale=zoom*.188*(1.+.044*bass+.026*kick+.084*pulse-.145*surge);
  float roll=.195+.096*sin(time*.172)+.23*sin(look.x)+.176*surge;
  float tilt=clamp(.174+.058*sin(time*.28)+look.y*.91+.078*surge,-1.21,1.32);
  vec2 p=rot(-roll)*screen/scale;
  float b=max(.001,length(p));
  vec2 D=p/b;
  if(tilt<0.){D.y=-D.y;tilt=-tilt;}
  float theta=atan(max(.0007,sin(tilt)),-cos(tilt)*D.y);
  vec3 color=vec3(0);
  float rim=abs(b-1.);
  if(b>1.){
    float a=(.68+.072*bass)/max(.21,b-.71)+.119*log(1.+1./max(.0008,rim));
    vec2 sky=screen*(1.-a/b)+vec2(look.x*.106,.068*look.y)+vec2(.003,.001)*time;
    color=heavens(sky);
    color+=vec3(.165,.085,.072)*exp(-rim*2.76)*(.63+kick*.48);
    float streak=grain(vec2(atan(D.y,D.x)*287.,b*.69-pathTime*4.));
    color+=surge*vec3(.41,.60,1.21)*pow(streak,13.)*.86;
    color+=jet(p);
  }
  if(b<9.){
    if(b>1.&&b<1.33)color+=plane(b,theta+TAU,D,tilt,2.).rgb*.75;
    if(b>1.&&b<2.55)color+=plane(b,theta+PI,D,tilt,1.).rgb*.93;
    vec4 front=plane(b,theta,D,tilt,0.);
    color=color*(1.-front.a)+front.rgb;
  }
  float halo=bell(rim*213.)*2.3+exp(-rim*84.)*.64+exp(-rim*13.)*.107;
  color+=mix(vec3(1.,.52,.28),vec3(.78,.68,.63),surge)*halo*(1.04-.44*D.x+.31*kick);
  float flare=bell(p.y*9.)+.61*bell(p.y*28.);
  color+=vec3(.66,.21,.06)*flare*smoothstep(.8,1.4,b)*exp(-b*.33);
  rgba=vec4(color,1.);
}
