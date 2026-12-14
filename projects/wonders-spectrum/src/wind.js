// 每排最靠近镜头的两匹马经过时，风声会从中央向各自一侧移动。
export function createWind(context,master,slider){
  const bus=context.createGain(),active=new Set()
  const rate=context.sampleRate
  const air=context.createBuffer(1,Math.ceil(rate*.95),rate)
  const samples=air.getChannelData(0)
  let seed=13571,low=0,high=0
  for(let i=0;i<samples.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const x=seed/2147483648-1
    low+=(x-low)*.054
    high+=(x-high)*.316
    samples[i]=.57*low+.35*high+.08*x
  }
  bus.connect(master)
  function volume(){bus.gain.setTargetAtTime(+slider.value,context.currentTime,.016)}
  bus.gain.value=+slider.value
  function pass({side,pace,weight}){
    const now=context.currentTime,peak=now+.163/pace
    const source=context.createBufferSource(),filter=context.createBiquadFilter()
    const gain=context.createGain(),pan=context.createStereoPanner()
    source.buffer=air
    source.playbackRate.setValueAtTime(1.18*pace,now)
    source.playbackRate.exponentialRampToValueAtTime(.67*pace,peak+.25)
    filter.type='lowpass';filter.Q.value=.45
    filter.frequency.setValueAtTime(380,now)
    filter.frequency.exponentialRampToValueAtTime(2450*pace,peak)
    filter.frequency.exponentialRampToValueAtTime(205,peak+.42)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(.78*weight,peak)
    gain.gain.exponentialRampToValueAtTime(.001,peak+.53)
    pan.pan.setValueAtTime(side*.095,now)
    pan.pan.linearRampToValueAtTime(side*.84,peak+.065)
    pan.pan.linearRampToValueAtTime(side,peak+.39)
    source.connect(filter).connect(gain).connect(pan).connect(bus)
    const voice={source,gain}
    active.add(voice)
    source.onended=()=>{
      active.delete(voice)
      source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()
    }
    source.start(now,side>0?.125:0)
    source.stop(peak+.55)
  }
  function stop(){
    const now=context.currentTime
    for(const {source,gain} of active){
      gain.gain.cancelAndHoldAtTime(now)
      gain.gain.linearRampToValueAtTime(0,now+.022)
      source.stop(now+.028)
    }
    active.clear()
  }
  return {volume,pass,stop}
}
