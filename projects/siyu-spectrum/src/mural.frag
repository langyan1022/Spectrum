in vec2 uv;
out vec4 rgba;
uniform sampler2D mural,muralTall;
void main(){
  float ar=viewport.x/viewport.y;
  vec2 p=(uv-.5)*vec2(ar,1.)/min(1.,ar/1.35);
  vec2 tex=p/vec2(1.777,1.)+.5;
  float r=length(p-vec2(0.,.04));
  float a=atan(p.y-.04,p.x);
  vec3 wall=texture(mural,clamp(tex,.001,.999)).rgb;
  float frame=1.-smoothstep(.407,.503,max(abs(tex.x-.5),abs(tex.y-.5)));
  if(ar<.95){
    vec2 portrait=(uv-.5)*vec2(min(1.,.47+ar),min(1.,.562/ar))+.5;
    wall=texture(muralTall,portrait).rgb;
    frame=.8*smoothstep(0.,.18,uv.y)*(1.-.55*smoothstep(.81,1.,uv.y));
    r=length(p);
  }
  float reveal=.19+.04*mid+.32*surge+.045*kick;
  float beams=pow(.5+.5*cos(a*36.+pathTime*1.6),17.);
  float halo=.33*bell((r-.283)*155.)+.27*bell((r-.442)*367.);
  float rays=pow(.5+.5*cos(a*11.+time*1.73),2.)*surge;
  vec3 color=vec3(.004,.009,.028)+vec3(.028,.037,.14)*bell(r*3.2);
  color+=wall*frame*reveal*(.51+.49*smoothstep(.21,.4,r)+rays*.29);
  color+=ivory*(.36*halo+pow(wall.r,3.)*.34*frame*(.44+rays)+surge*beams*.058*bell((r-.33)*6.));
  color+=vec3(.67,.21,.07)*bell(r*4.5)*(.29+.19*mid+surge*.47);
  rgba=vec4(color,1.);
}
