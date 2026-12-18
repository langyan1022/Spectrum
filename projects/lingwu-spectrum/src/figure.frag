in vec2 tex;
out vec4 outColor;
void main(){
  if(spread>.59)discard;
  vec2 p=world(tex),q=inFrame(p);
  if(any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1))))discard;
  vec2 f=sampleAt(q);
  if(f.x<.033)discard;
  vec2 stepUV=vec2(1.61)/dims;
  vec2 dx=sampleAt(q+vec2(stepUV.x,0))-sampleAt(q-vec2(stepUV.x,0));
  vec2 dy=sampleAt(q+vec2(0,stepUV.y))-sampleAt(q-vec2(0,stepUV.y));
  vec2 slope=sqrt(dx*dx+dy*dy);
  float hem=smoothstep(.075,.62,slope.x)*smoothstep(.025,.38,f.x);
  float fold=pow(sat(slope.y*2.25),1.68)*f.x;
  float energy=band(.03+.92*(1.-q.y));
  vec3 dye=hue(q,f.y);
  float scatter=texture(grain,gl_FragCoord.xy/256.).x;
  float brocade=pow(.5+.5*sin(q.y*27.+f.y*31.-phase*3.+q.x*18.),8.);
  float stitch=bell((f.x-.565)*7.);
  float detail=fabric(q);
  vec3 contour=mix(dye,pearl,.36)*((.32*stitch+.217*hem)*(.88+.12*detail)+.49*detail*fold);
  vec3 cloth=dye*f.x*(.014+(.07+.057*f.y)*f.y+detail*.036*brocade+.036*energy);
  float fray=smoothstep(.0,.012,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));
  float fade=1.,rim=0.;
  if(spread>0.){
    float wave=spread-.275*rippleFront(p)-.055*scatter;
    fade=1.-smoothstep(.032,.25,wave);
    rim=bell(18.*(wave-.121))*f.x*motion;
  }
  outColor=vec4(((contour*(.73+scatter*.48)+cloth)*(1.+.22*energy+.09*kick)
                +rim*mix(dye,pearl,.52)*(.09+.32*scatter))*fray*fade,1.);
}
