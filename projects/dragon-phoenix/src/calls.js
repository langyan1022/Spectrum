import roar from '../music/dragon-0.mp3';
import rumble from '../music/dragon-1.mp3';
import song from '../music/phoenix-0.mp3';
import trill from '../music/phoenix-1.mp3';

const clamp=x=>Math.max(0,Math.min(1,x));
const bell=(x,w)=>Math.exp(-(x*x)/(w*w));
// 迎面飞来的长鸣和转向后的应答，按航线进度触发。
const cues=[
  {at:2.27,bird:0},{at:5.54,bird:1,reply:true},
  {at:11.34,bird:1},{at:14.7,bird:0,reply:true}
];

export function createCalls(ctx,master,media,slider,notify){
  const bus=ctx.createGain(),active=new Set();
  bus.connect(master);
  let sounds,last=-1,previous=-Infinity;
  Promise.all([roar,rumble,song,trill].map(async src=>{
    const response=await fetch(src);
    if(!response.ok)throw new Error('鸣声音频读取失败');
    return ctx.decodeAudioData(await response.arrayBuffer());
  })).then(list=>{sounds=list},()=>notify('鸣声音频读取失败，音乐播放正常。'));
  function volume(){
    bus.gain.setTargetAtTime(media.muted?0:media.volume*Number(slider.value),ctx.currentTime,.012);
  }
  volume();
  function stop(){
    const now=ctx.currentTime;
    for(const {source,gain} of active){
      gain.gain.setTargetAtTime(0,now,.009);
      source.stop(now+.055);
    }
    active.clear();
  }
  function play(bird,reply,variant,track){
    const now=ctx.currentTime;
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
    source.buffer=sounds[2*bird+variant];
    const speed=(bird?.885:.95)*(track===1?1.12246:1)*(reply?1.064:1);
    source.playbackRate.value=speed;
    const level=(bird?.52:1.26)*(reply?.60:1)*(track===1?.76:track>1?.84:1);
    gain.gain.value=0;
    source.connect(gain).connect(pan).connect(bus);
    const voice={source,pan,gain,level,bird,start:now,speed,variant};
    active.add(voice);
    source.onended=()=>{
      active.delete(voice);
      source.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    source.start(now);
    previous=now;
  }
  function update(view,signal,track){
    const now=ctx.currentTime;
    if(media.paused||media.seeking||media.readyState<3){
      if(active.size)stop();
      return;
    }
    const {pos,cycle,phase,orbit}=view;
    const lap=Math.floor(pos[0].phase/cycle);
    for(let i=0;i<cues.length;i++){
      const {at,bird,reply}=cues[i],key=4*lap+i;
      const elapsed=phase-at;
      if(key===last||elapsed<0||elapsed>.78||!sounds||pos[bird].fade<.58)continue;
      if(reply&&(lap%2===0||orbit<.5||last!==key-1))continue;
      if(signal.kick<.28&&elapsed<.19&&signal.mid<.37)continue;
      if(signal.mid+signal.bass+signal.air<.057||now-previous<2.12)continue;
      last=key;
      play(bird,reply,(lap+Number(!!reply))%2,track);
    }
    for(const v of active){
      const p=pos[v.bird],time=(now-v.start)*v.speed;
      const reach=clamp((p.point.z+.42)/1.7);
      const gain=v.level*p.fade*(.69+.31*reach*orbit+.15*p.solo);
      const pan=orbit*p.point.x*1.89/(1.92-p.point.z);
      v.gain.gain.setTargetAtTime(gain,now,.066);
      v.pan.pan.setTargetAtTime(Math.min(.74,Math.max(-.74,pan)),now,.105);
      const open=v.bird?.49*bell(time-.16,.096)+bell(time-(v.variant?1.27:.84),.51)
        +.43*bell(time-2.06,.247):.35*bell(time-.31,.2)+bell(time-1.21,.68)+.37*bell(time-2.18,.362);
      p.cry=Math.max(p.cry,open*clamp(4*slider.value));
    }
  }
  return {update,volume,stop};
}
