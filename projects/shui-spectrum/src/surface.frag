uniform sampler2D volume,sky;
uniform float ratio;
in vec2 uv;
out vec4 rgba;
float height(vec2 p){
  vec3 m=texture(volume,p).rgb;
  return sqrt(m.x+.013)*.72+.36*m.b/(.6+m.r);
}
vec2 slope(vec2 d){
  return vec2(height(uv+vec2(d.x,0.))-height(uv-vec2(d.x,0.)),
    height(uv+vec2(0.,d.y))-height(uv-vec2(0.,d.y)));
}
void main(){
  vec3 fog=texture(volume,uv).rgb;
  float h=fog.r;
  if(h<.004){rgba=vec4(0.);return;}
  float amount=1.-exp(-h*2.8);
  float ink=fog.b/h;
  vec3 tint=spring(fog.g/h);
  vec2 d=1./screen;
  vec2 g=slope(1.24*d)*2.84+slope(3.24*d)*1.18;
  vec3 normal=normalize(vec3(-g,1.));
  vec3 ray=reflect(vec3(0.,0.,-1.),normal);
  float edge=1.-normal.z;
  float fres=pow(edge,2.);
  float foam=smoothstep(.18,.75,h);
  float sunspot=pow(max(0.,dot(ray,normalize(vec3(-.59,.77,.52)))),34.);
  float soft=pow(max(0.,dot(ray,normalize(vec3(.29,.78,-.22)))),5.);
  float key=hill(ray.y-.52+.24*ray.x,.097)*(.19+.81*sat(.8-ray.x));
  float glint=hill(ray.y+.43-.38*ray.x,.061)*(.14+.75*sat(.5+ray.x));
  float lace=hill(h-.203,.099)*sat(length(g)*1.24);
  float refractLine=hill(ray.x+ray.y*.47-.18,.081)*smoothstep(.07,.6,edge);
  vec3 surroundings=texture(sky,clamp(.5+ray.xy*vec2(.46,.442),.001,.999)).rgb;
  vec3 c=tint*(.063+.145*foam+.351*edge+.276*soft+.148*ink);
  c+=mix(tint,vec3(.771,1.,1.),.52)*(.45*fres+.51*lace+.34*refractLine+.176*soft);
  c+=surroundings*(.081+.47*edge);
  c+=vec3(.62,.96,1.)*(key*1.23+glint*.947)+vec3(.98,1.,.975)*sunspot*3.35;
  float rims=.71+.29*ink;
  c*=amount*rims*(1.14+.075*energy+.087*accent);
  rgba=vec4(c,amount*.56);
}
