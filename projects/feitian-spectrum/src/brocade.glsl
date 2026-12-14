uniform sampler2D trails;
uniform float scatter,dance;
vec3 hem(float s,float across,float lane){
  float pair=floor(lane*.5),side=mod(lane,2.)*2.-1.;
  float t=pathTime*.81+pair*1.57+side*.72;
  float l=(level(s*63.-2.)+level(s*63.+2.)+2.*level(s*63.))*.25;
  int row=side<0.?0:1;
  int i=min(94,int(s*95.));
  vec3 anchor=mix(texelFetch(trails,ivec2(i,row),0).xyz,
    texelFetch(trails,ivec2(i+1,row),0).xyz,s*95.-float(i));
  float turn=7.2*s-t;
  float amount=sin(PI*s);
  float bend=smoothstep(.01,.67,s);
  float sweep=1.-.19*surge;
  // 腕部沿原舞姿移动，越靠近绸尾，气流与惯性影响越明显。
  vec3 p=anchor*(1.-smoothstep(.0,.7,s));
  p.x+=side*sweep*(1.12*s+.14*amount+.11*bend*cos(turn)-.23*pow(s,6.));
  p.y+=(.18+.049*surge+.034*bass)*sin(turn)*smoothstep(0.,.34,s);
  p.y+=.039*sin(turn*1.7+.6)*s+.013*wave(s*1.2)*side;
  p.y+=pair*.114*bend-.135*s*s;
  p.z+=(.205*cos(turn+.5*side)-.12)*bend;
  float wavelet=sin(s*11.-2.*t+side);
  float width=(.003+.054*pow(max(.0,amount),.75))*(.89+.23*wavelet+.27*l+.26*surge);
  width*=(pair<.5?1.22:.48)*(dance<.5?.78:1.);
  float twist=turn*1.32+wavelet*.47+side+pair;
  vec3 axis=normalize(vec3(-side*cos(turn)*cos(twist),cos(twist),sin(twist)));
  float folds=sin(8.6*across+4.3*turn+3.*s)+.56*sin(13.*across-2.8*turn);
  p+=width*(axis*across+vec3(.072,-.063,.14)*folds);
  p.y+=width*.099*sin(15.*s-t*3.+across);
  return p;
}
