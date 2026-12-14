import * as T from 'three'
import {surface,points,backdrop,stardust} from './engine.js'
import {sampler} from './motion.js'
import {shawls} from './shawls.js'
import {afterglow} from './afterglow.js'
import {adornments,petals} from './adornments.js'
import {passage} from './passage.js'
import current from './current.glsl?raw'
import spirit from './spirit.vert?raw'
import embroidery from './embroidery.frag?raw'
import aureole from './aureole.frag?raw'
import heaven from './heaven.frag?raw'

function performer(parent,shared,clips,partner){
  const group=new T.Group()
  parent.add(group)
  const data=sampler(clips)
  const u={...shared,...data.u,partner:{value:partner?1:0}}
  const cloth=partner?null:shawls(group,u)
  const adorn=partner?null:adornments(group,u)
  surface(group,new T.PlaneGeometry(1,1),u,`
    in vec3 position;
    out vec2 coord;
    void main(){
      coord=vec2(position.x,-position.y)+.5;
      gl_Position=clip(position);
    }`,current+embroidery,{},1)
  points(group,partner?76500:265000,u,current+spirit)
  function update(index,at){
    const pose=data.sample(index,at)
    if(cloth)cloth(pose)
    if(adorn)adorn(pose)
    return pose
  }
  return {group,update}
}

export function theatre(scene,mount,u,clips,camera){
  backdrop(scene,u,heaven)
  stardust(mount,u,.15)
  petals(mount,u)
  const wheel=surface(mount,new T.PlaneGeometry(2,2),u,`
    in vec3 position;
    out vec2 p;
    void main(){
      p=position.xy;
      gl_Position=clip(position);
    }`,aureole,{},0)
  const orbit=new T.Group()
  mount.add(orbit)
  points(orbit,12500,u,`
    void main(){
      float id=aSeed.w;
      float t=aSeed.x*TAU+pathTime*(.09+.18*aSeed.z);
      float h=level(aSeed.x*64.);
      float lane=aSeed.y-.5;
      float tr=sin(t*2.+pathTime*.6+lane);
      float r=1.12+lane*(.34+tr*.27)+.14*surge+.08*h;
      vec3 p=vec3(r*cos(t),.31*sin(t)+.17*tr+lane*lane*sin(t*2.)-.28,r*sin(t));
      p.y+=.17*aSeed.z+.24*lane+kick*.05*lane;
      float s=.5+.5*sin(id*153.+time*(1.3+id*3.));
      float sparkle=pow(s,9.);
      float power=(.045+.32*sparkle+.15*h)*(.55+id*.88);
      vec3 c=mix(mix(amber,ivory,id),jade,step(.72,aSeed.z));
      emit(p,1.23+id*1.48+pow(id,17.)*sparkle*10.,c*power);
    }`)
  const lead=performer(mount,u,clips,false)
  const transfer=passage(lead.group,u,clips)
  const echo=[performer(mount,u,clips,true),performer(mount,u,clips,true)]
  const trail=afterglow(mount,u)
  function frame(dt,state,ar){
    const {dance,frame,phase,scatter,effect}=state
    const t=u.time.value
    u.scatter.value=scatter
    const pose=lead.update(dance,frame)
    const room=Math.min(1,ar*.76)
    const center=lead.group.position
    const x=.213*Math.sin(phase*.53)+.08*Math.sin(phase*1.08)
    const loft=dance===2?.11*Math.sin(phase*1.38):.055*Math.cos(phase*.83)
    center.set(room*(x-.34*pose.waist.x),.097+loft*.77,.11*Math.sin(phase*.83)+.057*effect.pulse)
    const size=(dance===2?1.79:1.91)+.045*Math.sin(phase*.83)+.027*u.bass.value
    lead.group.scale.setScalar(size)
    lead.group.rotation.set(.046*Math.sin(phase*.6),.119*Math.sin(phase*.71),.031*Math.sin(phase*1.3))
    lead.group.updateMatrix()
    transfer(state,lead.group,camera)
    trail(dt,pose,lead.group)
    wheel.position.set(center.x*.42,.159,-.84)
    wheel.scale.setScalar(1.21+.031*effect.pulse+.099*scatter)
    orbit.rotation.y=Math.sin(t*.12)*.15
    for(let i=0;i<2;i++){
      const wing=echo[i],side=2*i-1
      wing.group.visible=effect.surge>.01&&ar>1.13
      if(!wing.group.visible)continue
      const opening=1-effect.surge
      const span=room*(Math.min(1.92,ar*1.12)+.093*Math.cos(effect.age*1.14)+opening*2.2)
      wing.group.position.set(side*span,.31+side*.22*Math.cos(effect.age*1.21)+.45*opening,-1.6-opening*.7)
      const k=(1.13-.31*opening)
      wing.group.scale.set(-side*k,k,k)
      wing.group.rotation.y=-side*.27
      wing.group.rotation.z=side*(-.18+.32*opening)
      wing.update(dance,frame-(i+1)*5.7)
    }
  }
  return frame
}
