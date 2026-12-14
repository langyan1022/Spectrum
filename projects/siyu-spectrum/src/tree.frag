in vec2 uv;
uniform sampler2D grove,groveTall;
out vec4 rgba;
void main(){
  float ar=viewport.x/viewport.y;
  vec2 xy=uv-.5;
  vec2 p=xy*vec2(ar,1.)/min(1.,ar/1.21);
  vec2 tex=xy*vec2(min(1.,.72+.28*ar/1.776),min(1.,1.776/ar))*.98+.5;
  vec2 tall=xy*vec2(min(1.,ar/.562),min(1.,.562/ar))*.97+.5;
  vec3 bg=ar<.94?texture(groveTall,tall+.009*sin(look.xy)).rgb:texture(grove,tex+.008*sin(look.xy)).rgb;
  vec3 color=bg*.54+vec3(.016,.067,.088)*bell((p.y+.285)*6.);
  vec2 m=p-vec2(.422,.264);
  float moon=1.-smoothstep(.037,.038,length(m));
  moon*=smoothstep(.039,.04,length(m-vec2(.009,.009)));
  color+=vec3(.59,.91,1.)*(moon*.84+.079*exp(-length(m)*19.));
  rgba=vec4(color,1.);
}
