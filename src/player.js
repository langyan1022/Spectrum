import {themes,coverFor} from './catalog.js'
import {audioPlayer,paintRange,label} from './audio.js'
import {createMeter} from './analyser.js'
import {createStage} from './stage.js'

const $=s=>document.querySelector(s)
const body=document.body,settings=$('#settings'),queue=$('#queue'),gallery=$('#gallery')
const message=$('#message'),loading=$('#loading')
const meter=createMeter()
const modes=new Map()
let idle=false,clean=false,timeout,notice,touched=false,desired
function notify(text){
  clearTimeout(notice)
  message.textContent=text
  message.hidden=false
  notice=setTimeout(()=>message.hidden=true,4100)
}
const audio=audioPlayer(meter,notify,closePanels)
const stage=createStage({mount:$('#stage'),meter,hooks:{
  ready:onReady,clean:()=>clean,idle:()=>idle,events:{
    keydown:shortcut,pointermove:wake,pointerdown:outside,
    dragover:e=>e.preventDefault(),drop
  },
  calls:audio.updateCalls,silence:audio.stopCalls,track:audio.track,position:()=>meter.signal.position,notify,
  error(text){
    loading.hidden=true
    desired=stage.active?.theme
    if(desired)$('#themeName').textContent=desired.name
    notify(text)
  }
}})

function updateQuiet(){
  body.classList.toggle('quiet',clean||idle)
  for(const panel of document.querySelectorAll('.hud'))panel.inert=clean||idle
  $('#show').hidden=!clean
  stage.active?.quiet(clean,idle)
}
function wake(){
  if(idle){idle=false;updateQuiet()}
  if(clean)body.classList.add('wake')
  clearTimeout(timeout)
  timeout=setTimeout(()=>{
    body.classList.remove('wake')
    if(!clean&&document.fullscreenElement&&queue.hidden&&settings.hidden&&!gallery.open){idle=true;updateQuiet()}
  },3000)
}
function hide(value){
  clean=value
  closePanels()
  updateQuiet()
}
function closePanels(){
  settings.hidden=queue.hidden=true
  if(gallery.open)gallery.close()
  for(const el of document.querySelectorAll('[aria-expanded]'))el.setAttribute('aria-expanded','false')
  wake()
}
function openPanel(panel){
  const opened=panel===gallery?gallery.open:!panel.hidden
  closePanels()
  if(opened)return
  if(clean)hide(false)
  if(panel===gallery){
    gallery.showModal()
    $('#cards [aria-current=true]')?.scrollIntoView({block:'nearest'})
  }else{
    panel.hidden=false
    if(panel===queue)$('#songs [aria-current=true]')?.scrollIntoView({block:'nearest'})
  }
  for(const el of document.querySelectorAll('[aria-controls='+panel.id+']'))el.setAttribute('aria-expanded','true')
}
function outside(e){
  wake()
  if(!e.target.closest('.menu,[aria-controls],dialog'))closePanels()
}
function drop(e){
  e.preventDefault()
  audio.importFiles(e.dataTransfer.files,stage.active?.theme.id||'galaxy')
}
function updateAction(){
  const active=stage.active
  if(!active)return
  const text=active.actionLabel()
  const name=$('#perform span')
  if(name.textContent!==text)name.textContent=text
  $('#perform').title=text+' · 回车'
  $('#perform').setAttribute('aria-label',text)
  $('#circle').textContent=active.orbiting()?'停止环绕':'自动环绕'
}
function action(){
  if(stage.active?.theme.id==='tides'){
    const {theme,mode}=stage.active
    const keys=Object.keys(theme.modes)
    select(theme,keys[(keys.indexOf(mode)+1)%keys.length])
    return
  }
  stage.active?.action()
  updateAction()
}
function reset(){stage.active?.scene.reset();updateAction()}
function configure({theme,mode,scene}){
  const adjustable=!!scene.adjust
  $('#sensitivity').hidden=$('#motionLine').hidden=!adjustable
  $('#motionLine').firstChild.textContent=scene.speedControl?'运动速度':'旋转速度'
  for(const input of [$('#response'),$('#rotation')]){
    paintRange(input)
    if(adjustable)scene.adjust(input.id,Number(input.value))
    input.oninput=()=>{paintRange(input);scene.adjust(input.id,Number(input.value))}
  }
  audio.selectEffect(theme.id)
  $('#circle').hidden=theme.kind!=='infinity'
  $('#optionTitle').textContent=theme.name
  $('#modes').replaceChildren(...Object.entries(theme.modes||{}).map(([id,name])=>{
    const button=document.createElement('button')
    button.textContent=name
    button.setAttribute('aria-pressed',String(id===mode))
    button.dataset.mode=id
    button.onclick=()=>{if(mode!==id)select(theme,id)}
    return button
  }))
  const track=mode==='modern'||mode==='street'?'pulse':theme.track
  $('#matching').textContent='播放《'+audio.find(track).name+'》'
  $('#matching').onclick=()=>{audio.choose(track);closePanels()}
  updateAction()
}
function onReady(active){
  const {theme,mode}=active
  if(!selectedThemes().includes(theme))filter('all')
  body.dataset.theme=theme.id
  body.dataset.collection=theme.collection||''
  body.dataset.mode=mode
  loading.hidden=true
  modes.set(theme.id,mode)
  for(const button of $('#cards').children)button.setAttribute('aria-current',String(theme.id===button.dataset.theme))
  configure(active)
  $('#perform').disabled=$('#tune').disabled=false
  document.title=theme.name+' · 万象声境'
  const key=theme.id+(mode?'/'+mode:'')
  history.replaceState(null,'','#'+key)
}
function select(theme,choice){
  const mode=Object.hasOwn(theme.modes||{},choice)?choice:modes.get(theme.id)||Object.keys(theme.modes||{})[0]||''
  closePanels()
  if(stage.active?.theme===theme&&stage.active.mode===mode&&desired===theme&&loading.hidden)return
  if(stage.active?.theme===theme&&desired===theme&&loading.hidden&&
    (stage.active.scene.setMode||stage.active.scene.setPalette)){
    if(stage.active.scene.setMode)stage.active.scene.setMode(mode)
    else stage.active.scene.setPalette(Object.keys(theme.modes).indexOf(mode))
    stage.active.mode=mode
    onReady(stage.active)
    return
  }
  desired=theme
  $('#themeName').textContent=theme.name
  $('#tune').disabled=$('#perform').disabled=true
  loading.textContent='正在展开'+theme.name
  loading.hidden=false
  if(!touched)audio.choose(mode==='modern'||mode==='street'?'pulse':theme.track,false)
  stage.show(theme,mode)
}
function navigate(){
  const [id,mode]=location.hash.slice(1).split('/')
  const theme=themes.find(t=>t.id===id)||themes[0]
  if(theme.collection==='expedition')filter(theme.collection)
  select(theme,mode)
}
function step(by){
  const group=selectedThemes()
  const items=group.includes(desired)?group:themes
  select(items[(items.indexOf(desired)+items.length+by)%items.length])
}
function shortcut(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return
  wake()
  if(gallery.open){
    if(e.code==='KeyT'||e.key==='Escape'){e.preventDefault();closePanels()}
    return
  }
  if(e.target.matches('input')&&e.key.startsWith('Arrow'))return
  if(e.key==='Enter'&&e.target.matches('button'))return
  const key={
    Space:audio.toggle,KeyM:audio.mute,KeyH:()=>hide(!clean),KeyF:()=>$('#full').click(),
    KeyT:()=>openPanel(gallery),KeyL:()=>openPanel(queue),KeyR:reset,Enter:action,
    KeyG:()=>{if(stage.active?.theme.id==='dragon')action()},
    KeyO:()=>{if(stage.active?.theme.kind==='infinity')$('#circle').click()},
    ArrowLeft:()=>audio.move(-1),ArrowRight:()=>audio.move(1),BracketLeft:()=>step(-1),BracketRight:()=>step(1),
    ArrowUp:()=>stage.active?.scene.step?.(1),ArrowDown:()=>stage.active?.scene.step?.(-1),
    Escape:()=>{closePanels();stage.active?.scene.clear?.();if(clean)hide(false)}
  }[e.code]
  if(key){e.preventDefault();e.stopPropagation();if(!e.repeat)key()}
}
for(const theme of themes){
  const card=document.createElement('button')
  card.dataset.theme=theme.id
  card.style.backgroundImage='url("'+coverFor(theme.id)+'")'
  card.innerHTML='<span></span><svg><use href="#i-check"/></svg>'
  const caption=card.querySelector('span')
  if(theme.collection==='expedition'&&theme.name.includes(' · ')){
    const [name,line]=theme.name.split(' · ')
    const subtitle=document.createElement('small')
    subtitle.textContent=line
    caption.append(name,subtitle)
    card.setAttribute('aria-label',theme.name)
    card.classList.add('chapter')
  }else caption.textContent=theme.name
  card.onclick=()=>{select(theme);document.activeElement.blur()}
  $('#cards').append(card)
}
function selectedThemes(){
  const group=gallery.dataset.group
  return group==='all'?themes:themes.filter(theme=>theme.collection===group)
}
const filters=document.querySelectorAll('#filters button')
function filter(group){
  gallery.dataset.group=group
  const ids=new Set(selectedThemes().map(theme=>theme.id))
  for(const card of $('#cards').children)card.hidden=!ids.has(card.dataset.theme)
  for(const button of filters)button.setAttribute('aria-pressed',String(group===button.dataset.group))
  gallery.scrollTop=0
}
for(const button of filters){
  const group=button.dataset.group
  button.querySelector('small').textContent=themes.filter(t=>group==='all'||t.collection===group).length
  button.onclick=()=>filter(group)
}
filter('all')
gallery.onclick=e=>{
  if(e.target!==gallery)return
  const rect=gallery.getBoundingClientRect()
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closePanels()
}
$('#themes').onclick=()=>openPanel(gallery)
$('#tune').onclick=()=>openPanel(settings)
$('#track').onclick=$('#list').onclick=()=>openPanel(queue)
for(const btn of document.querySelectorAll('[data-close]'))btn.onclick=closePanels
$('#earlier').onclick=()=>step(-1)
$('#later').onclick=()=>step(1)
$('#reset').onclick=()=>{reset();closePanels()}
$('#perform').onclick=action
$('#circle').onclick=()=>{stage.active.orbit();updateAction()}
$('#hide').onclick=()=>hide(true)
$('#show').onclick=()=>hide(false)
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange',()=>{
  wake()
  const full=!!document.fullscreenElement
  label($('#full'),full?'退出全屏':'全屏',full?'exit':'full','F')
})
$('audio').addEventListener('play',()=>touched=true)
$('audio').addEventListener('seeking',()=>touched=true)
window.addEventListener('hashchange',navigate)
window.addEventListener('pointerdown',outside)
window.addEventListener('pointermove',wake)
window.addEventListener('keydown',shortcut)
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',drop)
let last=performance.now(),paint=0
function animate(now){
  const dt=Math.min(.078,Math.max(.001,(now-last)*.001))
  last=now
  audio.scan(dt)
  const genre=stage.draw(dt)
  if(now-paint>40){
    paint=now
    const active=stage.active
    const dance=active?.theme.labels?.[genre]
    const prefix=active?.theme.id==='lingwu'?(active.mode==='auto'?'随乐 · ':'舞姿 · '):''
    audio.render(dance&&prefix+dance,active?.scene.sections)
    if(active&&$('#perform span').textContent!==active.actionLabel())updateAction()
  }
  requestAnimationFrame(animate)
}
navigate()
requestAnimationFrame(animate)
