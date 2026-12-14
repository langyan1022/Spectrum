in vec3 coord,point;
in vec4 light;
out vec4 rgba;
float line(float q,float w){return 1.-smoothstep(w,w+max(.001,fwidth(q)),abs(q));}
void main(){
  float x=abs(coord.x),y=coord.y,k=round(coord.z);
  float amp=light.x;
  vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
  float rim=power2(1.-abs(dot(normal,normalize(point))));
  float face=abs(dot(normal,normalize(vec3(.31,.74,.56))));
  float shine=pow(face,21.)+.65*pow(abs(dot(normal,normalize(vec3(-.52,.74,.39)))),31.);
  float fill=.23+.18*light.z+.53*amp+.29*surge+.067*light.y;
  float front=1.-smoothstep(fill-.079,fill+.084,y);
  float pigment=noise(vec2(x,y)*vec2(23.,54.));
  vec3 blue=mix(vec3(.008,.084,.148),vec3(.03,.65,.62),sat(.11+.53*y+.31*x+.159*light.z));
  vec3 red=mix(vec3(.22,.004,.042),vec3(.87,.091,.048),sat(.09+.57*y+.31*x+.11*light.z));
  vec3 tint=mix(blue,red,step(.5,mod(k,2.)));
  tint=mix(tint,vec3(.98,.41,.113),.25*step(2.8,k));
  float border=line(x-.966,.018)+line(x-.831,.003)*.77+line(x,.013)*.87;
  float branch=y-.216*pow(x,1.47);
  float veins=sin(branch*39.+x*2.4);
  float vine=line(veins,.039)*(.29+.71*x)*(1.-smoothstep(.76,.84,x));
  float dotting=bell((x-.89)*56.)*pow(max(0.,cos(138.*y)),4.);
  float almond=line(length(vec2(x*.94,(y-.682)*2.33))-.34,.008);
  float flame=line(x-.505*sin(y*3.88),.008)*smoothstep(.19,.46,y);
  float detail=border+dotting*.97+vine*.28+almond*.55+flame*.58;
  vec3 col=tint*(.27+.72*front+.21*amp)*(.35+.23*pigment+.46*face+.26*rim);
  vec3 gild=mix(amber,ivory,.36+.52*shine);
  col+=gild*(detail*(.63+.39*front+.26*light.y+.083*surge)+.092*rim+.26*shine);
  col+=bell((y-fill)*20.)*gild*(amp+.05)*.89+ivory*smoothstep(.91,1.,y)*(.45+.61*light.y);
  rgba=vec4(col,1.);
}
