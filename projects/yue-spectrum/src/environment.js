import * as T from 'three'
import {seeds,shader} from './light.js'
import fleck from './fleck.frag?raw'

const lights=`
in vec4 aSeed;
out vec3 power;
out float star;
void main(){
  vec4 r=aSeed;
  float t=fract(r.y+(time*.014+flow*.028)*(.13+r.z));
  float a=TAU*r.x+.154*time+1.28*t;
  float d=.64+3.92*r.w;
  float glint=pow(.5+.5*cos(r.z*411.+(1.1+4.1*r.w)*time),4.);
  vec3 p=vec3(cos(a)*d,t*3.11,sin(a)*d*.55-1.41);
  p.x+=.17*sin(flow*.67+t*5.+r.y*4.);
  p.y+=.087*sin(a*7.+flow);
  if(r.w<.44){
    p.y=.018+.052*sq(sin(r.z*45.+flow));
    p.z+=2.;
    p.x*=1.43;
  }
  vec4 pt=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*pt;
  star=step(.973,r.z);
  power=mix(gold,skyBlue,step(.71,r.y))*(.041+.58*glint)*(.43+.51*r.x+.41*air);
  power*=smoothstep(0.,.08,t)*(1.-smoothstep(.64,1.,t));
  gl_PointSize=clamp(radius*(.003+.008*r.z+.036*star)*4./max(1.,-pt.z),1.,28.);
  if(reflection>.5)gl_Position=vec4(2.,2.,2.,1.);
}`

export function environment(scene,U,lite){
  const dust=new T.Points(seeds(lite?1100:2340,941),shader(lights,fleck,U))
  dust.frustumCulled=false
  scene.add(dust)
}
