import {createScene} from './scene.js';
import {createPlayer} from './audio.js';
import {realms,realmIndex} from './catalog.js';

const $=selector=>document.querySelector(selector);
const body=document.body, hud=$('.interface');
let scene,notification,timeout;
function notify(text,delay=3600){
  clearTimeout(notification);
  $('#message').hidden=false;
  $('#message').textContent=text;
  if(delay)notification=setTimeout(()=>$('#message').hidden=true,delay);
}
let current=realmIndex(location);
const player=createPlayer(notify,current);
const tabs=realms.map((theme,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<svg aria-hidden="true"><use href="#'+theme.id+'"/></svg>'+theme.label;
  button.title=theme.title+' · '+(i+1);
  button.setAttribute('aria-label',theme.title);
  button.onclick=()=>{choose(i);$('#realm').focus({preventScroll:true})};
  $('nav').append(button);
  return button;
});
function choose(i){
  const theme=realms[i];
  if(i!==current){
    current=i;
    player.preview(i);
    scene?.select(i);
    if(location.protocol!=='file:')history.replaceState(null,'','#'+theme.id);
  }
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
  $('h1 b').textContent=theme.title;
  $('h1 span').textContent=theme.seal;
  document.title=theme.title+' · 四境天音';
  body.style.setProperty('--gold',theme.color);
  $('#realm').setAttribute('aria-label',theme.title+'。点击画面或按回车触发'+theme.action+'，拖动旋转，滚轮缩放，双击复位。');
}
choose(current);
window.onhashchange=()=>choose(realmIndex(location));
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
  if(['1','2','3','4'].includes(e.key)){
    choose(Number(e.key)-1);
    if(body.classList.contains('clean'))body.classList.remove('awake');
    return;
  }
  if(e.key==='Escape'&&!$('#playlist').hidden){player.showQueue(false);return}
  const action={
    Space:player.toggle,KeyM:player.mute,KeyH:()=>hide(),KeyF:()=>$('#full').click(),
    ArrowLeft:()=>player.move(-1),ArrowRight:()=>player.move(1),
    KeyR:()=>scene?.reset(),Enter:()=>scene?.cross(),Escape:()=>hide(false)
  }[e.code];
  if(action){e.preventDefault();if(!e.repeat)action()}
  if(body.classList.contains('clean'))body.classList.remove('awake');
});
async function run(){
  const stage=$('#realm');
  stage.capturePerformance=(fps=60)=>player.capture(stage,fps);
  scene=await createScene(stage);
  scene.select(current);
  let last=performance.now();
  function frame(now){
    const dt=Math.min(.078,Math.max(.001,(now-last)*.001));
    last=now;
    const audio=player.scan(dt);
    scene.render(dt,audio);
    requestAnimationFrame(frame);
  }
  frame(last);
  body.classList.add('ready');
}
$('#realm').addEventListener('webglcontextlost',()=>notify('图形设备已断开，请重新加载页面。',0));
run().catch(error=>{notify(error.message,0);throw error});
