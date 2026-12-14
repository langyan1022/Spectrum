in vec3 local;
flat in vec4 key;
flat in float strength;
out vec4 rgba;
void main(){
  float x=abs(local.x),y=local.y;
  float full=key.x,cold=key.y,pass=key.w;
  vec3 glow=mix(sun,jade,cold);
  vec3 pale=mix(moon,skyBlue,cold);
  float width=max(fwidth(x),.00065);
  vec3 result;
  if(y>.2299&&x<.037){
    float k=(y-.23)/.77;
    float w=.033-.009*k-.024*clamp((k-.782)/.218,0.,1.);
    float edge=1.-smoothstep(.0005,.002+width,w-x);
    float inside=smoothstep(.0,.075,full)*(1.-smoothstep(full-.021,full+.021,k));
    float frontier=hill(k-full,.019)*smoothstep(0.,.12,full);
    float line=1.-smoothstep(.0003,width*.82+.001,x);
    float glint=hill(k-fract(flow*.64+.14*key.y),.09);
    float crest=pow(.5+.5*sin(k*105.-x*233.),5.)*(1.-smoothstep(.006,.016,x));
    result=mix(glow,pale,.38)*edge*(.67+.55*k+.44*glint);
    result+=glow*(.055+line*(.17+.19*air)+inside*(.57+.38*edge+.46*line));
    result+=pale*(.72*frontier+.21*line*inside+crest*(.25*inside+.41*air));
    result+=pale*(.53+.97*full)*smoothstep(.92,1.,k);
  }else{
    float band=pow(.5+.5*cos(y*226.-x*155.),6.);
    float gem=hill(y-.205,.018)*hill(x,.018);
    float curl=hill(length(vec2(x-.049,y-.208))-.012,.0035);
    vec3 trim=mix(gold,skyBlue,.46*cold);
    result=trim*((y>.175?.29:.14)+.37*band+.41*step(y,.044)+.14*full);
    result+=jade*.39*hill(y-.021,.02)+sun*.43*hill(y-.158,.006);
    result+=pale*(gem*1.54+.44*curl+.28*smoothstep(.065,.08,x));
  }
  rgba=vec4(result*(.91+.37*key.z+.34*light+.12*pass)*strength,1.);
}
