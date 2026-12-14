uniform sampler2D scene,light1,light2,light3,light4,sky,water,volume;
uniform float ratio;
uniform vec3 touch;
in vec2 uv;
out vec4 rgba;
void main(){
  vec2 v=uv-.5;
  float aspect=screen.x/screen.y;
  vec2 q=v*vec2(min(1.,aspect/ratio),min(1.,ratio/aspect))*(.986-.009*push)+shift;
  float wet=1.-smoothstep(-.151,-.124,q.y);
  float r=mist(vec2(v.x*20.+flow*.59,v.y*443.+time*1.98));
  float ripple=r+mist(vec2(v.x*122.-time*1.63,v.y*1018.+flow))*.58-.79;
  vec2 offset=vec2(.008/aspect,.036)*ripple;
  vec2 delta=(uv-touch.xy)*vec2(aspect,1.5);
  float front=length(delta)-touch.z*.472;
  float response=sin(front*118.)*hill(front,.084)*exp(-touch.z*2.55);
  offset+=.032*response*delta/max(length(delta),.01);
  q+=.172*wet*offset;
  float cascade=hill(q.x+.367,.017)*smoothstep(-.131,.103,q.y);
  float wisp=mist(q*vec2(211.,33.)+vec2(.61*time,6.*time));
  q.y+=cascade*(wisp-.5)*.006;
  vec4 veil=texture(scene,uv);
  vec2 pixel=1./screen;
  if(veil.a>.01){
    vec2 g=vec2(texture(volume,uv+vec2(pixel.x,0.)).r-texture(volume,uv-vec2(pixel.x,0.)).r,
      texture(volume,uv+vec2(0.,pixel.y)).r-texture(volume,uv-vec2(0.,pixel.y)).r);
    q+=.033*g/(.24+length(g));
  }
  vec3 base=texture(sky,clamp(q+.5,.001,.999)).rgb;
  float edge=smoothstep(.22,.731,length(v));
  base=pow(base,vec3(1.023,1.12,1.081))*(.82+.046*energy-.24*edge);
  base*=.68+.32*smoothstep(.0,.22,uv.y);
  base*=1.-.38*hill(q.x,.252)*hill(q.y,.39);
  base+=vec3(.034,.052,.079)*(cascade*wisp+.31*smoothstep(.1,.6,q.y));
  vec3 halo=.072*texture(light1,uv).rgb+.103*texture(light2,uv).rgb
    +.18*texture(light3,uv).rgb+.348*texture(light4,uv).rgb;
  vec3 glow=texture(water,clamp(uv+offset*wet,.001,.999)).rgb;
  vec3 dance=veil.rgb+halo*(.89+.26*push)+glow*(.31+.84*r)*wet;
  dance+=vec3(.086,.42,.512)*max(0.,response)*wet;
  vec3 c=1.-(1.-base*(1.-veil.a*.78))*exp(-max(vec3(0.),dance));
  c+=.039*smoothstep(vec3(1.),vec3(2.3),dance);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  rgba=vec4(c,1.);
}
