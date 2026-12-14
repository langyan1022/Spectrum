import * as T from 'three'
import {shader} from './light.js'
import {beads} from './beads.js'
import pool from './pool.frag?raw'
import density from './density.frag?raw'

export const tide=1
export const palettes=[
  [[.019,.735,1.],[.71,.974,1.]],
  [[.441,.25,1.],[.897,.71,1.]],
  [[.032,.93,.511],[.55,.99,1.]]
]
const liquid=`
out float mass;
out float detail;
void paint(float inside,float edge,float pleats,float skirt,float hot,float sparks,float r,float scale,float opacity){
  detail=.23+.29*hot+.47*edge;
  mass=(inside*(.051+.058*hot)*pleats+.125*edge)*opacity;
  gl_PointSize=clamp(scale*(.011+.009*r+.003*skirt),1.,28.);
}`
const glitter=`
out vec3 power;
out float star;
void paint(float inside,float edge,float pleats,float skirt,float hot,float sparks,float r,float scale,float opacity){
  vec3 c=mix(hue,trim,r*.65);
  if(partner<.5)c=mix(c,mix(vec3(.03,.24,1.),vec3(.01,1.,.63),r),skirt*.89);
  vec3 silk=mix(vec3(1.,.12,.053),gold,r);
  float shine=.37*embroidery.x+.19*embroidery.z+.56*embroidery.y*edge;
  star=inside*smoothstep(.53,.83,sparks);
  power=(c*(edge*(1.41+.6*r)+inside*(.096+.26*hot)*pleats)+
    mix(trim,gold,.42)*sparks*inside*1.54+silk*shine*(1.-modern)*inside)*opacity;
  gl_PointSize=clamp(scale*(.0036+.0046*r+.027*star),1.,53.);
}`
export function effects({u,add,points,portrait,poolVertex,index}){
  points(147000,portrait+liquid,density,1)
  points(119000,portrait+glitter)
  const footprints=Array.from({length:3},()=>new T.Vector2())
  u.footprints={value:footprints}
  add(new T.Mesh(new T.PlaneGeometry(4.24,4.24),shader(poolVertex,pool,u)))
  const spray=beads(add,u,index)
  return (s,pose,fresh)=>{
    if(fresh)for(const p of footprints)p.set(pose.contact.x,pose.contact.z)
    if(s.meter.beat){
      footprints[2].copy(footprints[1])
      footprints[1].copy(footprints[0])
      footprints[0].set(pose.contact.x,pose.contact.z)
    }
    spray(s,pose,fresh)
  }
}
