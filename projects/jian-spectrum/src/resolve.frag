uniform sampler2D scene,light1,light2,light3,light4,sky;
uniform float ratio;
in vec2 uv;
out vec4 rgba;
void main(){
  vec2 v=uv-.5;
  float aspect=screen.x/screen.y;
  vec2 q=v*vec2(min(1.,.81+.19*aspect/ratio),min(1.,ratio/aspect))*(.988-.092*advance-.043*impact)+shift;
  if(ratio<1.)q.y-=.22*(1.-min(1.,ratio/aspect));
  float fade=1.-smoothstep(.2,.61,abs(q.x));
  q.y+=.008*fade*sin(.23*time+7.*q.x)*smoothstep(.08,.4,abs(q.y));
  vec3 base=texture(sky,clamp(q+.5,.001,.999)).rgb;
  base*=1.-.47*smoothstep(.33,.746,length(v));
  base*=.92+.17*charge+.38*light;
  base*=1.-.51*focus-.39*flight;
  base*=.56+.44*smoothstep(.0,.26,uv.y);
  vec4 form=texture(scene,uv);
  base*=1.-form.a;
  vec3 g=form.rgb;
  vec3 halo=.15*texture(light1,uv).rgb+.18*texture(light2,uv).rgb
    +.27*texture(light3,uv).rgb+.52*texture(light4,uv).rgb;
  g+=halo*(.85+.12*light);
  vec3 color=1.-(1.-base)*exp(-g);
  color+=.052*smoothstep(vec3(.96),vec3(2.6),g);
  color+=(hash(gl_FragCoord.xy)-.5)/255.;
  rgba=vec4(color,1.);
}
