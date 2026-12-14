import {T,clamp} from './stage.js'
import {clouds,weather} from './tempest.js'
import {lightning} from './lightning.js'

const smooth=(t,lo=0,hi=1)=>T.MathUtils.smoothstep(t,lo,hi)
const fade=(value,rate,dt)=>value*(-Math.expm1(-dt*rate))

function wind({points,scene,material,add},power){
  points(28600,weather+`
    void main(){
      float gather=fract(aSeed.x+spiral*.23);
      float a=TAU*aSeed.y+spiral*1.33+gather*1.46;
      float r=reach()*.89+sq(1.-gather)*1.18;
      float f=level(63.*aSeed.y);
      r+=.033*sin(a*6.+spiral)+.077*(aSeed.z-.5);
      float d=.37+.14*relief;
      vec3 p=vec3(cos(a)*r,iris()+d*r*sin(a)+(aSeed.w-.5)*(.044+.029*f),-.37*r*sin(a));
      p.xy*=1.-p.z;
      p.z+=relief*.27;
      gl_Position=viewStorm(p);
      gl_PointSize=pixels*(.97+1.94*pow(aSeed.z,4.));
      tint=mix(vec3(.52,.27,1.28),ice,aSeed.y)*sin(PI*gather)*(.17+pressure*.53+f*.33+flash*.34);
    }`,{extra:power})
  const rain=new T.BufferGeometry()
  rain.setDrawRange(0,2*8400)
  add(rain,material(weather+`
    out vec3 emission;
    void main(){
      float i=floor(float(gl_VertexID)/2.),tail=mod(float(gl_VertexID),2.);
      float depth=hash(i+73.),n=hash(i*1.39),front=sq(depth);
      float t=fract(hash(i)+pathTime*(.96+.56*depth));
      float x=(n-.5)*3.-.19*t;
      float y=.91-1.74*t;
      float bend=pressure*halo(y-iris(),.16)*.113;
      vec3 p=vec3(x*(1.-bend),y,front*.78-.23);
      p.xy+=tail*vec2(.006+pressure*.012*x,.053)*(.31+.7*hash(i*72.));
      p.xy*=1.-p.z;
      gl_Position=viewStorm(p);
      emission=vec3(.32,.6,1.)*(1.-tail)*sq(front)*(.086+.173*air+.11*flash)*(.48+pressure);
    }`,`in vec3 emission;out vec4 rgba;void main(){rgba=vec4(emission,1.);}`,{},power),scene,T.LineSegments,12)
  points(17400,weather+`
    void main(){
      float k=fract(aSeed.z+pathTime*.29);
      float a=aSeed.x*TAU;
      float t=clamp(stroke-.42*aSeed.y,0.,4.);
      float speed=.15+1.26*pow(aSeed.z,2.1);
      float d=speed*t*(1.-.13*t);
      float y=(.29+.84*aSeed.w)*t-.76*t*t;
      vec3 p=vec3(d*cos(a),-.24+y,sin(a)*d);
      p.y+=.035*k;
      gl_Position=viewStorm(p);
      gl_PointSize=clamp(pixels*(.93+3.17*sq(aSeed.y))/max(.09,1.-p.z),.86,13.);
      float spray=ramp(.0,.055,t)*ramp(1.64,.29,t)*ramp(-.31,-.23,p.y);
      tint=mix(vec3(.16,.51,1.32),vec3(2.7,.69,.09),step(.46,aSeed.z))*spray*(.13+.35*aSeed.w)*ramp(0.,.23,t);
    }`,{extra:power})
}

export function buildWorld(ctx){
  const power={tremor:{value:new T.Vector2()}}
  for(const k of ['pressure','burst','flash','stroke','epoch','lens','spiral','relief','clockwise'])power[k]={value:0}
  clouds(ctx,power)
  const discharge=lightning(ctx,power)
  wind(ctx,power)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let storm=.28,age=20,spin=0,volume=.32,clock=0,previous=-1,revision=-1,manual=-1
  let winding=0,lastBeat=0,interval=.48,average=0,impact=1,epoch=0
  function unleash(amplitude){
    age=0;manual=-1;winding=0;impact=amplitude;epoch++
    discharge(epoch)
  }
  function trigger(){
    if(age<.75)return
    if(manual>0)unleash(1)
    else manual=Math.max(.62,1.53-.74*storm)
  }
  return {cycles:true,trigger,frame(s,a,dt){
    clock+=dt;age+=dt
    const changed=revision!==a.revision||a.position<previous-.2
    if(changed){
      revision=a.revision;previous=a.position;winding=0;average=0
      age=20;manual=-1
    }
    const hit=a.attack||a.beats[0]<.079&&s.kick>.41
    const accent=hit&&clock-lastBeat>.198
    if(accent){
      const d=clock-lastBeat
      if(d>.25&&d<1.48)interval+=(d-interval)*.39
      lastBeat=clock
    }
    const energy=.47*s.bass+.34*s.mid+.19*s.air
    average+=fade(energy-average,.38,dt)
    const active=a.playing&&energy>.035
    if(active){
      winding+=dt*(.032+.064*energy)
      if(accent)winding+=.027+.033*s.kick
    }else winding*=Math.exp(-dt*.8)
    winding=Math.min(1,winding)
    let progress=0,prelude=0
    const cue=a.crescendos?.find(e=>e.time>previous)
    const automatic=a.playing&&!reduced.matches&&manual<0&&age>4.5
    if(cue&&a.playing){
      const left=cue.time-a.position
      progress=clamp(1-left/cue.lead)
      prelude=clamp(1-left/.49)
      if(automatic&&left<=0)unleash(.69+.31*cue.power)
    }else if(automatic&&active&&!a.crescendos?.length&&winding>.84&&accent&&(energy>average+.071||s.kick>.76)){
      unleash(.92)
    }
    previous=a.position
    if(manual>0){
      manual-=dt
      progress=clamp(1.-manual/1.54)
      prelude=clamp(1.-manual/.56)
      if(manual<=0)unleash(1)
    }
    const release=1.-smooth(age,.14,2.51)
    let goal=.15+.068*Math.sin(clock*.46)
    if(active||manual>0)goal=.061+.16*energy+.56*smooth(progress)+.18*winding+.14*prelude
    if(age<3.)goal=.045+.94*(1.-smooth(age,.03,1.73))
    storm+=fade(clamp(goal)-storm,manual>0?6.2:age<2?8.:2.4,dt)
    const strength=impact*(reduced.matches?.44:1.)
    const shock=smooth(age,0.,.087)*release*strength
    const flash=strength*(1.-Math.exp(-age*38))*(Math.exp(-age*2.9)+.26*Math.exp(-((age-.81)**2)/.068))
    const beat=Math.exp(-Math.max(0.,clock-lastBeat)*4.3/interval)*Number(active)
    volume+=fade((.24*beat+.58*s.kick+.32*s.bass)-volume,8.,dt)
    const lift=smooth(age,.71,1.91)*(1.-smooth(age,1.91,4.95))
    const force=clamp(storm+.071*volume)
    spin+=s.dt*(.106+.36*force+.22*s.bass+.26*volume+.77*shock)
    const thrust=reduced.matches?0:1
    const rattle=thrust*(.012*flash+.0036*shock+.0018*prelude*force)
    power.tremor.value.set(rattle*Math.sin(38.*clock)+.036*ctx.u.look.value.x,
      rattle*Math.sin(51.*clock+1.)+.038*ctx.u.look.value.y-.016*force)
    const zoom=1.+thrust*(.123*force+.083*prelude-.143*shock+.21*lift)
    power.pressure.value=force
    power.burst.value=shock;power.flash.value=flash;power.stroke.value=age
    power.epoch.value=epoch;power.spiral.value=spin;power.relief.value=lift
    power.lens.value=ctx.u.look.value.z*zoom
    power.clockwise.value=clock
    discharge.update(s,accent,clock,volume,prelude)
  }}
}
