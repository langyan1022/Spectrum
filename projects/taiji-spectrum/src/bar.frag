in vec2 uv;
flat in vec4 state;
flat in vec3 rim,ink;
out vec4 rgba;
void main(){
  // 在屏幕像素中计算边缘宽度，阴爻的两段分别封口。
  vec2 unit=max(sqrt(sq(dFdx(uv))+sq(dFdy(uv))),vec2(.0001));
  vec2 dist=(1.-abs(uv))/unit;
  if(state.x<.5)dist.x=min(dist.x,(abs(uv.x)-.199)/unit.x);
  float edge=min(dist.x,dist.y);
  float cover=smoothstep(-.62,.62,edge);
  float width=min(.39/unit.y,mix(.79,1.12,state.y)*clamp(radius/380.,.86,1.8));
  float outline=cover*(1.-smoothstep(width-.57,width+.57,edge));
  float fill=state.z;
  float dy=(fill*2.-1.-uv.y)/unit.y;
  float filled=cover*smoothstep(-.55,.55,dy)*smoothstep(0.,.08,fill);
  float front=exp(-sq((dy-.41)/.83))*cover*smoothstep(.0,.23,fill);
  float gloss=pow(.5+.5*sin(uv.x*3.+state.w+flow*1.4),5.);
  vec3 color=rim*outline*(1.+.54*gloss-.58*fill);
  color+=ink*filled*(.95+.26*gloss+.14*uv.y);
  color+=mix(ink,vec3(1.),.54)*front*.57;
  rgba=vec4(color,1.);
}
