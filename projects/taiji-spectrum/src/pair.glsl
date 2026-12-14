uniform float side;
vec3 fish(float u,vec2 section){
  // 从鱼首的半球过渡到两条相切的圆弧。让鱼尾向远方游动时仍保留弧度。
  float a=(.75*u-.25)*TAU;
  vec2 center,across;
  float w,h;
  if(a<0.){
    center=vec2(.488*sin(a),.5);
    across=vec2(0.,1.);
    w=.483*cos(a);
    h=.294*cos(a);
  }else{
    float c=max(0.,cos(.5*a));
    center=vec2(.75*sin(a),.75*cos(a)-.25);
    across=vec2(sin(.5*a),c);
    w=.483*c;
    h=.294*c*c;
  }
  float tail=smoothstep(.285,1.,u);
  float k=kick+.67*burst+.34*tide.y;
  float wave=sin(17.*u-flow*2.12+side*.8);
  float amp=bands[int(clamp(u*31.,0.,31.))+int(side)*32];
  vec2 v=center+across*(w*section.x+tail*(.018+.034*mid+.032*k)*wave);
  vec2 offset=v-vec2(0.,.5);
  float twist=1.-smoothstep(.036,.503,length(offset));
  offset=rotate(-twist*(2.1+.26*sin(flow*1.27)+k*.69))*offset;
  v=offset+vec2(0.,.5);
  v+=tail*tail*.052*vec2(sin(9.*u-flow),cos(7.*u-flow));
  v.y+=.017*(tide.x-tide.y*.76)*smoothstep(.18,.55,abs(v.y-.5))*v.y;
  float z=h*section.y*(1.+.19*amp+.105*bass+.064*tide.y)+tail*.115*sin(10.*u-flow*1.76);
  return vec3(v,z);
}
vec3 place(vec3 p){
  p.xy=rotate(turn+side*PI)*p.xy;
  return p*core+vec3(0,0,.034);
}

