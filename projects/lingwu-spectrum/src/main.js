import {createStage} from './stage.js'
import {createMeter} from '../../../src/analyser.js'
import {analyzeSong,choreography} from './arrangement.js'
import {clips,keys,colors,createDeck} from './decks.js'
import palace from './palace.png'
import theme from '../media/theme.m4a?url'
const files=import.meta.glob('../media/{fox,trio,fan}.mp4',{eager:true,query:'?url',import:'default'})

const $=selector=>document.querySelector(selector)
const canvas=$('canvas'),seek=$('#seek'),volume=$('#volume'),notice=$('output')
const buttons=[...document.querySelectorAll('nav button[data-id]')]
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const range=input=>input.style.setProperty('--pos',(input.valueAsNumber/Number(input.max)*100)+'%')
const meter=createMeter(),decks=new Map()
const names=buttons.map(b=>b.lastChild.textContent)
let automatic=false,imported=false,routine,analysisJob,partIndex=-1,transition=0
let themeFile,themePlan,sourceId=0
let index=-1,current,stage,audio,context,output,analysis,original,customSource
let single=false,muted=false,manual=false,hideTimer,messageTimer,revision=0,shouldPlay=false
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
    analysis=context.createGain()
    original=context.createGain()
    original.connect(analysis)
    analysis.connect(output).connect(context.destination)
    meter.attach(context,analysis)
    volumeChange()
  }
  if(context.state==='suspended')context.resume()
  if(!current.source){
    current.source=context.createMediaElementSource(current.video)
    current.source.connect(original)
  }
  if(audio&&!customSource){
    customSource=context.createMediaElementSource(audio)
    customSource.connect(analysis)
  }
  original.gain.value=audio?0:1
}
function fail(error){
  if(error.name==='AbortError')return
  console.error(error)
  message(error.message||'请检查本地媒体文件',0)
  pause()
}
function play(){
  if(!current)return
  connect()
  shouldPlay=true
  if(!automatic||routine){
    current.video.play().catch(fail)
    if(audio)playMusic()
  }
  syncControls()
}
function playMusic(){
  const selected=audio
  selected.play().catch(error=>{
    if(audio===selected&&error.name!=='AbortError')restore(error)
  })
}
function pause(){
  shouldPlay=false
  current?.video.pause()
  audio?.pause()
  syncControls()
}
function releaseSong(){
  sourceId++
  analysisJob?.cancel()
  analysisJob=null
  routine=null
  if(audio){
    audio.pause()
    customSource?.disconnect()
    URL.revokeObjectURL(audio.src)
  }
  audio=customSource=null
  imported=false
  if(original)original.gain.value=1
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
  if(automatic&&imported&&!error){
    openSong(themeFile,false,resume)
    return
  }
  releaseSong()
  automatic=false
  current.video.playbackRate=1
  showSource()
  if(error){
    pause()
    message('无法读取这首音乐，已恢复原声')
  }
  showMode()
  highlight()
  update()
  if(!error&&resume)play()
}
function changeSound(file){
  if(!file||!current)return
  if(!file.type.startsWith('audio/')&&!['m4a','mp3','wav','flac','ogg','aac'].includes(file.name.split('.').pop().toLowerCase())){
    message('请拖入音乐文件')
    return
  }
  openSong(file,true,true)
}
async function openSong(file,local,start){
  pause()
  releaseSong()
  const token=sourceId
  automatic=true
  imported=local
  single=false
  audio=new Audio(URL.createObjectURL(file))
  audio.loop=true
  audio.preload='auto'
  showSource(file)
  showMode()
  message('正在聆听旋律…',0)
  if(start)play()
  try{
    let plan=local?null:themePlan
    if(!plan){
      analysisJob=analyzeSong(file)
      plan=await analysisJob.result
      if(token!==sourceId)return
      analysisJob=null
      if(!local)themePlan=plan
    }
    routine=choreography(plan,clips)
    message('')
    if(!automatic)return
    showMode()
    syncDance(true)
    update()
    if(shouldPlay)play()
  }catch(error){
    if(token===sourceId&&error.name!=='AbortError'){
      console.error(error)
      restore(error)
    }
  }
}
function deck(id){
  if(decks.has(id))return decks.get(id)
  const item=createDeck(id,files['../media/'+id+'.mp4']),{video}=item
  video.onloadeddata=()=>{
    if(item===current)update()
    item.dirty=true
  }
  video.onended=()=>{
    if(current!==item||!shouldPlay||automatic)return
    select(single?index:index+1,true,true)
  }
  video.onerror=()=>{if(item===current)fail(Error('舞姿文件读取失败，请使用支持 H.264 的 Chrome 或 Edge。'))}
  decks.set(id,item)
  return item
}
function update(){
  const master=audio||current.video
  const total=Number.isFinite(master.duration)?master.duration:routine?.duration||current.clip.count/current.clip.fps
  seek.max=total
  seek.value=master.currentTime
  range(seek)
  $('#length').textContent=clock(total)
  $('#at').textContent=clock(master.currentTime)
  seek.setAttribute('aria-valuetext',clock(master.currentTime)+' / '+clock(total)+' · '+names[index])
}
function showMode(){
  transition=0
  partIndex=-1
  $('#auto').setAttribute('aria-pressed',String(automatic))
  const label=automatic?'原舞连播':single?'单舞循环':'三舞连播'
  $('#mode span').textContent=label
  $('#mode').setAttribute('aria-pressed',String(!automatic&&single))
  $('#mode').title=automatic?'切换到原舞连播 · L':'切换播放方式 · L'
  $('#mode').setAttribute('aria-label',$('#mode').title)
  $('#back').title=automatic?'上一乐段 · ←':'上一支舞 · ←'
  $('#ahead').title=automatic?'下一乐段 · →':'下一支舞 · →'
  for(const id of ['#back','#ahead'])$(id).setAttribute('aria-label',$(id).title)
  seek.setAttribute('aria-label',audio?'音乐进度':'舞蹈进度')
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
  const hash=automatic?'auto':'solo/'+current.id
  if(location.hash!=='#'+hash)history.replaceState(null,'','#'+hash)
  document.title=names[index]+' · '+(automatic?'随乐 · ':'')+'流光三叠'
}
function prepareNext(){
  const stamp=++revision
  setTimeout(()=>{
    if(stamp!==revision||single)return
    if(automatic&&routine){
      const next=routine.plan[(partIndex+1)%routine.plan.length]
      deck(keys[next.id])
    }else deck(keys[(index+1)%keys.length])
  },750)
}
function syncDance(jump=false){
  if(!routine||!automatic)return
  const {part,number,cursor,rate,transition:fade}=routine.locate(audio.currentTime,jump)
  const entering=number!==partIndex
  transition=fade
  if(entering){
    const next=deck(keys[part.id])
    if(current!==next)current.video.pause()
    current=next
    index=part.id
    partIndex=number
    if(context)connect()
    highlight()
    $('#phrases').childNodes.forEach((el,k)=>el.classList.toggle('active',k===number))
    prepareNext()
  }
  const {video,clip}=current
  const seekTo=Math.max(0,Math.min(cursor,(clip.count-1)/clip.fps))
  if(entering||jump||(!video.seeking&&Math.abs(video.currentTime-seekTo)>.165)){
    if(Math.abs(video.currentTime-seekTo)>.012)video.currentTime=seekTo
    current.frame=Math.floor(seekTo*clip.fps)
    current.dirty=true
  }
  if(video.playbackRate!==rate)video.playbackRate=rate
  if(shouldPlay&&!audio.paused&&audio.readyState>=2){
    if(video.paused&&!video.ended)video.play().catch(fail)
  }else if(!video.paused)video.pause()
}
function automaticMode(){
  if(automatic){shouldPlay?pause():play();return}
  if(!audio){openSong(themeFile,false,true);return}
  single=false
  automatic=true
  showMode()
  syncDance(true)
  play()
}
function manualDance(n){
  if(automatic){
    automatic=false
    single=true
    if(!imported){releaseSong();showSource()}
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
  const next=deck(keys[n])
  current?.video.pause()
  index=n
  current=next
  current.video.playbackRate=1
  if(current.video.currentTime!==0)current.video.currentTime=0
  current.dirty=true
  current.frame=0
  message('')
  highlight()
  update()
  meter.reset()
  if(start)play()
  else syncControls()
  if(!single&&start)prepareNext()
}
function jump(t){
  const video=current.video
  const target=Math.max(0,Math.min(t,Number(seek.max)))
  if(audio){
    audio.currentTime=target
    if(automatic)syncDance(true)
    else video.currentTime=target%(current.clip.count/current.clip.fps)
  }else video.currentTime=target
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
  syncDance()
  const {video,clip}=current
  meter.scan(dt,audio||video,{})
  if(video.readyState>=2&&!video.seeking){
    if(!video.requestVideoFrameCallback){
      const id=Math.floor(video.currentTime*clip.fps)
      if(id!==current.frame){current.frame=id;current.dirty=true}
    }
    if(t-preview>80){update();preview=t}
  }
  stage.draw(current,index,meter.signal,dt,transition)
  requestAnimationFrame(render)
}
async function init(){
  const image=new Image()
  image.src=palace
  const music=fetch(theme).then(r=>r.blob())
  await image.decode()
  themeFile=await music
  stage=createStage(canvas,image)
  controls()
  const solo=keys.findIndex(id=>location.hash==='#solo/'+id)
  single=solo>=0
  select(Math.max(0,solo),false)
  if(single)showMode()
  else openSong(themeFile,false,false)
  volumeChange()
  requestAnimationFrame(render)
}
init().catch(fail)
