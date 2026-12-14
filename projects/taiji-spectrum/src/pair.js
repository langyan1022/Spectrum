import * as T from 'three'
import {shader,seeds} from './light.js'
import curve from './pair.glsl?raw'
import mantle from './mantle.frag?raw'
import motes from './motes.vert?raw'
import fleck from './fleck.frag?raw'
import sun from './sun.frag?raw'

export function pair(root,uniforms,lite){
  const system=new T.Group()
  root.add(system)
  const shell=new T.PlaneGeometry(1,1,190,92)
  const corePlane=new T.PlaneGeometry(1,1)
  const dust=seeds(lite?30000:61000)
  const fibers=seeds(lite?20000:42000,701)
  const fringe=seeds(lite?9000:18000,177)
  for(let side=0;side<2;side++){
    const U={...uniforms,side:{value:side},amount:{value:lite?2:1}}
    system.add(new T.Mesh(shell,shader(curve+`
      in vec2 uv;
      out vec3 local,eyeSpace;
      out vec2 path;
      void main(){
        local=fish(uv.x,dir(uv.y*TAU));
        path=uv;
        vec4 world=modelViewMatrix*vec4(place(local),1.);
        eyeSpace=world.xyz;
        gl_Position=projectionMatrix*world;
      }`,mantle,U)))
    for(const [i,geom] of [dust,fibers,fringe].entries()){
      const p=new T.Points(geom,shader(curve+motes,fleck,{...U,layer:{value:i}}))
      p.frustumCulled=false
      system.add(p)
    }
    const eye=new T.Mesh(corePlane,shader(curve+`
      in vec3 position;
      out vec2 q;
      void main(){
        q=position.xy*2.;
        vec3 p=eyePosition(side);
        vec4 world=modelViewMatrix*vec4(p,1.);
        world.xy+=q*.318*core;
        gl_Position=projectionMatrix*world;
      }`,sun,U))
    system.add(eye)
  }
  return system
}
