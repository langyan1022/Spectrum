import thunder from '../music/thunder.mp3';
import mist from '../music/mist.mp3';
import dragon from './art/dragon.png';
import phoenix from './art/phoenix.png';
import mountains from './art/cloudsea.png';
import {createCalls} from './calls.js';

const $=selector=>document.querySelector(selector);
const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>('0'+x).slice(-2)).join(':');
const clamp=x=>Math.min(1,Math.max(0,x));
const setBar=(range,v)=>range.style.setProperty('--value',v*100+'%');

export function createPlayer(notify){
  const media=$('audio'),volume=$('#volume'),seek=$('#seek'),queue=$('#playlist');
  const tracks=[
    {name:'万里风雷',src:thunder,credit:'原创 · 鼓乐与筝',cover:dragon},
    {name:'云海清音',src:mist,credit:'原创 · 箫与筝',cover:mountains}
  ];
  const level=$('#voiceLevel');
  let current=0,context,analyser,master,calls,freq,lowAvg=0,clock=0;
  const signal={bands:new Float32Array(64),beats:new Float32Array(4).fill(6),kick:0,bass:0,mid:0,air:0};
  const spectrum=$('#spectrum'), ink=spectrum.getContext('2d');
  const files=$('#files');
  const axis=[];
  function graph(){
    if(!context){
      context=new AudioContext();
      analyser=context.createAnalyser();
      analyser.fftSize=2048;
      analyser.minDecibels=-85;
      analyser.maxDecibels=-17;
      analyser.smoothingTimeConstant=.57;
      freq=new Uint8Array(analyser.frequencyBinCount);
      master=context.createGain();
      context.createMediaElementSource(media).connect(analyser).connect(master);
      master.connect(context.destination);
      calls=createCalls(context,master,media,level,notify);
      for(let i=0;i<=64;i++){
        axis.push(Math.max(1,Math.round(32*Math.pow(460,i/64)*analyser.fftSize/context.sampleRate)));
      }
    }
    if(context.state==='suspended')context.resume();
  }
  function play(){
    graph();
    media.play().catch(e=>{
      if(e.name!=='AbortError')notify('无法播放此音频，请选择浏览器支持的音乐文件。');
    });
  }
  function toggle(){if(media.paused)play();else media.pause()}
  function switchTrack(index,start=true){
    calls?.stop();
    current=(index+tracks.length)%tracks.length;
    const item=tracks[current];
    media.src=item.src;
    $('#title').textContent=item.name;
    $('#credit').textContent=item.credit;
    $('.artwork').className='artwork '+(current===1?'mist':current>1?'personal':'');
    $('.artwork').style.backgroundImage='url("'+item.cover+'")';
    $('#songs').replaceChildren(...tracks.map(({name},i)=>{
      const entry=document.createElement('button');
      entry.classList.toggle('active',current===i);
      entry.textContent=String(i+1).padStart(2,'0')+'　'+name;
      entry.onclick=()=>{switchTrack(i);showQueue(false)};
      return entry;
    }));
    if(start)play();
    updateTime();
  }
  function updateTime(){
    const duration=Number.isFinite(media.duration)?media.duration:0;
    const k=duration?media.currentTime/duration:0;
    const formatted=timecode(media.currentTime);
    if($('#now').textContent!==formatted)$('#now').textContent=formatted;
    $('#end').textContent=timecode(duration);
    seek.value=k*1000;
    setBar(seek,k);
  }
  function setVolume(value){
    volume.value=value;
    media.volume=value;
    media.muted=!value;
    updateVolume();
  }
  function updateVolume(){
    calls?.volume();
    const muted=media.muted||media.volume===0;
    $('#mute').classList.toggle('active',muted);
    $('#mute').title=muted?'恢复声音 · M':'静音 · M';
    $('#mute').setAttribute('aria-label',muted?'恢复声音':'静音');
    volume.value=muted?0:media.volume;
    setBar(volume,+volume.value);
  }
  function mute(){
    if(!media.volume)setVolume(.68);
    else {media.muted=!media.muted;updateVolume()}
  }
  function showQueue(value=queue.hidden){
    queue.hidden=!value;
    $('#list').classList.toggle('active',value);
    for(const key of ['#list','.track'])$(key).setAttribute('aria-expanded',String(value));
  }
  function importMusic(items){
    const start=tracks.length;
    for(const file of items){
      const ext=file.name.split('.').pop().toLowerCase();
      if(!file.type.startsWith('audio/')&&!['wav','mp3','flac','m4a','ogg','aac','opus'].includes(ext))continue;
      tracks.push({name:file.name.slice(0,file.name.lastIndexOf('.'))||file.name,credit:'本地音乐',src:URL.createObjectURL(file),cover:phoenix});
    }
    if(tracks.length>start){switchTrack(start);showQueue(false)}
    else notify('请选择音频文件');
  }
  function syncPlay(){
    $('#play').classList.toggle('active',!media.paused);
    $('#play').title=media.paused?'播放 · 空格':'暂停 · 空格';
    $('#play').setAttribute('aria-label',media.paused?'播放':'暂停');
  }
  media.onplay=syncPlay;
  media.onpause=()=>{calls?.stop();syncPlay()};
  media.onseeking=media.onwaiting=()=>calls?.stop();
  media.onvolumechange=updateVolume;
  media.onended=()=>switchTrack(current+1);
  media.ontimeupdate=media.onloadedmetadata=media.onseeked=updateTime;
  media.onerror=()=>notify('无法解码文件，请更换音频。');
  $('#play').onclick=toggle;
  $('#prev').onclick=()=>switchTrack(current-1);
  $('#next').onclick=()=>switchTrack(current+1);
  $('#mute').onclick=mute;
  $('#loop').onclick=()=>{
    media.loop=!media.loop;
    $('#loop').classList.toggle('active',media.loop);
    $('#loop').title=media.loop?'单曲循环':'列表循环';
    $('#loop').setAttribute('aria-label',$('#loop').title);
  };
  $('#list').onclick=$('.track').onclick=()=>showQueue();
  $('#close').onclick=()=>showQueue(false);
  volume.oninput=()=>setVolume(+volume.value);
  level.oninput=()=>{
    setBar(level,+level.value);
    const value=Math.round(100*level.value);
    $('#voicePercent').textContent=value?value+'%':'关闭';
    calls?.volume();
  };
  level.oninput();
  seek.oninput=()=>{
    if(Number.isFinite(media.duration)){
      media.currentTime=media.duration*Number(seek.value)/1000;
      setBar(seek,Number(seek.value)/1000);
    }
  };
  $('#import').onclick=()=>files.click();
  files.onchange=()=>{importMusic(files.files);files.value=''};
  window.addEventListener('dragover',e=>e.preventDefault());
  window.addEventListener('drop',e=>{e.preventDefault();importMusic(e.dataTransfer.files)});
  document.addEventListener('pointerdown',e=>{
    if(!queue.hidden&&!e.target.closest('#playlist,[aria-controls=playlist]'))showQueue(false);
  });

  function scan(dt){
    const active=analyser&&!media.paused;
    if(active)analyser.getByteFrequencyData(freq);
    let bass=0,mid=0,air=0;
    for(let i=0;i<64;i++){
      let value=0;
      if(active){
        const stop=Math.min(freq.length,Math.max(axis[i]+1,axis[i+1]));
        for(let j=axis[i];j<stop;j++)value=Math.max(value,freq[j]);
      }
      const gain=(value/255)**1.85;
      signal.bands[i]+=(gain-signal.bands[i])*(1-Math.exp(-dt*15));
      if(i<16)bass+=gain;
      else if(i<41)mid+=gain;
      else air+=gain;
    }
    bass=clamp(bass*.093);
    mid=clamp(mid*.077);
    air=clamp(air*.182);
    for(let i=0;i<4;i++)signal.beats[i]=Math.min(6,signal.beats[i]+dt);
    signal.kick*=Math.exp(-dt*5.2);
    if(bass>lowAvg*1.16+.069&&signal.beats[0]>.245){
      signal.kick=clamp((bass-lowAvg)*2.6+.33);
      signal.beats.copyWithin(1,0,3);
      signal.beats[0]=0;
    }
    lowAvg+=(bass-lowAvg)*(1-Math.exp(-dt*3.8));
    for(const [key,target] of [['bass',bass],['mid',mid],['air',air]]){
      signal[key]+=(target-signal[key])*(1-Math.exp(-dt*(target>signal[key]?14:6)));
    }
    clock+=dt;
    if(clock>.035){
      clock=0;
      const w=spectrum.clientWidth,h=spectrum.clientHeight;
      if(spectrum.width!==w*2||spectrum.height!==h*2){
        spectrum.width=w*2;spectrum.height=h*2;
      }
      ink.clearRect(0,0,w*2,h*2);
      ink.fillStyle='#e9c081';
      for(let i=0;i<w;i+=4){
        const j=Math.abs(2*i/w-1)*61;
        const v=signal.bands[j|0]*(1-j%1)+signal.bands[(j|0)+1]*(j%1);
        ink.fillRect(i*2,2*h,2,-h*1.68*v);
      }
    }
    return signal;
  }
  function capture(canvas,fps){
    graph();
    const sink=context.createMediaStreamDestination();
    master.connect(sink);
    const stream=canvas.captureStream(fps);
    stream.addTrack(sink.stream.getAudioTracks()[0]);
    return {stream,close(){
      master.disconnect(sink);
      for(const track of stream.getTracks())track.stop();
    }};
  }
  setVolume(+volume.value);
  switchTrack(0,false);
  return {scan,toggle,mute,showQueue,capture,move:by=>switchTrack(current+by),
    updateCalls:view=>calls?.update(view,signal,current)};
}
