uniform sampler2D scene,light1,light2,light3,light4,sky;
uniform float ratio;
uniform vec2 shift;
in vec2 uv;
out vec4 rgba;
void main(){
  vec2 view=uv-.5;
  vec2 xy=view*screen/radius;
  float dist=length(xy);
  float aspect=screen.x/screen.y;
  // 保留山峰两端的轮廓，竖屏让天空向上延伸。
  vec2 uvSky=view*vec2(min(1.,.53+.47*aspect/ratio),min(1.,ratio/aspect));
  uvSky*=.982;
  uvSky+=shift;
  float zoomY=clamp(1.45/aspect,1.,2.65);
  uvSky.y=(uvSky.y+.408)*zoomY-.408;
  if(uvSky.y>.19){
    uvSky.y=.19+.31*(1.-exp(-max(0.,uvSky.y-.19)/.31));
  }
  vec3 base=texture(sky,clamp(uvSky+.5,.001,.999)).rgb;
  base*=mix(.42,1.,smoothstep(.57,1.29,dist));
  base*=1.-.44*smoothstep(.37,.75,length(view));
  base*=smoothstep(-.34,.05,uv.y);
  base*=1.-.5*smoothstep(.84,1.01,uv.y);
  vec3 g=texture(scene,uv).rgb;
  vec3 light=.15*texture(light1,uv).rgb+.19*texture(light2,uv).rgb
            +.28*texture(light3,uv).rgb+.42*texture(light4,uv).rgb;
  g+=light;
  vec3 color=1.-(1.-base)*exp(-g);
  color+=.052*smoothstep(vec3(.92),vec3(2.6),g);
  color+=(noise21(gl_FragCoord.xy)-.5)/255.;
  rgba=vec4(color,1.);
}
