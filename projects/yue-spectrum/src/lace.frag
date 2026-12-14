uniform float scatter,partner,lane,tide;
uniform vec3 hue,trim;
in vec2 thread;
out vec4 rgba;
void main(){
  float s=thread.x,x=thread.y;
  float turn=s*15.-flow*1.55+lane;
  float pleat=.5+.5*cos(9.*x+1.6*turn+1.4*sin(turn));
  float fiber=.5+.5*cos(47.*x+4.*cos(turn+x));
  float line=hill(abs(x)-.92,.045)+.38*hill(abs(x)-.77,.03);
  float breath=pulse(s*1.31);
  float fan=(1.-smoothstep(.58,1.,s))*smoothstep(.0,.16,s);
  vec3 dye=mix(hue,trim,.14+.26*pleat);
  if(tide>.5&&partner<.5){
    if(lane==0.)dye=mix(vec3(.88,.038,.075),vec3(1.,.36,.12),pleat);
    if(lane==1.)dye=mix(vec3(.024,.68,.8),vec3(.078,.93,.63),pleat);
    if(lane>1.)dye=lane<3.?vec3(.98,.55,.108):vec3(.36,.21,.98);
  }
  vec3 c=dye*(.026+.139*pleat*pleat+.034*fiber);
  c+=mix(trim,moon,.32)*line*(.15+.46*pleat+.33*breath);
  float fade=visible*(1.-.42*partner)*(1.-scatter)*fan*(lane<2.?1.:.67);
  rgba=vec4(c*fade*(.84+.34*levels[int(s*63.)]+.35*breath),0.);
}
