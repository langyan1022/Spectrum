import {createStage} from './stage.js'
import {loadMotions} from './streamers.js'
import {createMeter} from '../../../src/analyser.js'
import {analyzeSong,choreography,keys,colors} from './arrangement.js'
import {originalExit} from './passage.js'
import palace from './palace.png'
import theme from '../media/theme.m4a?url'
const files=import.meta.glob('../media/{fox,trio}.m4a',{eager:true,query:'?url',import:'default'})

const $=selector=>document.querySelector(selector)
const canvas=$('canvas'),seek=$('#seek'),volume=$('#volume'),notice=$('output')
const buttons=[...document.querySelectorAll('nav button[data-id]')]
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const range=input=>input.style.setProperty('--pos',(input.valueAsNumber/Number(input.max)*100)+'%')
const meter=createMeter(),audio=new Audio()
const names=buttons.map(b=>b.lastChild.textContent)
let automatic=false,imported=false,routine,analysisJob,partIndex=-1,transition=0
let themeFile,sourceId=0,objectURL
const plans=new Map()
let index=-1,stage,context,output
let single=false,muted=false,manual=false,hideTimer,messageTimer,shouldPlay=false
let last=performance.now(),preview=0
function message(text,ms=2600){
  clearTimeout(messageTimer)
  notice.hidden=!text
  notice.textContent=text
  if(ms)messageTimer=setTimeout(()=>notice.hidden=true,ms)
}
function icon(id,glyph,label){
  const el=$(id)
  el.querySelector('use').setAttribute('href','#'+glyph)
  el.title=label
  el.setAttribute('aria-label',label)
}
function syncControls(){
  icon('#toggle',shouldPlay?'pause':'play',shouldPlay?'暂停 · 空格':'播放 · 空格')
  wake()
}
function quiet(value){
  document.body.classList.toggle('quiet',value)
}
function wake(){
  if(manual)return
  quiet(false)
  clearTimeout(hideTimer)
  if(shouldPlay)hideTimer=setTimeout(()=>{
    if(!$('footer').matches(':hover')&&!$('header').matches(':hover'))quiet(true)
  },3600)
}
function unhide(){
  manual=false
  wake()
}
function volumeChange(){
  const gain=muted?0:Number(volume.value)
  if(output)output.gain.setTargetAtTime(gain,context.currentTime,.015)
  icon('#volumeBtn',gain?'sound':'mute',gain?'静音 · M':'恢复声音 · M')
  range(volume)
}
function connect(){
  if(!context){
    context=new AudioContext()
    output=context.createGain()
    const analysis=context.createMediaElementSource(audio)
    analysis.connect(output).connect(context.destination)
    meter.attach(context,analysis)
    volumeChange()
  }
  if(context.state==='suspended')context.resume()
}
function fail(error){
  if(error.name==='AbortError')return
  console.error(error)
  message(error.message||'请检查本地媒体文件',0)
  pause()
}
function play(){
  if(index<0)return
  connect()
  shouldPlay=true
  if(routine)audio.play().catch(fail)
  syncControls()
}
function pause(){
  shouldPlay=false
  audio.pause()
  syncControls()
}
function releaseSong(){
  sourceId++
  analysisJob?.cancel()
  analysisJob=null
  routine=null
  audio.pause()
  if(objectURL)URL.revokeObjectURL(objectURL)
  objectURL=null
  imported=false
  meter.reset()
}
function showSource(file){
  $('#load span').textContent=imported?file.name:'导入音乐'
  $('#load').title=imported?'更换配乐 · '+file.name:'选择本地音乐'
  $('#original').hidden=!imported
  $('.credit').hidden=imported
  $('.credit').textContent=automatic?'配乐《紫罗扇》':'原声'
}
function restore(error){
  const resume=shouldPlay
  if(!imported)return fail(error||Error('配乐读取失败'))
  if(automatic)openSong(themeFile,false,resume&&!error)
  else openSong(files['../media/'+keys[index]+'.m4a']||themeFile,false,resume&&!error,index)
  if(error)message('无法读取这首音乐，已恢复原声')
}
function changeSound(file){
  if(!file||index<0)return
  if(!file.type.startsWith('audio/')&&!['m4a','mp3','wav','flac','ogg','aac'].includes(file.name.split('.').pop().toLowerCase())){
    message('请拖入音乐文件')
    return
  }
  openSong(file,true,true)
}
async function openSong(file,local,start,solo=-1){
  pause()
  releaseSong()
  const token=sourceId
  automatic=solo<0
  imported=local
  if(automatic)single=false
  if(typeof file==='string')audio.src=file
  else audio.src=objectURL=URL.createObjectURL(file)
  audio.loop=automatic
  audio.preload='auto'
  showSource(file)
  showMode()
  highlight()
  message('正在聆听旋律…',0)
  if(start)play()
  try{
    let plan=plans.get(file)
    if(!plan){
      const source=typeof file==='string'?await fetch(file):file
      if(token!==sourceId)return
      analysisJob=analyzeSong(source)
      plan=await analysisJob.result
      if(token!==sourceId)return
      analysisJob=null
      if(!local)plans.set(file,plan)
    }
    routine=choreography(plan)
    message('')
    showMode()
    syncDance()
    update()
    if(shouldPlay)play()
  }catch(error){
    if(token===sourceId&&error.name!=='AbortError'){
      console.error(error)
      restore(error)
    }
  }
}
audio.onloadeddata=()=>update()
audio.onended=()=>{
  if(shouldPlay&&!automatic)select(single?index:index+1,true,true)
}
audio.onerror=()=>restore(Error('无法播放这首配乐'))
function update(){
  const total=Number.isFinite(audio.duration)?audio.duration:routine?.duration||1
  seek.max=total
  seek.value=audio.currentTime
  range(seek)
  $('#length').textContent=clock(total)
  $('#at').textContent=clock(audio.currentTime)
  seek.setAttribute('aria-valuetext',clock(audio.currentTime)+' / '+clock(total)+' · '+names[index])
}
function showMode(){
  transition=0
  partIndex=-1
  $('#auto').setAttribute('aria-pressed',String(automatic))
  const label=automatic?'原声连播':single?'单舞循环':'三舞连播'
  $('#mode span').textContent=label
  $('#mode').setAttribute('aria-pressed',String(!automatic&&single))
  $('#mode').title=automatic?'切换到原声连播 · L':'切换播放方式 · L'
  $('#mode').setAttribute('aria-label',$('#mode').title)
  $('#back').title=automatic?'上一乐段 · ←':'上一支舞 · ←'
  $('#ahead').title=automatic?'下一乐段 · →':'下一支舞 · →'
  for(const id of ['#back','#ahead'])$(id).setAttribute('aria-label',$(id).title)
  seek.setAttribute('aria-label','音乐进度')
  $('#phrases').replaceChildren()
  if(automatic&&routine){
    for(const part of routine.plan){
      const tag=document.createElement('i')
      tag.style.flex=String(part.end-part.start)
      tag.style.setProperty('--swatch',colors[part.id])
      $('#phrases').append(tag)
    }
  }
}
function highlight(){
  buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)))
  const hash=automatic?'auto':'solo/'+keys[index]
  if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash)
  document.title=names[index]+' · '+(automatic?'随乐 · ':'')+'流光三叠'
}
function syncDance(){
  if(!routine)return 0
  const {part,number,beat,transition:fade}=routine.locate(audio.currentTime)
  if(!automatic)return beat
  transition=fade
  if(number!==partIndex){
    index=part.id
    partIndex=number
    highlight()
    $('#phrases').childNodes.forEach((el,k)=>el.classList.toggle('active',k===number))
  }
  return beat
}
function automaticMode(){
  if(automatic){shouldPlay?pause():play();return}
  if(!imported){openSong(themeFile,false,true);return}
  single=false
  automatic=true
  audio.loop=true
  showMode()
  syncDance()
  play()
}
function manualDance(n){
  if(automatic){
    automatic=false
    single=true
    showMode()
    select(n,true,true)
  }else select(n)
}
function step(by){
  if(!automatic){select(index+by);return}
  if(!routine)return
  const plan=routine.plan
  const target=plan[(partIndex+by+plan.length)%plan.length]
  jump(target.start+.002)
  if(!shouldPlay)play()
}
function select(n,start=true,restart=false){
  n=(n+keys.length)%keys.length
  if(index===n&&!restart)return shouldPlay?pause():play()
  index=n
  if(imported){
    audio.loop=single
    if(audio.ended)audio.currentTime=0
    highlight()
    if(start)play()
  }else openSong(files['../media/'+keys[n]+'.m4a']||themeFile,false,start,n)
}
function jump(t){
  const target=Math.max(0,Math.min(t,Number(seek.max)))
  audio.currentTime=target
  syncDance()
  stage.reset()
  meter.reset()
  update()
}
function loopMode(){
  if(automatic){
    automatic=false
    single=false
    releaseSong()
    showSource()
    showMode()
    select(0,true,true)
  }else{
    single=!single
    if(imported)audio.loop=single
    showMode()
  }
  message(single?'单舞循环':'三舞连播',1300)
}
function controls(){
  document.querySelectorAll('button[title]').forEach(b=>b.setAttribute('aria-label',b.title))
  buttons.forEach((b,i)=>b.onclick=()=>manualDance(i))
  $('#auto').onclick=automaticMode
  $('#toggle').onclick=()=>shouldPlay?pause():play()
  $('#back').onclick=()=>step(-1)
  $('#ahead').onclick=()=>step(1)
  $('#clean').onclick=()=>{manual=!manual;quiet(manual);if(manual)message('按 H 或轻点画面恢复控件',1600);else wake()}
  $('#bloom').onclick=()=>stage.burst(.5,.48)
  $('#screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  document.onfullscreenchange=()=>icon('#screen',document.fullscreenElement?'exit':'full',document.fullscreenElement?'退出全屏 · F':'全屏 · F')
  $('#mode').onclick=loopMode
  $('#load').onclick=()=>$('#file').click()
  $('#original').onclick=()=>restore()
  $('#file').onchange=e=>{changeSound(e.target.files[0]);e.target.value=''}
  volume.oninput=()=>{muted=false;volumeChange()}
  $('#volumeBtn').onclick=()=>{
    if(!Number(volume.value)){volume.value=.58;muted=false}
    else muted=!muted
    volumeChange()
  }
  seek.oninput=()=>jump(seek.valueAsNumber)
  seek.onpointermove=e=>{
    const p=seek.getBoundingClientRect(),t=Number(seek.max)*Math.max(0,Math.min(1,(e.clientX-p.left)/p.width))
    const id=automatic&&routine?routine.plan.findLast(s=>s.start<=t)?.id:index
    seek.title=clock(t)+' · '+names[id]
  }
  window.ondragover=e=>e.preventDefault()
  window.ondrop=e=>{e.preventDefault();changeSound(e.dataTransfer.files[0])}
  window.onpointermove=wake
  window.onpointerdown=wake
  window.onkeydown=e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow'))return
    if(e.code==='Enter'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
    const action={Space:'toggle',ArrowLeft:'back',ArrowRight:'ahead',KeyL:'mode',KeyM:'volumeBtn',
      KeyF:'screen',KeyH:'clean',Enter:'bloom',KeyO:'load',KeyA:'auto',Digit1:'fox',Digit2:'trio',Digit3:'fan'}[e.code]
    if(!action)return
    e.preventDefault()
    if(e.repeat)return
    wake()
    if(keys.includes(action))buttons[keys.indexOf(action)].click()
    else $('#'+action).click()
  }
  canvas.onclick=e=>{
    if(manual){unhide();return}
    stage.burst(e.clientX/innerWidth,e.clientY/innerHeight)
    if(!shouldPlay)play()
    wake()
  }
}
function render(t){
  const dt=Math.min(.06,Math.max(0,(t-last)*.001))
  last=t
  const beat=syncDance()
  meter.scan(dt,audio,{})
  if(t-preview>80){update();preview=t}
  const flight=automatic?transition:originalExit(audio.duration,audio.currentTime)
  const original=!imported&&(index===2||(!automatic&&!!files['../media/'+keys[index]+'.m4a']))
  const cue={beat,time:audio.currentTime,duration:routine?.duration||0,original,
    part:automatic?routine?.plan[partIndex]:null}
  if(routine||!shouldPlay)stage.draw(index,cue,meter.signal,dt,flight)
  requestAnimationFrame(render)
}
async function init(){
  const image=new Image()
  image.src=palace
  const music=fetch(theme).then(r=>r.blob())
  const [clips,score]=await Promise.all([loadMotions(),music,image.decode()])
  themeFile=score
  stage=createStage(canvas,image,clips)
  controls()
  const solo=keys.findIndex(id=>location.hash==='#solo/'+id)
  single=solo>=0
  index=Math.max(0,solo)
  if(single)select(index,false,true)
  else openSong(themeFile,false,false)
  volumeChange()
  requestAnimationFrame(render)
}
init().catch(fail)
