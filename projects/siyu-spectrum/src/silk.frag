in vec3 coord;
out vec4 rgba;
void main(){
  float c=abs(coord.y);
  float t=coord.x;
  float f=.48+.52*power2(sin(12.*PI*t+coord.z+pathTime));
  vec3 hue=mod(round(coord.z),3.)<1.?jade:vec3(1.,.17,.046);
  float trim=bell((c-.89)*18.)+.27*bell((c-.62)*48.);
  vec3 col=mix(hue,amber,.16)*(.057+.15*c+.12*f);
  col+=trim*ivory*.76;
  col+=amber*.24*pow(.5+.5*cos(63.*coord.y+sin(t*TAU*7.-time)*.82),4.);
  rgba=vec4(col*f*(.58+.29*level(t*63.)-.06*surge),1.);
}
