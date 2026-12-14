const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(a,b,x){
  const v=clamp((x-a)/(b-a))
  return v*v*(3-2*v)
}
export function envelope(){
  let timer=20,elapsed=0,load=0,revision=-1,accent=0
  function start(){timer=0;load=0;elapsed=0}
  function step(dt,a,reduce){
    if(revision!==a.revision){
      revision=a.revision
      timer=20;load=elapsed=accent=0
    }
    if(a.playing){
      elapsed+=dt
      load+=dt*(.82*a.bass+.66*a.mid+.71*a.air)
      if(a.beats[0]===0)load+=a.kick*.54
      const strong=a.beats[0]===0&&a.kick>.45
      if(!reduce&&timer>8.1&&elapsed>4.1&&load>3.5&&(strong||a.attack||load>7.4))start()
    }
    timer=Math.min(20,timer+dt)
    accent=a.attack?1:accent*Math.exp(-dt*6.2)
    return {age:timer,attack:accent,pulse:smooth(0,.32,timer)*(1-smooth(.32,1.58,timer)),
      surge:smooth(.18,1.63,timer)*(1-smooth(3.26,6.37,timer))}
  }
  return {step,start}
}
