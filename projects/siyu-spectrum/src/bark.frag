in vec3 N,local;
in vec4 a;
uniform vec3 sun;
uniform float radiance;
out vec4 rgba;
void main(){
  vec3 n=normalize(N);
  float ripples=noise(vec2(dot(local.xz,vec2(98.,59.))+local.y*18.+a.w*1.9,local.y*21.));
  float vein=bell((ripples-.49)*17.);
  float rim=pow(1.-abs(n.z),2.);
  float light=.24+.76*sat(dot(n,normalize(vec3(-.62,.67,.32))));
  float lvl=level(a.y);
  float sap=wave(.57*a.x)+bell(14.*(a.x-.97*age))+.28*surge;
  float filament=pow(.5+.5*sin(37.*a.x-6.*pathTime+a.w+4.*ripples),5.);
  vec3 tint=mix(vec3(.061,.58,.57),vec3(1.,.49,.112),smoothstep(.18,.51,a.x));
  float w=.067+.26*light*light+.42*rim+.17*filament+.37*vein+sap*(.13+.52*vein)+lvl*.16;
  float root=1.-smoothstep(.14,.39,a.x);
  vec3 sapLight=vec3(.096,.95,1.04)*root*(.29+.52*filament+.31*lvl+.48*sap);
  float reflected=bell(length(local-sun)*2.81)*radiance*(.16+.58*rim+.21*vein);
  rgba=vec4(w*tint+vec3(.046,.018,.02)+ivory*(rim*.21+.071*lvl)+sapLight+amber*reflected,1.);
}
