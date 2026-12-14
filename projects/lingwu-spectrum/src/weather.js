const rnd=Math.random
export function weather(){
  const falling=new Float32Array(108*4),rings=new Float32Array(12*4),streak=new Float32Array(4*4)
  const petals=[]
  let pulse=0,head=0,star=0,clock=0,lastWave=-2,lastStar=-1,nextStar=4,span=0,horizon=.27,first=true
  function clear(){
    rings.fill(0)
    streak.fill(0)
    pulse=0
  }
  function ripple(x,y,strength){
    rings.set([x,y,0,strength],4*(head++%12))
  }
  function meteor(x,y,force){
    streak.set([x,y,0,force],4*(star++%4))
  }
  function start(i,initial){
    const fromTree=i%3>0
    const depth=rnd()
    const floor=horizon*(.98-depth*.86)
    const x=fromTree?-span*.5+Math.min(span*.6,.5)*rnd():span*(rnd()-.6)
    return {x,y:initial ? floor+(.99-floor)*rnd() : fromTree ? .90+.1*rnd() : 1.02,
      vx:.027+.077*rnd(),vy:-.047-depth*.069,life:0,floor,size:.004+depth*.009,burst:false}
  }
  function burst(x,y){
    pulse=1
    ripple(x,Math.min(horizon-.011,y),1.2)
    meteor(span*.35,.91,1.5)
    for(let i=58;i<108;i++){
      const v=.13+rnd()*.5,a=rnd()*6.283
      petals[i]={x,y,vx:Math.cos(a)*v,vy:.17+.45*rnd()+.4*Math.sin(a)*v,
        life:0,floor:Math.min(y-.05,horizon*(.96-rnd()*.81)),size:.005+rnd()*.013,burst:true}
    }
  }
  function step(dt,time,aspect,foot,music,group){
    span=aspect
    horizon=foot+.082+.109*group
    clock+=dt
    pulse*=Math.exp(-dt*1.52)
    for(let i=0;i<12;i++)rings[4*i+2]+=dt
    for(let i=0;i<4;i++)streak[4*i+2]+=dt
    const strength=music.kick+.2*music.bass
    if((strength>.46&&clock-lastWave>.29)||clock-lastWave>2.7){
      const x=(rnd()-.5)*(.17+.38*group)
      ripple(x,foot,.41+.65*strength)
      lastWave=clock
    }
    if(clock-lastStar>nextStar||(music.attack&&strength>.75&&clock-lastStar>1.65)){
      meteor(span*(rnd()*.66-.17),.79+.23*rnd(),.63+strength)
      if(strength>.68)meteor(span*(rnd()*.6-.17),.93,.63)
      lastStar=clock;nextStar=7+rnd()*9
    }
    for(let i=0;i<108;i++){
      let p=petals[i]
      if(!p&&i<58)petals[i]=p=start(i,first)
      if(!p){falling[4*i+2]=0;continue}
      p.life+=dt
      const wind=Math.cos(time*1.12+p.y*6.7)+.46*Math.sin(time*2+i)
      if(p.burst&&!p.wet){
        p.vy-=dt*.52
        p.vx*=Math.exp(-dt*.47)
      }
      p.x+=dt*(p.vx+.064*wind+.09*music.mid)
      p.y+=dt*(p.vy+.026*Math.sin(i*2.8+time*3.2))
      let opacity=1
      if(p.y<p.floor){
        if(!p.wet){
          p.wet=p.life
          if(i%3===0||p.size>.011)ripple(p.x,p.floor,p.size*15)
          p.vx*=.44
        }
        p.y=p.floor-.001
        opacity=Math.max(0,1-(p.life-p.wet)*.94)
      }
      falling.set([p.x,p.y,p.size,opacity],4*i)
      if(opacity===0||Math.abs(p.x)>span*.53+.05||p.y<-.04)petals[i]=null
    }
    first=false
  }
  return {step,burst,clear,ripple,falling,rings,streak,get surge(){return pulse}}
}
