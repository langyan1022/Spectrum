import {createCalls} from '../projects/dragon-phoenix/src/calls.js'
import {tracks,coverFor} from './catalog.js'
import {crescendos} from './crescendos.js'
import {createWind} from '../projects/wonders-spectrum/src/wind.js'

const $=s=>document.querySelector(s)
const timecode=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export function paintRange(el,value=+el.value){
  el.style.setProperty('--value',100*(value-Number(el.min))/(Number(el.max)-Number(el.min))+'%')
}
export function label(el,name,icon,key){
  el.title=name+(key?' · '+key:'')
  el.setAttribute('aria-label',name)
  el.querySelector('use').setAttribute('href','#i-'+icon)
}

function timeline(){
  const peaks=$('#peaks'),ink=peaks.getContext('2d')
  const timeline=$('.timeline'),seek=$('#seek'),now=$('#now'),total=$('#total')
  let wave,sequence=0,last=-1,lastSections
  async function read(track){
    const job=++sequence
    wave=null
    last=-1
    if(track.size>48*1024*1024)return
    const file=await fetch(track.src)
    if(!file.ok)throw Error('无法读取音频波形')
    const data=await file.arrayBuffer()
    if(job!==sequence)return
    const ctx=new OfflineAudioContext(1,1,16000)
    const buffer=await ctx.decodeAudioData(data)
    if(job!==sequence)return
    const samples=buffer.getChannelData(0),length=1800
    if(!track.crescendos){
      track.accents=[]
      track.crescendos=crescendos(samples,buffer.sampleRate,track.accents)
    }
    const stride=Math.max(1,Math.floor(samples.length/length))
    wave=new Float32Array(length)
    let top=0
    for(let i=0;i<length;i++){
      const end=Math.min(samples.length,(i+1)*stride)
      let sum=0
      for(let j=i*stride;j<end;j++)sum+=samples[j]**2
      wave[i]=Math.sqrt(sum/stride)
      top=Math.max(top,wave[i])
    }
    if(top>0)for(let i=0;i<length;i++)wave[i]=(wave[i]/top)**.72
    last=-1
  }
  function render(media,sections,preview){
    const duration=Number.isFinite(media.duration)?media.duration:0
    const position=preview??media.currentTime
    const at=duration?position/duration:0
    const w=peaks.clientWidth*2,h=peaks.clientHeight*2
    if(!w||!h)return
    const current=timecode(position),end=timecode(duration)
    if(now.textContent!==current)now.textContent=current
    if(total.textContent!==end)total.textContent=end
    const x=Math.round(at*w)
    if(last===x&&lastSections===sections&&peaks.width===w&&peaks.height===h)return
    lastSections=sections
    last=x
    if(peaks.width!==w||peaks.height!==h){peaks.width=w;peaks.height=h}
    seek.value=at*10000
    seek.setAttribute('aria-valuetext',current+' / '+end)
    timeline.style.setProperty('--progress',100*at+'%')
    ink.clearRect(0,0,w,h)
    const step=w>1500?8:7
    let part=0
    for(let i=0;i<w;i+=step){
      let value=0
      if(wave){
        for(let j=Math.floor(i/w*wave.length);j<Math.min(wave.length,(i+step)/w*wave.length);j++)value=Math.max(value,wave[j])
      }
      const size=Math.max(3,Math.round(h*.9*value))
      while(sections?.[part+1]&&sections[part+1].start<=i/w*duration)part++
      const color=sections?.[part]?.color
      ink.fillStyle=color?color+(i<x?'ff':'aa'):i<x?'#ffe0a9':'rgba(226,234,255,.51)'
      ink.fillRect(i,(h-size)/2,3.5,size)
    }
    if(sections&&duration)for(const section of sections){
      if(!section.start)continue
      ink.fillStyle=section.color
      ink.fillRect(Math.round(section.start/duration*w)-1,0,2,h)
    }
  }
  return {read,render}
}

export function audioPlayer(meter,notify,close){
  const media=$('audio'),songs=tracks(),volume=$('#volume'),voice=$('#voice')
  const files=$('#files'),seek=$('#seek'),view=timeline(),equalizer=$('#equalizer').getContext('2d')
  let current,context,output,muted=false,calls,wind,effect,loading
  const effects=new Map([['dragon',{name:'龙吟凤鸣',level:+voice.value}],['herd',{name:'掠风声',level:.38}]])
  function selectEffect(id){
    effect=effects.get(id)
    $('#voiceLine').hidden=!effect
    if(!effect)return
    $('#voiceLine').firstChild.textContent=effect.name
    voice.value=effect.level
    paintRange(voice)
    if(id==='dragon')calls?.volume()
    else wind?.volume()
  }
  function stopCalls(){calls?.stop();wind?.stop()}
  const song=()=>songs[current]
  function syncVolume(){
    const value=muted?0:Number(volume.value)
    output?.gain.setTargetAtTime(value,context.currentTime,.012)
    paintRange(volume,value)
    label($('#mute'),value?'静音':'恢复声音',value?'vol':'mute','M')
  }
  function graph(){
    if(!context){
      context=new AudioContext()
      const source=context.createMediaElementSource(media)
      output=context.createGain()
      source.connect(output).connect(context.destination)
      meter.attach(context,source)
      syncVolume()
    }
    if(context.state==='suspended')context.resume()
  }
  function play(){
    graph()
    media.play().catch(e=>{if(e.name!=='AbortError')notify('无法播放，请选择浏览器支持的音乐文件。')})
  }
  function toggle(){
    if(loading){loading.start=!loading.start;if(loading.start)graph();syncPlay();return}
    media.paused?play():media.pause()
  }
  function mute(){
    if(+volume.value===0){volume.value=.64;muted=false}
    else muted=!muted
    syncVolume()
  }
  function renderList(){
    $('#songs').replaceChildren(...songs.map((track,i)=>{
      const row=document.createElement('button'),cover=new Image()
      const name=document.createElement('span'),detail=document.createElement('small')
      cover.src=coverFor(track.theme)
      cover.alt=''
      name.textContent=track.name
      detail.textContent=track.bpm?track.bpm+' BPM':track.id?'原声':'本地音乐'
      row.setAttribute('aria-current',String(current===i))
      row.append(cover,name,detail)
      row.onclick=()=>{select(i);close()}
      return row
    }))
  }
  function info(dance){
    const track=song()
    const name=(dance||track.credit)+(track.bpm?' · '+track.bpm+' BPM':'')
    if($('#detail').textContent!==name)$('#detail').textContent=name
  }
  let preview,seekTimer
  function finishSeek(){
    clearTimeout(seekTimer)
    if(preview==null)return
    media.currentTime=preview
    preview=undefined
  }
  async function select(index,start=true){
    clearTimeout(seekTimer)
    preview=undefined
    current=(index+songs.length)%songs.length
    const track=song()
    loading=null
    stopCalls()
    meter.reset()
    $('#song').textContent=track.name
    $('#cover').src=coverFor(track.theme)
    info()
    renderList()
    if(!track.src){
      const request=loading={start}
      if(start)graph()
      media.pause()
      media.removeAttribute('src')
      media.load()
      syncPlay()
      try{
        track.pending??=track.load()
        track.src=await track.pending
      }catch(error){
        if(loading===request){loading=null;syncPlay();notify(error.message)}
        return
      }finally{track.pending=null}
      if(loading!==request)return
      start=request.start
      loading=null
    }
    media.src=track.src
    if(start)play()
    view.read(track).catch(()=>{if(track===song())notify('无法读取波形，仍可使用进度条。')})
    view.render(media)
  }
  function choose(id,start=true){
    const index=songs.findIndex(item=>item.id===id)
    if(index>=0)select(index,start)
  }
  function importFiles(items,theme){
    const index=songs.length
    for(const file of items){
      const ext=file.name.split('.').pop().toLowerCase()
      if(!file.type.startsWith('audio/')&&!['mp3','wav','flac','ogg','m4a','aac','opus','webm'].includes(ext))continue
      const dot=file.name.lastIndexOf('.')
      songs.push({src:URL.createObjectURL(file),name:dot>0?file.name.slice(0,dot):file.name,credit:'本地音乐',size:file.size,theme})
    }
    if(index===songs.length)return notify('请选择音频文件。')
    select(index)
    close()
  }
  const move=by=>select(current+by)
  const syncPlay=()=>{
    const playing=loading?loading.start:!media.paused
    label($('#play'),playing?'暂停':'播放',playing?'pause':'play','空格')
  }
  media.onplay=syncPlay
  media.onpause=()=>{stopCalls();syncPlay()}
  media.onended=()=>move(1)
  media.onseeked=()=>{stopCalls();meter.reset()}
  media.onerror=()=>notify('此音频无法解码，请更换文件。')
  $('#play').onclick=toggle
  $('#prev').onclick=()=>move(-1)
  $('#next').onclick=()=>move(1)
  $('#repeat').onclick=()=>{
    media.loop=!media.loop
    $('#repeat').setAttribute('aria-pressed',String(media.loop))
    $('#repeat').title=media.loop?'取消单曲循环':'单曲循环'
  }
  $('#mute').onclick=mute
  volume.oninput=()=>{muted=false;syncVolume()}
  voice.oninput=()=>{
    effect.level=+voice.value;paintRange(voice)
    if(effect===effects.get('herd'))wind?.volume()
    else calls?.volume()
  }
  paintRange(voice)
  syncVolume()
  // 拖动时先移动波形上的指针，松开或短暂停留再定位音频和舞姿。
  seek.oninput=()=>{
    if(!Number.isFinite(media.duration))return
    preview=media.duration*Number(seek.value)/10000
    clearTimeout(seekTimer)
    seekTimer=setTimeout(finishSeek,100)
  }
  seek.onchange=finishSeek
  $('#add').onclick=$('#import').onclick=()=>files.click()
  files.onchange=()=>{importFiles(files.files,document.body.dataset.theme||'galaxy');files.value=''}
  function updateCalls(view){
    if(!context)return
    if(view.kind==='herd'){
      if(media.paused||+voice.value===0)return
      wind??=createWind(context,output,voice)
      wind.pass(view)
      return
    }
    if(!calls)calls=createCalls(context,output,media,voice,notify)
    calls.update(view,meter.signal,song().id==='thunder'?0:song().id==='mist'?1:2)
  }
  function render(dance,sections){
    view.render(media,sections,preview)
    info(dance)
    equalizer.clearRect(0,0,56,36)
    equalizer.fillStyle='#ffe0a9'
    if(!media.paused)for(let i=0;i<7;i++)equalizer.fillRect(i*8,35,4,-Math.max(3,34*meter.signal.levels[3+7*i]))
  }
  return {choose,move,mute,render,importFiles,updateCalls,toggle,selectEffect,stopCalls,
    scan:dt=>meter.scan(dt,media,song()),track:song,find:id=>songs.find(t=>t.id===id)}
}
