uniform sampler2D scene,light1,light2,light3,light4,sky,water;
uniform float ratio;
in vec2 uv;
out vec4 rgba;
void main(){
  vec2 v=uv-.5;
  float aspect=screen.x/screen.y;
  vec2 q=v*vec2(min(1.,aspect/ratio),min(1.,ratio/aspect))*(.98-.019*push)+shift;
  float wet=1.-smoothstep(-.193,-.16,q.y);
  float r=mist(vec2(v.x*23.+flow*.5,v.y*356.+flow*1.45));
  float ripple=r+mist(vec2(v.x*132.-flow*1.2,v.y*1044.+flow))*.46-.73;
  q.y+=wet*ripple*.007;
  vec3 base=texture(sky,clamp(q+.5,.001,.999)).rgb;
  float disc=1.-smoothstep(.236,.283,length((q-vec2(0,.214))*vec2(ratio,1.)));
  float edge=smoothstep(.27,.74,length(v));
  base=pow(base,vec3(1.058,1.096,1.078))*(.79+.069*energy-.26*disc)*(1.-.41*edge);
  base+=vec3(.031,.012,.063)*(.6+.48*disc);
  base*=.45+.55*smoothstep(.0,.219,uv.y);
  base*=1.-.53*hill(q.x,.173)*hill(q.y+.244,.17);
  base*=1.-.31*disc;
  vec4 veil=texture(scene,uv);
  vec3 halo=.144*texture(light1,uv).rgb+.162*texture(light2,uv).rgb
    +.251*texture(light3,uv).rgb+.56*texture(light4,uv).rgb;
  vec2 lakeUV=uv+vec2(ripple*.023/aspect,ripple*.043)*wet;
  vec3 glint=texture(water,clamp(lakeUV,.001,.999)).rgb;
  vec3 dance=veil.rgb+halo*(.91+.23*push)+glint*(.24+.61*r)*wet;
  vec3 c=1.-(1.-base*(1.-veil.a*.95))*exp(-max(vec3(0.),dance));
  c+=.049*smoothstep(vec3(1.),vec3(2.7),dance);
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  rgba=vec4(c,1.);
}
