// 负值表示舞者散开，正值表示重新凝聚。交接处 -1 和 1 共用同一片星河。
function distance(t,beats){
  const [near,far]=beats
  if(t>=far)return 0
  const x=t<near?t/near:(t-near)/(far-near)
  const eased=x+.38*x*(1-x)*(1-2*x)
  return t<near?1-.62*eased:.38*(1-eased)
}

export function passageAt(elapsed,length,entry,exit){
  if(entry&&elapsed<entry[1])return distance(elapsed,entry)
  if(exit&&length-elapsed<exit[1])return -distance(length-elapsed,exit)
  return 0
}

const closing=[.54,1.24]
export function originalExit(clip,position,continuous){
  const length=clip.count/clip.fps
  if(clip.performance<clip.count){
    const tail=(clip.count-clip.performance)/clip.fps
    return passageAt(position,length,null,[tail*.48,tail])
  }
  return continuous?passageAt(position,length,null,closing):0
}

// 手动换舞没有预告。保留最后的姿态，等粒子飞离后再转向正在播放的新舞步。
export function createPassage(){
  let amount=0,leaving=false,joining=false
  function step(changed,cue,audio,dt){
    // 尚未解码出下一支舞的首帧，星河继续流动，上一支舞不再显形。
    if(cue==null)cue=amount<-.78?-1:amount
    if(changed){
      if(audio.paused){
        leaving=joining=false
        amount=0
        return 0
      }
      if(!leaving){
        leaving=Math.abs(amount)<.9
        joining=!leaving&&cue<.82
        amount=leaving?-Math.abs(amount):1
      }
    }else if(audio.paused&&(leaving||joining))return amount
    else if(!leaving&&!joining&&amount<-.9&&cue===0){
      // 原声单舞循环时，同一份扇舞素材从片尾回到第一帧。
      joining=true
      amount=1
    }
    if(leaving||joining){
      const speed=1+.38*audio.kick+.16*audio.bass
      if(leaving){
        amount-=dt*speed/.56
        if(amount<=-1){leaving=false;joining=true;amount=1}
      }else{
        amount=Math.max(0,amount-dt*speed/.86)
        if(amount<=Math.max(0,cue)){amount=cue;joining=false}
      }
    }else amount=cue
    return amount
  }
  return {step,get leaving(){return leaving}}
}
