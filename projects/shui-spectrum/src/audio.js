import soaring from '../music/soaring.mp3';
import moonlight from '../music/moonlight.mp3';
import pulse from '../music/pulse.mp3';
import spring from '../music/spring.mp3';
import panorama from './valley.png';

const $=selector=>document.querySelector(selector);
const timecode=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':');
const clamp=x=>Math.min(1,Math.max(0,x));
const setBar=(range,v)=>range.style.setProperty('--value',v*100+'%');

export function createPlayer(notify){
  const media=$('audio'),volume=$('#volume'),seek=$('#seek'),queue=$('#playlist');
  const tracks=[
    {name:'听泉',src:spring,credit:'原创 · 水滴与拨弦',bpm:84},
    {name:'逐电',src:pulse,credit:'原创 · 电子鼓与弦乐',bpm:134},
    {name:'流光引',src:moonlight,credit:'原创 · 筝与铃鼓',bpm:100},
    {name:'扶摇',src:soaring,credit:'原创 · 箫与鲸歌',bpm:96}
  ];
  $('.artwork').style.backgroundImage='url("'+panorama+'")';
  let current=0,context,analyser,master,freq,lowAvg=0,clock=0,muted=false;
  const signal={bands:new Float32Array(64),levels:new Float32Array(64),beats:new Float32Array(4).fill(6),kick:0,bass:0,mid:0,air:0};
  const ceiling=new Float32Array(64);
  const previousPower=new Float32Array(64);
  let fluxMean=0,sinceAttack=0,revision=0;
  const spectrum=$('#spectrum'), ink=spectrum.getContext('2d');
  const files=$('#files');
  const axis=[];
  function graph(){
    if(!context){
      context=new AudioContext();
      analyser=context.createAnalyser();
      analyser.fftSize=4096;
      analyser.minDecibels=-86;
      analyser.maxDecibels=-19;
      analyser.smoothingTimeConstant=.46;
      freq=new Uint8Array(analyser.frequencyBinCount);
      master=context.createGain();
      master.gain.value=muted?0:+volume.value;
      context.createMediaElementSource(media).connect(analyser).connect(master);
      master.connect(context.destination);
      for(let i=0;i<=64;i++){
        const bin=Math.round(28*Math.pow(550,i/64)*analyser.fftSize/context.sampleRate);
        axis.push(Math.min(freq.length-64+i,Math.max(i?axis[i-1]+1:1,bin)));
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
    current=(index+tracks.length)%tracks.length;
    const item=tracks[current];
    revision++;
    signal.beats.fill(6);
    signal.kick=lowAvg=sinceAttack=fluxMean=0;
    previousPower.fill(0);
    ceiling.fill(-86);
    media.src=item.src;
    $('#title').textContent=item.name;
    $('#credit').textContent=item.credit;
    $('.artwork').className='artwork '+(current===1?'mist':current>=2?'personal':'');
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
    muted=!value;
    updateVolume();
  }
  function updateVolume(){
    master?.gain.setTargetAtTime(muted?0:+volume.value,context.currentTime,.012);
    $('#mute').classList.toggle('active',muted);
    $('#mute').title=muted?'恢复声音 · M':'静音 · M';
    $('#mute').setAttribute('aria-label',muted?'恢复声音':'静音');
    setBar(volume,muted?0:+volume.value);
  }
  function mute(){
    if(!Number(volume.value))setVolume(.68);
    else {muted=!muted;updateVolume()}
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
      const dot=file.name.lastIndexOf('.');
      tracks.push({name:dot>0?file.name.slice(0,dot):file.name,credit:'本地音乐',src:URL.createObjectURL(file)});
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
  media.onpause=syncPlay;
  media.onended=()=>switchTrack(current+1);
  media.ontimeupdate=media.onloadedmetadata=updateTime;
  media.onseeked=()=>{revision++;updateTime()};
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
    signal.playing=!!active;
    signal.bpm=tracks[current].bpm||0;
    signal.revision=revision;
    signal.position=media.currentTime;
    signal.duration=Number.isFinite(media.duration)?media.duration:0;
    if(active)analyser.getByteFrequencyData(freq);
    let bass=0,mid=0,air=0,flux=0;
    const attack=-Math.expm1(-dt*38),release=-Math.expm1(-dt*7.5);
    for(let i=0;i<64;i++){
      let value=0;
      if(active){
        const stop=Math.min(freq.length,Math.max(axis[i]+1,axis[i+1]));
        for(let j=axis[i];j<stop;j++)value=Math.max(value,freq[j]);
      }
      const gain=clamp((value/255)**1.74*(1+.91*(i/64)**2));
      if(i>=12)flux+=Math.max(0,gain-previousPower[i]);
      previousPower[i]=gain;
      signal.bands[i]+=(gain-signal.bands[i])*(1-Math.exp(-dt*15));
      // 为高频留出可见的动态范围。各频段独立跟踪峰值，持续强音也能显示起伏。
      const treble=clamp((i-31)/32);
      const db=-86+value*67/255;
      const floor=-63-19*treble;
      ceiling[i]=Math.max(db,ceiling[i]-dt*3.1,-27-24*treble);
      const target=clamp(1.12*clamp((db-floor)/(ceiling[i]-floor))**1.32);
      const previous=signal.levels[i];
      signal.levels[i]=Math.max(0,previous+(target-previous)*(target>previous?attack:release));
      if(i<11)bass+=gain;
      else if(i<40)mid+=gain;
      else air+=gain;
    }
    sinceAttack+=dt;
    signal.attack=sinceAttack>.104&&flux>fluxMean*1.84+.23;
    if(signal.attack)sinceAttack=0;
    fluxMean+=(flux-fluxMean)*(1-Math.exp(-dt*4.6));
    bass=clamp(bass*.146);
    mid=clamp(mid*.057);
    air=clamp(air*.122);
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
      ink.fillStyle='#93e3eb';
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
  const dance=new URLSearchParams(location.search).get('dance');
  switchTrack(dance==='modern'||dance==='street'?1:0,false);
  return {scan,toggle,mute,showQueue,capture,move:by=>switchTrack(current+by)};
}
