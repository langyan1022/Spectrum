import {createRhythmMeter} from '../projects/infinity-spectrum/src/rhythm.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const follow=(dt,speed)=>-Math.expm1(-dt*speed)
export function createMeter(){
  const signal={bands:new Float32Array(64),levels:new Float32Array(64),beats:new Float32Array(4),
    bass:0,mid:0,air:0,kick:0,revision:0,position:0,duration:0,bpm:0,playing:false,attack:false}
  // 银河和正无穷使用字节频谱，其他主题使用每个频段独立归一化的能量。
  const raw={bands:new Uint8Array(64),levels:new Float32Array(3),strike:0}
  const previous=new Float32Array(64),ceiling=new Float32Array(64)
  let bassMean=0,elapsed=0,fluxMean=0
  let analyser,cosmic,meter,fft,peaks,bins,axis,ranges
  function reset(){
    signal.revision++
    signal.beats.fill(6)
    signal.bands.fill(0)
    signal.levels.fill(0)
    raw.bands.fill(0)
    raw.levels.fill(0)
    signal.bass=signal.mid=signal.air=signal.kick=elapsed=fluxMean=bassMean=0
    previous.fill(0)
    ceiling.fill(-86)
  }
  function attach(context,source){
    const input=(min,max,smoothing)=>{
      const node=context.createAnalyser()
      node.fftSize=4096
      node.minDecibels=min
      node.maxDecibels=max
      node.smoothingTimeConstant=smoothing
      source.connect(node)
      return node
    }
    analyser=input(-86,-19,.46)
    cosmic=input(-85,-12,.6)
    meter=createRhythmMeter(context,source)
    fft=new Uint8Array(analyser.frequencyBinCount)
    peaks=new Uint8Array(fft.length)
    const bin=hz=>Math.min(fft.length-1,Math.max(1,Math.round(hz*analyser.fftSize/context.sampleRate)))
    bins=Array.from({length:65},(_,i)=>bin(26*(16000/26)**(i/64)))
    ranges=[[32,180],[180,2300],[2300,14500]].map(pair=>pair.map(bin))
    axis=[]
    for(let i=0;i<=64;i++)axis.push(Math.min(fft.length-64+i,Math.max(i?axis[i-1]+1:1,bin(28*550**(i/64)))))
  }
  function sampleCosmos(dt){
    raw.strike=signal.playing?meter.read(dt):0
    if(!signal.playing){
      const decay=Math.exp(-dt*11)
      for(let i=0;i<64;i++)raw.bands[i]*=decay
      for(let i=0;i<3;i++)raw.levels[i]*=decay
      return
    }
    cosmic.getByteFrequencyData(peaks)
    for(let i=0;i<64;i++){
      let peak=0
      for(let k=bins[i];k<=bins[i+1];k++)peak=Math.max(peak,peaks[k])
      raw.bands[i]=peak
    }
    for(let i=0;i<3;i++){
      const [lo,hi]=ranges[i]
      let peak=0,squares=0
      for(let k=lo;k<=hi;k++){squares+=peaks[k]**2;peak=Math.max(peak,peaks[k])}
      const target=clamp((.58*Math.sqrt(squares/(hi-lo+1))+.42*peak)*[1.05,1.21,1.48][i]/255)
      raw.levels[i]+=(target-raw.levels[i])*follow(dt,target>raw.levels[i]?27:10)
    }
  }
  function scan(dt,media,track){
    signal.playing=!!analyser&&!media.paused&&media.readyState>=2
    signal.seeking=media.seeking
    signal.paused=media.paused
    signal.position=media.currentTime
    signal.duration=Number.isFinite(media.duration)?media.duration:0
    signal.bpm=track.bpm||0
    signal.crescendos=track.crescendos
    signal.accents=track.accents
    sampleCosmos(dt)
    if(signal.playing)analyser.getByteFrequencyData(fft)
    let bass=0,mid=0,air=0,flux=0
    const attack=follow(dt,38),release=follow(dt,7.5),smooth=follow(dt,15)
    for(let i=0;i<64;i++){
      let value=0
      if(signal.playing)for(let j=axis[i];j<axis[i+1];j++)value=Math.max(value,fft[j])
      const power=clamp((value/255)**1.74*(1+.91*(i/64)**2))
      if(i>=12)flux+=Math.max(0,power-previous[i])
      previous[i]=power
      signal.bands[i]+=(power-signal.bands[i])*smooth
      const high=clamp((i-31)/32),db=-86+value*67/255,floor=-63-19*high
      ceiling[i]=Math.max(db,ceiling[i]-dt*3.1,-27-24*high)
      const target=clamp(1.12*clamp((db-floor)/(ceiling[i]-floor))**1.32)
      signal.levels[i]+=(target-signal.levels[i])*(target>signal.levels[i]?attack:release)
      if(i<11)bass+=power
      else if(i<40)mid+=power
      else air+=power
    }
    elapsed+=dt
    signal.attack=elapsed>.104&&flux>fluxMean*1.84+.23
    if(signal.attack)elapsed=0
    fluxMean+=(flux-fluxMean)*follow(dt,4.6)
    bass=clamp(bass*.146)
    mid=clamp(mid*.057)
    air=clamp(air*.122)
    for(let i=0;i<4;i++)signal.beats[i]=Math.min(6,signal.beats[i]+dt)
    signal.kick*=Math.exp(-dt*5.2)
    if(bass>bassMean*1.16+.069&&signal.beats[0]>.245){
      signal.kick=clamp((bass-bassMean)*2.6+.33)
      signal.beats.copyWithin(1,0,3)
      signal.beats[0]=0
    }
    bassMean+=(bass-bassMean)*follow(dt,3.8)
    for(const [key,value] of [['bass',bass],['mid',mid],['air',air]])signal[key]+=(value-signal[key])*follow(dt,value>signal[key]?14:6)
  }
  reset()
  return {signal,raw,reset,attach,scan}
}
