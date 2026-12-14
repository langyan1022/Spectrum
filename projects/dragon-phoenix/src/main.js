import {createScene} from './scene.js';
import {createPlayer} from './audio.js';

const $=selector=>document.querySelector(selector);
const body=document.body, hud=$('.interface');
const tabs=[...document.querySelectorAll('[data-mode]')];
let scene,notification,timeout;
function notify(text,delay=3600){
  clearTimeout(notification);
  $('#message').hidden=false;
  $('#message').textContent=text;
  if(delay)notification=setTimeout(()=>$('#message').hidden=true,delay);
}
const player=createPlayer(notify);
function mode(){
  const index=tabs.findIndex(b=>b.dataset.mode===location.hash.slice(1));
  return index<0?1:index;
}
function select(){
  const index=mode();
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(index===i)));
  scene?.select(index);
}
tabs.forEach(b=>b.onclick=()=>{
  if(location.hash==='#'+b.dataset.mode)scene?.reset();
  else location.hash=b.dataset.mode;
});
window.addEventListener('hashchange',select);
select();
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
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  wake();
  if(e.target.matches('input')&&e.key.startsWith('Arrow'))return;
  const action={
    Space:player.toggle,KeyM:player.mute,KeyH:()=>hide(),KeyF:()=>$('#full').click(),
    Digit1:()=>tabs[0].click(),Digit2:()=>tabs[1].click(),Digit3:()=>tabs[2].click(),
    ArrowLeft:()=>player.move(-1),ArrowRight:()=>player.move(1),
    KeyR:()=>scene?.reset(),KeyG:()=>scene?.summon(),Escape:()=>hide(false)
  }[e.code];
  if(action){e.preventDefault();if(!e.repeat)action()}
});
async function run(){
  const stage=$('#realm');
  stage.capturePerformance=(fps=60)=>player.capture(stage,fps);
  scene=await createScene(stage,mode(),player.updateCalls);
  select();
  let last=performance.now();
  function frame(now){
    const dt=Math.min(.078,Math.max(.001,(now-last)*.001));
    last=now;
    scene.render(dt,player.scan(dt));
    requestAnimationFrame(frame);
  }
  frame(last);
  body.classList.add('ready');
}
$('#realm').addEventListener('webglcontextlost',()=>notify('图形设备已断开，请重新加载页面。',0));
run().catch(error=>{notify(error.message,0);throw error});
