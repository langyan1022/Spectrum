(() => {
  const get=id=>document.getElementById(id);
  const audio=get('audio'), playButton=get('play'), seek=get('seek'), volume=get('volume'), mute=get('mute');
  const playlist=get('playlist'), trackMenu=get('track-menu'), status=get('status');
  const scope=get('scope'), chart=scope.getContext('2d');
  const scene=createScene(get('stage'),get('galaxy'),get('sky'));
  const tracks=[
    {name:'Tidal Drift', detail:'潮汐漫游 · 内置音轨', demo:0},
    {name:'Dust Echoes', detail:'星尘回声 · 内置音轨', demo:1},
    {name:'Blue Meridian', detail:'蔚蓝子午线 · 内置音轨', demo:2}
  ];
  let current=-1, currentURL='', revision=0, ctx, analyser, gain, fft, bins, lastVolume=.72;
  let noticeTimer, hasPlayed=false, scrubbing=false;
  const bands=new Uint8Array(64), levels=new Float32Array(3);
  const ranges=[[32,180],[180,2300],[2300,14500]];
  const swatches=[...document.querySelectorAll('[data-palette]')];
  const timeText=s=>{const t=Math.max(0,Math.floor(s||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
  const icon=(button,name)=>button.querySelector('use').setAttribute('href','#i-'+name);
  function buttonLabel(button,label,title=label) {button.setAttribute('aria-label',label); button.title=title;}
  function tell(text) {
    window.clearTimeout(noticeTimer); const box=get('notice');
    box.textContent=text; box.hidden=false;
    noticeTimer=setTimeout(()=>{box.hidden=true;},3900);
  }
  function setStatus(label,live=false) {
    status.querySelector('span').textContent=label;
    status.classList.toggle('live',live);
  }
  function transport() {
    const playing=!audio.paused && !audio.ended;
    icon(playButton,playing?'pause':'play'); buttonLabel(playButton,playing?'暂停':'播放',(playing?'暂停':'播放')+'（空格）');
    if (audio.error) setStatus('无法播放');
    else setStatus(playing?'播放中':(hasPlayed?'已暂停':'待播放'),playing);
  }
  function updateVolume() {
    const v=Number(volume.value)/100;
    if (gain) gain.gain.setTargetAtTime(v,ctx.currentTime,.018);
    volume.style.setProperty('--pos',v*100+'%'); volume.setAttribute('aria-valuetext',Math.round(v*100)+'%');
    icon(mute,v?'vol':'mute'); buttonLabel(mute,v?'静音':'取消静音');
  }
  function connect() {
    if (ctx) return;
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    analyser=ctx.createAnalyser(); analyser.fftSize=4096; analyser.smoothingTimeConstant=.60;
    analyser.minDecibels=-85; analyser.maxDecibels=-12;
    gain=ctx.createGain(); gain.gain.value=Number(volume.value)/100;
    ctx.createMediaElementSource(audio).connect(analyser).connect(gain).connect(ctx.destination);
    fft=new Uint8Array(analyser.frequencyBinCount);
    const index=hz=>Math.min(fft.length-1,Math.max(1,Math.round(hz*analyser.fftSize/ctx.sampleRate)));
    bins=Array.from({length:64},(_,i)=>[index(26*(16000/26)**(i/64)),index(26*(16000/26)**((i+1)/64))]);
    ranges.forEach(([lo,hi],i)=>{bandBins[i]=[index(lo),index(hi)];});
  }
  const bandBins=[];
  async function start() {
    const attempt=revision;
    try {
      connect();
      await Promise.all([ctx.resume(),audio.play()]);
    } catch (error) {
      if (attempt!==revision || error.name==='AbortError') return;
      audio.pause();
      if (!audio.error) tell('播放未启动，请再点播放或换一首音频。');
      transport();
    }
  }
  function toggle() { if (audio.paused) start(); else audio.pause(); }
  function progress() {
    const d=Number.isFinite(audio.duration)?audio.duration:0;
    get('duration').textContent=timeText(d);
    seek.disabled=!d;
    if (!scrubbing) {
      const now=audio.currentTime||0;
      seek.value=d?now/d*1000:0;
      get('elapsed').textContent=timeText(now);
      seek.style.setProperty('--pos',Number(seek.value)/10+'%');
      seek.setAttribute('aria-valuetext',timeText(now)+' / '+timeText(d));
    }
  }
  function closePlaylist() {playlist.hidden=true; trackMenu.setAttribute('aria-expanded','false');}
  function listTracks() {
    playlist.replaceChildren(...tracks.map((track,i)=>{
      const button=document.createElement('button');
      button.textContent=track.name; button.setAttribute('aria-current',String(i===current));
      button.addEventListener('click',()=>{choose(i,true); closePlaylist(); trackMenu.focus();});
      return button;
    }));
  }
  function blobFromDemo(index) {
    const raw=atob(demoMP3[index]), bytes=new Uint8Array(raw.length);
    for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    return new Blob([bytes],{type:'audio/mpeg'});
  }
  function choose(index,autoplay) {
    revision++; current=(index+tracks.length)%tracks.length;
    const track=tracks[current], oldURL=currentURL;
    audio.pause(); hasPlayed=false; scrubbing=false; bands.fill(0); levels.fill(0);
    currentURL=URL.createObjectURL(track.file||blobFromDemo(track.demo));
    audio.src=currentURL; audio.load(); if (oldURL) URL.revokeObjectURL(oldURL);
    get('track-title').textContent=track.name; get('track-source').textContent=track.detail;
    document.querySelector('.cover').style.filter='hue-rotate('+[0,55,-36][current%3]+'deg)';
    listTracks(); progress(); transport(); if (autoplay) start();
  }
  function addFiles(files) {
    const additions=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff?|webm)$/i.test(f.name));
    if (!additions.length) {tell('请选择或拖入 MP3、WAV、FLAC 等音频文件。');return;}
    const first=tracks.length;
    for (const file of additions) tracks.push({file,name:file.name.replace(/\.[^.]+$/,'')||file.name,detail:'本地音频'});
    closePlaylist(); choose(first,true);
  }
  get('file').addEventListener('change',e=>{addFiles(e.target.files); e.target.value='';});
  get('import').addEventListener('click',()=>get('file').click());
  let dragDepth=0;
  const shell=document.querySelector('.shell');
  const isFile=e=>e.dataTransfer?.types.includes('Files');
  window.addEventListener('dragenter',e=>{if (isFile(e)) {e.preventDefault();dragDepth++;shell.classList.add('drop');}});
  window.addEventListener('dragover',e=>{if (isFile(e)) e.preventDefault();});
  window.addEventListener('dragleave',e=>{if (isFile(e) && --dragDepth<=0) {dragDepth=0;shell.classList.remove('drop');}});
  window.addEventListener('drop',e=>{if (!isFile(e)) return;e.preventDefault();dragDepth=0;shell.classList.remove('drop');addFiles(e.dataTransfer.files);});
  playButton.addEventListener('click',toggle);
  get('previous').addEventListener('click',()=>choose(current-1,true));
  get('next').addEventListener('click',()=>choose(current+1,true));
  audio.addEventListener('playing',()=>{hasPlayed=true; transport();});
  audio.addEventListener('pause',transport); audio.addEventListener('ended',()=>choose(current+1,true));
  audio.addEventListener('error',()=>{transport();tell('浏览器无法解码这首音频，请换用 MP3、WAV 或其他可播放的文件。');});
  audio.addEventListener('loadedmetadata',progress); audio.addEventListener('durationchange',progress);
  audio.addEventListener('timeupdate',progress);
  seek.addEventListener('pointerdown',()=>{scrubbing=true;});
  const endScrub=()=>{scrubbing=false; progress();};
  window.addEventListener('pointerup',endScrub); seek.addEventListener('pointercancel',endScrub);
  seek.addEventListener('blur',endScrub);
  seek.addEventListener('input',()=>{
    if (!Number.isFinite(audio.duration)) return;
    const t=Number(seek.value)/1000*audio.duration;
    audio.currentTime=t; get('elapsed').textContent=timeText(t);
    seek.style.setProperty('--pos',Number(seek.value)/10+'%'); seek.setAttribute('aria-valuetext',timeText(t)+' / '+timeText(audio.duration));
  });
  volume.addEventListener('input',()=>{if (+volume.value>0) lastVolume=volume.value/100;updateVolume();});
  mute.addEventListener('click',()=>{volume.value=+volume.value?0:lastVolume*100;updateVolume();});
  trackMenu.addEventListener('click',()=>{playlist.hidden=!playlist.hidden;trackMenu.setAttribute('aria-expanded',String(!playlist.hidden));});
  document.addEventListener('click',e=>{if (!playlist.contains(e.target) && !trackMenu.contains(e.target)) closePlaylist();});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !playlist.hidden) {closePlaylist();trackMenu.focus();}
    if (e.code==='Space' && !e.repeat && !e.target.closest('button,input')) {e.preventDefault();toggle();}
  });
  get('reset').addEventListener('click',scene.reset);
  swatches.forEach((button,i)=>button.addEventListener('click',()=>{
    scene.setPalette(i); swatches.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  }));
  const full=get('fullscreen');
  if (!document.fullscreenEnabled) full.hidden=true;
  full.addEventListener('click',async()=>{
    try {if (document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch {tell('当前窗口无法进入全屏。');}
  });
  document.addEventListener('fullscreenchange',()=>{icon(full,document.fullscreenElement?'exit':'full');buttonLabel(full,document.fullscreenElement?'退出全屏':'进入全屏');});
  function sample(playing,dt) {
    if (playing && analyser) {
      analyser.getByteFrequencyData(fft);
      for (let i=0;i<bins.length;i++) {
        const [lo,hi]=bins[i]; let peak=0;
        for (let j=lo;j<=hi;j++) peak=Math.max(peak,fft[j]);
        bands[i]=peak;
      }
      for (let i=0;i<3;i++) {
        const [lo,hi]=bandBins[i]; let squares=0, peak=0;
        for (let j=lo;j<=hi;j++) {squares+=fft[j]*fft[j];peak=Math.max(peak,fft[j]);}
        const rms=Math.sqrt(squares/(hi-lo+1))/255;
        const value=Math.min(1,(.58*rms+.42*peak/255)*[1.05,1.21,1.48][i]);
        levels[i]+=(value-levels[i])*(1-Math.exp(-dt*(value>levels[i]?27:10)));
      }
    } else {
      const decay=Math.exp(-dt*11);
      for (let i=0;i<64;i++) bands[i]=Math.floor(bands[i]*decay);
      for (let i=0;i<3;i++) levels[i]*=decay;
    }
  }
  let chartGradient,chartW=0,chartH=0;
  function drawScope() {
    const width=scope.clientWidth,height=scope.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if (width!==chartW||height!==chartH||scope.width!==Math.round(width*dpr)) {
      chartW=width;chartH=height;scope.width=Math.round(width*dpr);scope.height=Math.round(height*dpr);
      chart.setTransform(dpr,0,0,dpr,0,0); chartGradient=chart.createLinearGradient(0,0,width,0);
      chartGradient.addColorStop(0,'#edc79f');chartGradient.addColorStop(.52,'#dfa2c9');chartGradient.addColorStop(1,'#9eafe9');
    }
    chart.clearRect(0,0,width,height);
    chart.fillStyle=chartGradient;
    for (let i=0;i<64;i++) {
      const value=bands[i]/255, size=1+value**1.32*(height-2), step=width/64;
      chart.globalAlpha=.4+.6*value;chart.fillRect(i*step,height-size,Math.max(1,step-1),size);
    }
    chart.globalAlpha=1;
  }
  let last=-1000;
  function render(now) {
    requestAnimationFrame(render);
    const playing=!audio.paused&&!audio.ended;
    if (document.hidden||now-last<(playing?1000/48:1000/25)-1) return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    sample(playing,dt); scene.draw(dt,bands,levels,playing); drawScope();
  }
  updateVolume();choose(0,false);requestAnimationFrame(render);
})();
