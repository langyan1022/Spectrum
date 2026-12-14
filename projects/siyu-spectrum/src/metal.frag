in vec3 point,uvw;
out vec4 rgba;
uniform sampler2D glyph;
uniform float kind;
float rule(float d){return 1.-smoothstep(.011,.013+fwidth(d),abs(d));}
void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float t=uvw.x,r=uvw.y,a=t*TAU;
  float l=level(floor(t*64.));
  float spot=pow(abs(dot(n,normalize(vec3(-.5,1.,.29)))),11.);
  float diffuse=.5+.5*sin(a*3.+pathTime*.6+kind*4.);
  float hot=pow(diffuse,6.);
  float reflect=abs(n.y*.57+n.x*.81-n.z*.19);
  vec3 bronze=mix(vec3(.047,.017,.008),vec3(.82,.37,.098),sat(.32*reflect+.23*spot+.26*hot+.104*l));
  vec3 color=bronze+ivory*(spot*.79+.23*hot);
  float edge=rule(abs(r)-.81)+rule(abs(r)-.963);
  float groove=1.-smoothstep(.68,.76,abs(r));
  float freq=fract(t*64.);
  float major=1.-smoothstep(.024,.034+fwidth(t)*49.,abs(freq-.5));
  float minor=1.-smoothstep(.02,.04+fwidth(t)*168.,abs(fract(t*320.)-.5));
  float filled=1.-smoothstep(l,l+.083,(r+1.)*.5);
  float flicker=pow(.5+.5*cos(a*5.-pathTime*2.7),19.);
  if(kind<.5){
    vec2 textUV=vec2(fract(.25-t),.5+.622*r);
    float letter=texture(glyph,textUV).r*groove;
    float cell=floor(fract(.25-t)*28.);
    float shine=level(cell*2.26);
    float sector=bell((fract((t-.25)*28.)-.5)*18.)*step(.64,abs(r));
    color*=1.-.83*groove;
    color+=(ivory*(.72+.37*hot)+ice*(shine*1.23+.42*surge))*letter;
    color+=amber*sector;
    color+=major*ivory*.47*(1.-groove);
  }else{
    color*=.85-.58*groove;
    float tick=major+minor*(.51+.47*filled);
    vec3 tint=mod(kind,2.)<1.?ice:ivory;
    color+=tint*(.09+.85*filled+.48*surge)*tick;
    color+=tint*groove*(.082+.24*filled+.31*flicker);
    color+=ivory*rule(r)*(.46+.54*hot);
  }
  color+=mix(amber,ivory,diffuse)*edge*(.48+.32*reflect+.23*l+.71*surge);
  color+=ivory*vec3(.53,.68,.82)*flicker*(.41+.34*kick);
  rgba=vec4(color,1.);
}
