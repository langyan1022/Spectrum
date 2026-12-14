vec3 ribbon(float t,float index,float c){
  float r=.98+.125*index+.183*sin(3.*TAU*t+time*.47+index*.7);
  float angle=t*TAU+index*1.2+.34*pathTime;
  float phase=angle*2.+index*2.1+.5*pathTime;
  float twist=angle*4.+index*3.7+pathTime;
  float breadth=.035+.037*(.5+.5*sin(3.*angle-index));
  float width=c*breadth*(1.+.38*air+.79*surge);
  float y=.24*sin(phase)+.19*cos(angle+.28*index)-.09+width*cos(twist);
  y+=.27*surge*sin(phase+1.1)+.043*mid;
  r+=width*sin(twist)+.153*surge;
  return vec3(r*cos(angle),y,r*sin(angle));
}
