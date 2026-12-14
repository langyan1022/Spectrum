import {rhythm} from './rhythm.js'
import {envelope} from './drive.js'

const phrases=[
  [[254,341],[106,199],[20,112],[408,520],[534,608],[154,266]],
  [[7,161],[169,310],[79,229],[232,345]],
  [[231,335],[18,108],[132,237],[360,444]]
]
const clamp=x=>Math.max(0,Math.min(1,x))
export function sequence(clips){
  const listen=rhythm(),driver=envelope()
  const cursors=[1,0,0]
  let dance=0,frame=254,exit=-1,next=0,velocity=.18
  let phase=0,previous=-1,end=phrases[0][0][1],force=false,song=-1,targetFrame=0
  let sinceAccent=0
  function change(id){
    if(exit>=0)return
    next=id
    targetFrame=phrases[id][cursors[id]%phrases[id].length][0]
    exit=0
  }
  function run(dt,a,reduce){
    const meter=listen(a,dt),effect=driver.step(dt,a,reduce)
    if(song!==a.track&&a.playing&&exit<0){
      const id=a.bpm>=125?1:a.bpm&&a.bpm<96?0:2
      if((song>=0||a.track!==0)&&id!==dance)change(id)
      song=a.track
    }
    const fast=meter.style===2||meter.rate>2.07
    const gentle=meter.rate<1.56
    const rate=.34+.196*meter.rate+.16*meter.blend+.1*a.mid+.32*a.kick+.13*effect.pulse
    const target=a.playing?Math.min(1.45,rate):.21
    velocity+=(target-velocity)*(1-Math.exp(-dt*(target>velocity?7:3.2)))
    const step=reduce?0:dt*velocity
    phase+=step
    frame=Math.min(end+5,frame+step*clips[dance].fps)
    if(force&&exit<0){
      change((dance+1)%3)
      force=false
      driver.start()
    }
    if(exit<0&&(frame>=end||(meter.beat&&frame>=end-8))){
      const accent=fast?1:gentle?0:-1
      const preferred=accent===-1?(dance+1)%3:accent
      let id=preferred===dance?(dance+1)%3:preferred
      if(id===previous&&(id!==accent||sinceAccent<3))id=3-dance-previous
      sinceAccent=id===previous?0:sinceAccent+1
      change(id)
    }
    if(exit>=0){
      const start=exit
      exit+=dt*(a.playing?1:.82)
      if(start<.54&&exit>=.54){
        previous=dance
        dance=next
        const phrase=phrases[dance][cursors[dance]++%phrases[dance].length]
        frame=phrase[0]
        end=phrase[1]
      }
      if(exit>1.17)exit=-1
    }
    const fading=exit<0?0:clamp(exit<=.54?exit/.54:1-(exit-.54)/.63)
    const scatter=fading*fading*(3-2*fading)
    const handover=exit<0?null:{t:exit/1.17,next,frame:targetFrame}
    return {dance,frame,phase,effect,scatter,velocity,meter,handover}
  }
  return {run,cross:()=>{force=true}}
}
