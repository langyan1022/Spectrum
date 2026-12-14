import './style.css';
import layout from './shell.html?raw';
import { createScene } from './scene.js';
import { createRhythmMeter } from './rhythm.js';
import { createTimeline, paintAlbum } from './waveform.js';
import tide from './audio/track0.mp3?inline';
import synapse from './audio/track1.mp3?inline';
import afterglow from './audio/track2.mp3?inline';

(() => {
  document.body.innerHTML = layout;
  const get = (id) => document.querySelector('#' + id);
  const audio = get('audio'),
    playButton = get('play'),
    seek = get('seek'),
    volume = get('volume'),
    mute = get('mute');
  const playlist = get('playlist'),
    trackMenu = get('track-menu'),
    status = get('status');
  const scope = get('scope'),
    chart = scope.getContext('2d');
  const demoMP3 = [synapse, afterglow, tide];
  const queue = get('queue'),
    settings = get('settings'),
    tune = get('tune'),
    tracksBox = get('tracks');
  const timeline = createTimeline(get('waveform'), seek);
  const scene = createScene(get('stage'), get('infinity'), get('orbit'));
  const tracks = [
    { name: 'Synapse', detail: '突触 · 内置音轨', demo: 0 },
    { name: 'Afterglow', detail: '余辉 · 内置音轨', demo: 1 },
    { name: 'Tidal Drift', detail: '潮汐漫游 · 内置音轨', demo: 2 },
  ];
  let current = -1,
    currentURL = '',
    revision = 0,
    ctx,
    analyser,
    rhythm,
    gain,
    fft,
    bins,
    lastVolume = 0.72;
  let noticeTimer,
    hasPlayed = false,
    scrubbing = false;
  const bands = new Uint8Array(64),
    levels = new Float32Array(3);
  const ranges = [
    [32, 180],
    [180, 2300],
    [2300, 14500],
  ];
  const modes = [...document.querySelectorAll('button[data-mode]')];
  const versions = [...document.querySelectorAll('[data-render]')];
  const centers = [...document.querySelectorAll('button[data-center]')];
  const centerButton = get('center');
  const timeText = (s) => {
    const t = Math.max(0, Math.floor(s || 0));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  };
  const icon = (button, name) => button.querySelector('use').setAttribute('href', '#i-' + name);
  function buttonLabel(button, label, title = label) {
    button.setAttribute('aria-label', label);
    button.title = title;
  }
  function tell(text) {
    window.clearTimeout(noticeTimer);
    const box = get('notice');
    box.textContent = text;
    box.hidden = false;
    noticeTimer = setTimeout(() => {
      box.hidden = true;
    }, 3900);
  }
  function setStatus(label, live = false) {
    status.textContent = label;
    status.classList.toggle('live', live);
  }
  function transport() {
    const playing = !audio.paused && !audio.ended;
    icon(playButton, playing ? 'pause' : 'play');
    buttonLabel(playButton, playing ? '暂停' : '播放', (playing ? '暂停' : '播放') + '（空格）');
    if (audio.error) setStatus('无法播放');
    else setStatus(playing ? '播放中' : hasPlayed ? '已暂停' : '待播放', playing);
  }
  function updateVolume() {
    const v = Number(volume.value) / 100;
    if (gain) gain.gain.setTargetAtTime(v, ctx.currentTime, 0.018);
    volume.style.setProperty('--pos', v * 100 + '%');
    volume.setAttribute('aria-valuetext', Math.round(v * 100) + '%');
    icon(mute, v ? 'vol' : 'mute');
    buttonLabel(mute, v ? '静音' : '取消静音');
  }
  function connect() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.6;
    analyser.minDecibels = -85;
    analyser.maxDecibels = -12;
    gain = ctx.createGain();
    gain.gain.value = Number(volume.value) / 100;
    ctx.createMediaElementSource(audio).connect(analyser).connect(gain).connect(ctx.destination);
    rhythm = createRhythmMeter(ctx,analyser);
    fft = new Uint8Array(analyser.frequencyBinCount);
    const index = (hz) =>
      Math.min(fft.length - 1, Math.max(1, Math.round((hz * analyser.fftSize) / ctx.sampleRate)));
    bins = Array.from({ length: 64 }, (_, i) => [
      index(26 * (16000 / 26) ** (i / 64)),
      index(26 * (16000 / 26) ** ((i + 1) / 64)),
    ]);
    ranges.forEach(([lo, hi], i) => {
      bandBins[i] = [index(lo), index(hi)];
    });
  }
  const bandBins = [];
  async function start() {
    const attempt = revision;
    try {
      connect();
      await Promise.all([ctx.resume(), audio.play()]);
    } catch (error) {
      if (attempt !== revision || error.name === 'AbortError') return;
      audio.pause();
      if (!audio.error) tell('播放未启动，请再点播放或换一首音频。');
      transport();
    }
  }
  function toggle() {
    if (audio.paused) start();
    else audio.pause();
  }
  function progress() {
    const d = Number.isFinite(audio.duration) ? audio.duration : 0;
    get('duration').textContent = timeText(d);
    seek.disabled = !d;
    if (!scrubbing) {
      const now = audio.currentTime || 0;
      seek.value = d ? (now / d) * 1000 : 0;
      get('elapsed').textContent = timeText(now);
      timeline.progress(Number(seek.value) / 1000);
      seek.setAttribute('aria-valuetext', timeText(now) + ' / ' + timeText(d));
    }
  }
  function closePlaylist() {
    playlist.hidden = true;
    for (const opener of [queue, trackMenu]) opener.setAttribute('aria-expanded', 'false');
  }
  function togglePlaylist() {
    if (!playlist.hidden) {
      closePlaylist();
      return;
    }
    closeSettings();
    playlist.hidden = false;
    for (const opener of [queue, trackMenu]) opener.setAttribute('aria-expanded', 'true');
    tracksBox.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  }
  function closeSettings() {
    settings.hidden = true;
    tune.setAttribute('aria-expanded', 'false');
  }
  function listTracks() {
    tracksBox.replaceChildren(
      ...tracks.map((track, i) => {
        const button = document.createElement('button');
        const title = document.createElement('span');
        title.textContent = track.name;
        button.append(title);
        button.setAttribute('aria-current', String(i === current));
        button.addEventListener('click', () => {
          choose(i, true);
          closePlaylist();
          trackMenu.focus();
        });
        return button;
      })
    );
  }
  function blobFromDemo(index) {
    const raw = atob(demoMP3[index].split(',')[1]),
      bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new Blob([bytes], { type: 'audio/mpeg' });
  }
  function choose(index, autoplay) {
    revision++;
    current = (index + tracks.length) % tracks.length;
    const track = tracks[current],
      oldURL = currentURL;
    audio.pause();
    hasPlayed = false;
    scrubbing = false;
    bands.fill(0);
    levels.fill(0);
    const source = track.file || blobFromDemo(track.demo);
    currentURL = URL.createObjectURL(source);
    timeline.load(source, track);
    audio.src = currentURL;
    audio.load();
    if (oldURL) URL.revokeObjectURL(oldURL);
    get('track-title').textContent = track.name;
    get('track-source').textContent = track.detail;
    paintAlbum(get('album'), current);
    listTracks();
    progress();
    transport();
    if (autoplay) start();
  }
  function addFiles(files) {
    const additions = Array.from(files).filter(
      (f) => f.type.startsWith('audio/') || /\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff?|webm)$/i.test(f.name)
    );
    if (!additions.length) {
      tell('请选择或拖入 MP3、WAV、FLAC 等音频文件。');
      return;
    }
    const first = tracks.length;
    for (const file of additions)
      tracks.push({ file, name: file.name.replace(/\.[^.]+$/, '') || file.name, detail: '本地音频' });
    closePlaylist();
    closeSettings();
    choose(first, true);
  }
  get('file').addEventListener('change', (e) => {
    addFiles(e.target.files);
    e.target.value = '';
  });
  get('import').addEventListener('click', () => get('file').click());
  let dragDepth = 0;
  const shell = document.querySelector('.shell');
  const isFile = (e) => e.dataTransfer?.types.includes('Files');
  window.addEventListener('dragenter', (e) => {
    if (isFile(e)) {
      e.preventDefault();
      dragDepth++;
      shell.classList.add('drop');
    }
  });
  window.addEventListener('dragover', (e) => {
    if (isFile(e)) e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    if (isFile(e) && --dragDepth <= 0) {
      dragDepth = 0;
      shell.classList.remove('drop');
    }
  });
  window.addEventListener('drop', (e) => {
    if (!isFile(e)) return;
    e.preventDefault();
    dragDepth = 0;
    shell.classList.remove('drop');
    addFiles(e.dataTransfer.files);
  });
  playButton.addEventListener('click', toggle);
  get('previous').addEventListener('click', () => choose(current - 1, true));
  get('next').addEventListener('click', () => choose(current + 1, true));
  audio.addEventListener('playing', () => {
    hasPlayed = true;
    transport();
  });
  audio.addEventListener('pause', transport);
  audio.addEventListener('ended', () => choose(current + 1, true));
  audio.addEventListener('error', () => {
    transport();
    tell('浏览器无法解码这首音频，请换用 MP3、WAV 或其他可播放的文件。');
  });
  audio.addEventListener('loadedmetadata', progress);
  audio.addEventListener('durationchange', progress);
  audio.addEventListener('timeupdate', progress);
  seek.addEventListener('pointerdown', () => {
    scrubbing = true;
  });
  const endScrub = () => {
    if (scrubbing) {
      scrubbing = false;
      progress();
    }
  };
  window.addEventListener('pointerup', endScrub);
  seek.addEventListener('pointercancel', endScrub);
  seek.addEventListener('blur', endScrub);
  seek.addEventListener('input', () => {
    if (!Number.isFinite(audio.duration)) return;
    const t = (Number(seek.value) / 1000) * audio.duration;
    audio.currentTime = t;
    get('elapsed').textContent = timeText(t);
    timeline.progress(Number(seek.value) / 1000);
    seek.setAttribute('aria-valuetext', timeText(t) + ' / ' + timeText(audio.duration));
  });
  volume.addEventListener('input', () => {
    if (+volume.value > 0) lastVolume = volume.value / 100;
    updateVolume();
  });
  mute.addEventListener('click', () => {
    volume.value = +volume.value ? 0 : lastVolume * 100;
    updateVolume();
  });
  trackMenu.addEventListener('click', togglePlaylist);
  queue.addEventListener('click', togglePlaylist);
  tune.addEventListener('click', () => {
    if (!settings.hidden) {
      closeSettings();
      return;
    }
    closePlaylist();
    settings.hidden = false;
    tune.setAttribute('aria-expanded', 'true');
  });
  document.querySelectorAll('[data-close]').forEach((button) =>
    button.addEventListener('click', () => {
      const opener = playlist.hidden ? tune : queue;
      closePlaylist();
      closeSettings();
      opener.focus();
    })
  );
  document.addEventListener('pointerdown', (e) => {
    const target = e.target;
    if (!playlist.contains(target) && !trackMenu.contains(target) && !queue.contains(target)) closePlaylist();
    if (!settings.contains(target) && !tune.contains(target)) closeSettings();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!playlist.hidden) {
        closePlaylist();
        queue.focus();
      }
      if (!settings.hidden) {
        closeSettings();
        tune.focus();
      }
    }
    if (e.code === 'Space' && !e.repeat && !e.target.closest('button,input')) {
      e.preventDefault();
      toggle();
    }
  });
  for (const slider of [get('response'), get('rotation')]) {
    function adjust() {
      slider.style.setProperty('--pos', (Number(slider.value) / Number(slider.max)) * 100 + '%');
      slider.nextElementSibling.textContent = slider.value + '%';
      scene.adjust(slider.id, Number(slider.value) / 100);
    }
    slider.addEventListener('input', adjust);
    adjust();
  }
  get('reset').addEventListener('click', () => {
    scene.reset();
    closeSettings();
  });
  function showMode(mode) {
    document.documentElement.dataset.mode = mode;
    document.title = mode === 'aura' ? 'Infinity · 灵气' : 'Infinity · 光束';
    modes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    scene.adjust('aura', Number(mode === 'aura'));
    timeline.tint(mode);
  }
  for (const b of modes) b.addEventListener('click', () => showMode(b.dataset.mode));
  showMode(document.documentElement.dataset.mode);
  for (const b of versions) b.addEventListener('click', () => {
    const classic = b.dataset.render === 'classic';
    scene.adjust('classic', classic);
    document.querySelector('.center-group').hidden = classic;
    centerButton.hidden = classic;
    document.querySelector('.brand .divider').hidden = classic;
    versions.forEach(el => el.setAttribute('aria-pressed', String(b === el)));
  });
  let centerIndex = 0;
  function showCenter(index) {
    centerIndex = index;
    const choice = centers[index];
    scene.adjust('center', choice.dataset.center);
    centerButton.querySelector('span').textContent = choice.textContent;
    centerButton.setAttribute('aria-label', '切换中心造型，当前为' + choice.textContent);
    centerButton.title = '切换为' + centers[(index+1)%centers.length].textContent + '（C）';
    centers.forEach((b,i) => b.setAttribute('aria-pressed', String(i===index)));
  }
  function syncCenter() {
    const index = centers.findIndex(b => b.dataset.center === location.hash.slice(1));
    if (index >= 0 && centerButton.hidden) versions[0].click();
    showCenter(Math.max(0,index));
  }
  function chooseCenter(i) {
    showCenter(i);
    const link = new URL(location.href);
    link.hash = centers[i].dataset.center;
    history.replaceState(null, '', link);
  }
  centers.forEach((b,i) => b.addEventListener('click', () => chooseCenter(i)));
  centerButton.addEventListener('click', () => chooseCenter((centerIndex+1)%centers.length));
  window.addEventListener('hashchange',syncCenter);
  syncCenter();
  document.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target.closest('input')) return;
    if (e.code === 'Digit1') showMode('beam');
    if (e.code === 'Digit2') showMode('aura');
    if (e.code === 'KeyO') get('orbit').click();
    if (e.code === 'KeyC' && !centerButton.hidden) centerButton.click();
    if (e.code === 'KeyF' && !full.hidden) full.click();
  });
  const full = get('fullscreen');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      tell('当前窗口无法进入全屏。');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    icon(full, document.fullscreenElement ? 'exit' : 'full');
    buttonLabel(full, document.fullscreenElement ? '退出全屏' : '进入全屏');
  });
  function sample(playing, dt) {
    if (playing && analyser) {
      analyser.getByteFrequencyData(fft);
      for (let i = 0; i < bins.length; i++) {
        const [lo, hi] = bins[i];
        let peak = 0;
        for (let j = lo; j <= hi; j++) peak = Math.max(peak, fft[j]);
        bands[i] = peak;
      }
      for (let i = 0; i < 3; i++) {
        const [lo, hi] = bandBins[i];
        let squares = 0,
          peak = 0;
        for (let j = lo; j <= hi; j++) {
          squares += fft[j] * fft[j];
          peak = Math.max(peak, fft[j]);
        }
        const rms = Math.sqrt(squares / (hi - lo + 1)) / 255;
        const value = Math.min(1, (0.58 * rms + (0.42 * peak) / 255) * [1.05, 1.21, 1.48][i]);
        levels[i] += (value - levels[i]) * (1 - Math.exp(-dt * (value > levels[i] ? 27 : 10)));
      }
    } else {
      const decay = Math.exp(-dt * 11);
      for (let i = 0; i < 64; i++) bands[i] = Math.floor(bands[i] * decay);
      for (let i = 0; i < 3; i++) levels[i] *= decay;
    }
  }
  let hideTimer;
  function reveal() {
    shell.classList.remove('immersed');
    clearTimeout(hideTimer);
    if (document.fullscreenElement)
      hideTimer = setTimeout(() => {
        if (playlist.hidden && settings.hidden && !audio.paused && !scrubbing)
          shell.classList.add('immersed');
      }, 3100);
  }
  for (const event of ['fullscreenchange', 'pointermove', 'pointerdown', 'pointerup', 'keydown'])
    document.addEventListener(event, reveal);
  audio.addEventListener('playing', reveal);
  audio.addEventListener('pause', reveal);
  function drawScope() {
    const w = scope.clientWidth,
      h = scope.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (scope.width !== Math.round(w * dpr) || scope.height !== Math.round(h * dpr)) {
      scope.width = Math.round(w * dpr);
      scope.height = Math.round(h * dpr);
      chart.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    chart.clearRect(0, 0, w, h);
    const gap = w / 7;
    for (let i = 0; i < 7; i++) {
      let peak = 0;
      for (let j = 0; j < 9; j++) peak = Math.max(peak, bands[9 * i + j]);
      const value = audio.paused ? [0.24, 0.54, 0.91, 0.43, 0.75, 0.48, 0.24][i] : 0.14 + (0.85 * peak) / 255;
      const height = Math.max(2, value * h);
      chart.fillStyle = document.documentElement.dataset.mode === 'beam' ? '#82dfff' : '#ffcd87';
      chart.fillRect(i * gap, (h - height) * 0.5, gap * 0.54, height);
    }
  }
  let last = -1000;
  function render(now) {
    requestAnimationFrame(render);
    const playing = !audio.paused && !audio.ended;
    if (document.hidden || now - last < (playing ? 15.7 : 30)) return;
    const dt = Math.max(0.001, Math.min(0.1, (now - last) / 1000));
    last = now;
    sample(playing, dt);
    scene.draw(dt, bands, levels, playing, playing && rhythm ? rhythm.read(dt) : 0);
    drawScope();
  }
  updateVolume();
  choose(document.documentElement.dataset.mode === 'aura' ? 1 : 0, false);
  requestAnimationFrame(render);
})();
