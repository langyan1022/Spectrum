// 在最近几秒内比较重复的鼓点间隔。相隔两拍的重音也参与计分。
function estimate(hits,previous){
  let best=0,tempo=previous
  for(let bpm=68;bpm<=180;bpm++){
    const beat=60/bpm
    let score=0
    for(let i=1;i<hits.length;i++){
      for(let j=i-1;j>=0;j--){
        const span=(hits[i]-hits[j])/beat
        if(span>4.25)break
        const n=Math.round(span)
        if(n)score+=Math.exp(-(((span-n)*beat/.049)**2))/n
      }
    }
    score*=.88+.12*Math.exp(-(((bpm-previous)/19)**2))
    if(score>best){best=score;tempo=bpm}
  }
  return tempo
}

export function rhythm(){
  let track=-1,now=0,tempo=100,mode=0,blend=0,last=0,consistency=0,pressure=0,rate=0
  const hits=[],attacks=[]
  function update(a,dt){
    const beat=a.beats[0]===0&&a.kick>.49&&a.playing
    if(track!==a.revision){
      track=a.revision
      now=last=consistency=pressure=rate=mode=0
      tempo=a.bpm||100
      hits.length=attacks.length=0
    }
    now+=dt
    if(beat){
      hits.push(now)
      if(hits.length>3&&!a.bpm)tempo=estimate(hits,tempo)
    }
    if(a.attack&&a.playing)attacks.push(now)
    while(hits.length&&now-hits[0]>5.8)hits.shift()
    while(attacks.length&&now-attacks[0]>3.1)attacks.shift()
    const period=60/tempo
    let regular=0,recent=0
    for(let i=hits.length-1;i>=0&&now-hits[i]<3.1;i--){
      recent++
      const d=(hits.at(-1)-hits[i])/period
      if(Math.abs(Math.round(d)-d)<.16)regular++
    }
    consistency=regular/Math.max(3,recent)
    rate=recent/Math.min(3.1,Math.max(1.65,now))
    const weight=1-Math.exp(-dt*2.6)
    pressure+=(Math.min(1,.76*a.bass+.71*a.air)-pressure)*weight
    const drive=.33*Math.min(1,rate/2.24)+.23*consistency+.22*Math.min(1,attacks.length/13)+.22*pressure
    const tempoScore=Math.min(1,Math.max(0,(tempo-98)/39))
    const score=drive*(.58+.64*tempoScore)
    if(!a.playing||recent===0)mode=0
    else if(now-last>1.6&&(beat||now-last>2.52)){
      let next=mode
      if(score>.716&&recent>=3)next=1
      else if(score<.313)next=0
      else if(score>.467&&mode===0||score<.573&&mode===1)next=.5
      if(next!==mode){mode=next;last=now}
    }
    blend+=(mode-blend)*(1-Math.exp(-dt*(mode>blend?3.4:2.2)))
    if(Math.abs(mode-blend)<.001)blend=mode
    return {beat,rate:tempo/60,blend,style:Math.round(2*mode)}
  }
  return update
}
