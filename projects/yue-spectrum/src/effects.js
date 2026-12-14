import * as T from 'three'
import {shader} from './light.js'
import water from './water.frag?raw'

export const tide=0
export const palettes=[
  [[.054,.645,1.],[1.,.677,.253]],
  [[.995,.143,.313],[1.,.627,.353]],
  [[.019,.93,.576],[.588,.96,1.]]
]
const starlight=`
out vec3 power;
out float star;
void paint(float inside,float edge,float pleats,float skirt,float hot,float sparks,float r,float scale,float opacity){
  vec3 goldThread=mix(trim,moon,.19+.48*r);
  vec3 light=mix(hue,trim,.18*(1.-skirt));
  if(partner<.5){
    vec3 bodice=mix(vec3(1.,.211,.052),vec3(1.,.669,.196),r);
    vec3 hem=mix(vec3(.015,.221,1.),vec3(.014,.819,.824),r);
    light=mix(bodice,hem,skirt);
    light=mix(light,vec3(.972,.052,.116),embroidery.y*(1.-modern));
  }
  vec3 brocade=light*inside*pleats*(.242+.38*hot);
  vec3 outline=mix(light,goldThread,.14+.44*pow(r,3.))*edge*(1.61+.9*r);
  float thread=embroidery.x*(.35+.7*hot)+embroidery.z*.16;
  power=(brocade+outline+goldThread*inside*(sparks*1.14+thread))*opacity;
  star=smoothstep(.41,.76,sparks)*inside;
  gl_PointSize=clamp(scale*(.0042+.0038*r+.001*edge+.025*star),1.,53.);
}`
export function effects({u,add,points,portrait,poolVertex}){
  points(255000,portrait+starlight)
  add(new T.Mesh(new T.PlaneGeometry(3.34,3.34),shader(poolVertex,water,u)))
}
