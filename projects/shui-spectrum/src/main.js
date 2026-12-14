import {createScene} from './scene.js';
import {createPlayer} from './audio.js';

const $=selector=>document.querySelector(selector);
const body=document.body, hud=$('.interface');
let scene,notification,timeout;
function notify(text,delay=3600){
  clearTimeout(notification);
  $('#message').hidden=false;
  $('#message').textContent=text;
  if(delay)notification=setTimeout(()=>$('#message').hidden=true,delay);
}
const player=createPlayer(notify);
function wake(){
  body.classList.remove('idle');
  body.classList.add('awake');
  clearTimeout(timeout);
  timeout=setTimeout(()=>{
    body.classList.remove('awake');
    if(document.fullscreenElement&&$('#playlist').hidden&&!body.classList.contains('clean')){
      body.classList.add('idle');
    }
  },3000);
}
function hide(value=!body.classList.contains('clean')){
  wake();
  player.showQueue(false);
  body.classList.toggle('clean',value);
  hud.inert=value;
  if(value)body.classList.remove('awake');
}
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(()=>hide(true));
}
if(!document.fullscreenEnabled)$('#full').hidden=true;
$('#hide').onclick=()=>hide(true);
$('#show').onclick=()=>hide(false);
$('#full').onclick=fullscreen;
document.addEventListener('fullscreenchange',()=>{
  wake();
  const active=!!document.fullscreenElement;
  $('#full').classList.toggle('active',active);
  $('#full').title=active?'退出全屏 · F':'全屏 · F';
  $('#full').setAttribute('aria-label',active?'退出全屏':'全屏');
});
document.addEventListener('pointermove',wake);
document.addEventListener('pointerdown',wake);
hud.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('.transport button'))$('#realm').focus({preventScroll:true});
});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  wake();
  if(e.target.matches('input')&&e.key.startsWith('Arrow'))return;
  if(e.key==='Enter'&&e.target.matches('button'))return;
  const action={
    Space:player.toggle,KeyM:player.mute,KeyH:()=>hide(),KeyF:()=>$('#full').click(),
    ArrowLeft:()=>player.move(-1),ArrowRight:()=>player.move(1),
    KeyR:()=>scene?.reset(),Enter:()=>scene?.cross(),Escape:()=>hide(false)
  }[e.code];
  if(action){e.preventDefault();if(!e.repeat)action()}
});
async function run(){
  const stage=$('#realm');
  stage.capturePerformance=(fps=60)=>player.capture(stage,fps);
  scene=await createScene(stage);
  const detail=$('#credit');
  const labels=['水袖回旋','旋裳逐流','交叉踏浪','摇肩律动','双扇逐波','回身漾水','凌空点水',
    '科目三 · 连舞','侧步变向','街舞律动'];
  let last=performance.now();
  function frame(now){
    const dt=Math.min(.078,Math.max(.001,(now-last)*.001));
    last=now;
    const audio=player.scan(dt);
    const genre=scene.render(dt,audio);
    if(audio.playing||audio.bpm){
      const name=labels[genre]+(audio.bpm?' · '+audio.bpm+' BPM':' · 本地音乐');
      if(detail.textContent!==name)detail.textContent=name;
    }
    requestAnimationFrame(frame);
  }
  frame(last);
  body.classList.add('ready');
}
$('#realm').addEventListener('webglcontextlost',()=>notify('图形设备已断开，请重新加载页面。',0));
run().catch(error=>{notify(error.message,0);throw error});
