import {tide} from './expedition/jupiter.js'
import {station} from './expedition/navigator.js'
import {lunar} from './expedition/luna.js'
import {relay} from './expedition/relay.js'
import {memory} from './expedition/memory.js'
import {elevator} from './expedition/elevator.js'
import {frost} from './expedition/frost.js'
import {voyage} from './expedition/odyssey.js'
import {cameraRig,universe,ease,windowed,gauss} from './expedition/space.js'
import {ignition} from './expedition/power.js'
import {fighter,dawn} from './expedition/fighter.js'

const builders={j20c:fighter,engines:ignition,jupiter:tide,navigator:station,luna:lunar,relay,memory,elevator,frost,odyssey:voyage}

export function buildWorld(ctx){
  const id=document.documentElement.dataset.mode
  universe(ctx,id==='j20c'?dawn:null)
  const shot=cameraRig(ctx),{u}=ctx
  const run=builders[id](ctx)
  const cue=2.58
  return {
    cue,timeline:id==='odyssey'||id==='elevator',cycles:id==='odyssey'||id==='elevator',
    restore:run.restore&&((a)=>run.restore(a,cue)),
    warmup:['odyssey','jupiter','engines','elevator'].includes(id),
    get sections(){return run.sections},
    get chapter(){return run.chapter},
    get actionName(){return run.actionName},
    frame(s,a,dt){
      const t=s.age-cue
      const focus=u.rise.value=windowed(-cue,-.13,.04,.85,t)
      const power=u.burst.value=windowed(-.06,.49,1.19,4.68,t)
      u.hit.value=gauss(t-.055,.176)
      const portrait=u.portrait.value=ease(1.43,.55,s.aspect)
      u.travel.value+=s.dt*(.52+.56*s.charge+.33*s.kick+.72*power)
      u.jetSpeed.value+=s.dt*(.48+.76*s.bass+.32*s.kick+1.11*power)
      const camera=run({s,a,dt,t,focus,power,portrait})
      shot(s,dt,camera)
    }
  }
}
