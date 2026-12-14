import * as T from 'three'
import {seeds,shader} from './light.js'
import fleck from './fleck.frag?raw'

const mist=`
in vec4 aSeed;
out vec3 power;
out float star;
void main(){
  vec4 r=aSeed;
  float t=fract(r.z+(time*.024+flow*.013)*(.23+r.y));
  float a=r.y*TAU+.26*t;
  float d=.78+3.74*r.x;
  float blink=pow(.5+.5*cos(time*(1.45+3.*r.w)+r.z*86.),5.);
  vec3 p=vec3(d*cos(a),2.8*t,sin(a)*2.-1.);
  if(r.w<.64){p.y=.016+.015*sin(4.*a+flow);p.z+=1.2;}
  else p.x+=.23*sin(a*3.+flow*.47+4.*t);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  star=step(.974,r.w);
  power=mix(gold,skyBlue,step(.237,r.y))*(.032+.76*blink)*(.47+.24*air);
  power*=smoothstep(.01,.18,t)*(1.-smoothstep(.67,1.,t));
  gl_PointSize=clamp(radius*(.003+.006*blink+.04*star)*4./max(1.,-eye.z),1.,28.);
  if(reflection>.5)gl_Position=vec4(2.,2.,2.,1.);
}`
export function environment(scene,U,lite){
  const motes=new T.Points(seeds(lite?1620:2960,8703),shader(mist,fleck,U))
  motes.frustumCulled=false
  scene.add(motes)
}
