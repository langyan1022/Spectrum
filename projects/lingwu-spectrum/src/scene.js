import {createStage} from './stage.js'
import {analyzeSong,choreography} from './arrangement.js'
import {originalExit} from './passage.js'
import {clips,keys,colors,createDeck,refreshFrame} from './decks.js'
import palace from './palace.png'
import fox from '../media/stage/fox.mp4?url'
import trio from '../media/stage/trio.mp4?url'
import fan from '../media/stage/fan.mp4?url'

const masks=[fox,trio,fan]

// 万象只播放主页面的音乐。三个静音视频提供衣纹、轮廓和粒子运动数据。
export async function createScene(canvas,mode,{track:readTrack,position:readPosition,notify}){
  const image=new Image(),decks=new Map(),loads=new Map(),plans=new WeakMap()
  const downloads=new AbortController()
  image.src=palace
  let song,job,routine,sections,stage,current,disposed=false
  let revision=-1,position=0,origin=0,changed=true,preload
  let waitingSince=0,waitingFor=-1
  async function loadDeck(index){
    let src=masks[index]
    // 完整缓存动作后用本地地址定位。服务器即使不支持 Range，也能准确跳到任意帧。
    if(!src.startsWith('data:')){
      const response=await fetch(src,{signal:downloads.signal,cache:'force-cache'})
      if(!response.ok)throw Error('舞姿下载失败，请刷新页面重试。')
      const data=await response.blob()
      if(disposed)return
      src=URL.createObjectURL(data)
    }
    const item=createDeck(keys[index],src,true)
    item.index=index
    item.video.loop=true
    decks.set(index,item)
    return new Promise((resolve,reject)=>{
      item.video.addEventListener('loadeddata',()=>resolve(item),{once:true})
      item.video.addEventListener('error',()=>reject(Error('无法解码舞姿数据，请使用支持 H.264 的浏览器。')),{once:true})
    })
  }
  function prepare(index){
    if(!loads.has(index)){
      const ready=loadDeck(index)
      loads.set(index,ready)
      ready.catch(error=>{if(!disposed)notify(error.message)})
    }
    return loads.get(index)
  }
  function prepareDances(){
    if(mode!=='auto'||disposed)return
    // 三人舞和白狐引较短，先准备好，避免整支长扇舞阻塞跨段跳转。
    for(const index of [1,0,2])prepare(index)
  }
  function release({video}){
    video.pause()
    if(video.src.startsWith('blob:'))URL.revokeObjectURL(video.src)
    video.removeAttribute('src')
    video.load()
  }
  function dispose(){
    disposed=true
    clearTimeout(preload)
    job?.cancel()
    downloads.abort()
    for(const item of decks.values())release(item)
    decks.clear()
    loads.clear()
  }
  window.addEventListener('pagehide',dispose,{once:true})
  async function setSong(track){
    job?.cancel()
    song=track?.src?track:null
    job=routine=sections=null
    waitingFor=-1
    origin=0
    changed=true
    if(!track?.src)return
    let plan=plans.get(track)
    if(!plan){
      const task=job=analyzeSong({async arrayBuffer(){
        const file=await fetch(track.src)
        if(!file.ok)throw Error('配乐读取失败')
        return file.arrayBuffer()
      }})
      try{
        plan=await task.result
        if(disposed||task!==job)return
        plans.set(track,plan)
      }catch(error){
        if(disposed||task!==job||error.name==='AbortError')return
        notify('这首音乐无法分析，仍可在主题设置中选择舞蹈。')
        return
      }finally{if(job===task)job=null}
    }
    routine=choreography(plan,clips)
    sections=plan.map(({id,start})=>({start,color:colors[id]}))
    changed=true
  }
  function setMode(next){
    mode=next
    waitingFor=-1
    changed=true
    origin=mode==='auto'?0:position
    if(mode!=='auto')prepare(keys.indexOf(mode))
    prepareDances()
  }
  function summon(){stage.burst(.5,.48)}
  if(mode==='auto'){
    prepare(0)
    preload=setTimeout(prepareDances,120)
  }else prepare(keys.indexOf(mode))
  await Promise.all([image.decode(),setSong(readTrack())])
  if(disposed)return
  stage=createStage(canvas,image)
  canvas.addEventListener('click',e=>stage.burst(e.clientX/innerWidth,e.clientY/innerHeight))
  const initial=mode==='auto'?routine?.locate(readPosition(),true).part.id??0:keys.indexOf(mode)
  current=await prepare(initial)
  if(disposed)return

  function play(item,playing,rate){
    const {video}=item
    if(Math.abs(video.playbackRate-rate)>.004)video.playbackRate=rate
    if(!playing){
      if(!video.paused)video.pause()
    }else if(video.paused&&!item.blocked&&!video.error){
      video.play().catch(error=>{
        if(error.name==='AbortError'||disposed||!video.src)return
        item.blocked=true
        notify('请点击画面以恢复舞蹈。')
      })
    }
  }
  canvas.addEventListener('pointerdown',()=>{
    for(const item of decks.values())item.blocked=false
  })
  function show(dt,signal,fade,now){
    play(current,!signal.paused,current.rate||1)
    refreshFrame(current,now)
    stage.draw(current,current.index,signal,dt,fade)
    return current.index
  }
  function render(dt,signal){
    const now=performance.now()
    const track=readTrack()
    if((track?.src?track:null)!==song)setSong(track)
    if(signal.seeking||(mode==='auto'&&!routine)){
      changed=true
      return show(dt,signal,null,now)
    }
    const t=signal.position
    const loop=signal.duration>0&&position>signal.duration-.45&&t<.45
    const jump=!loop&&(changed||revision!==signal.revision)
    changed=false
    revision=signal.revision
    position=t
    if(jump)stage.reset()
    let index,rate=1,fade=0,cursor
    if(mode==='auto'){
      const cue=routine.locate(t,jump)
      index=cue.part.id
      rate=cue.rate
      cursor=cue.cursor
      fade=cue.transition
      if(fade<0){
        const next=routine.plan[cue.number+1]
        if(next&&!(decks.get(next.id)?.video.readyState>=2))fade=0
      }
    }else{
      index=keys.indexOf(mode)
      const clip=clips[index]
      if(t<origin||loop)origin=0
      cursor=(t-origin)%(clip.count/clip.fps)
      fade=originalExit(clip,cursor,false)
    }
    const clip=clips[index]
    const target=Math.min(cursor,(clip.count-1)/clip.fps)
    const item=decks.get(index)
    const entering=current!==item
    const first=entering&&waitingFor!==index
    if(first){waitingSince=now;waitingFor=index}
    if(!item||item.video.readyState<1){
      prepare(index)
      return show(dt,signal,null,now)
    }
    const {video}=item
    const drift=target-video.currentTime
    const distance=Math.abs(drift)
    const precise=jump||signal.paused||first||!item.positioned
    const threshold=precise ? .5/clip.fps : .38
    if(!video.seeking&&distance>threshold&&
      (precise||!item.seekAt||now-item.seekAt>700)){
      item.seekAt=now
      video.currentTime=target
    }
    item.positioned=true
    if(entering&&(video.readyState<2||video.seeking||video.error)){
      return show(dt,signal,null,now)
    }
    if(entering){
      current.video.pause()
      current=item
    }
    waitingFor=-1
    // 小幅误差靠调速消除，不能每帧重发定位请求，否则解码器始终追不上音乐。
    const correction=video.seeking||distance<.045?0:Math.max(-.12,Math.min(.12,drift*.62))
    current.rate=rate+correction
    return show(dt,signal,fade,now)
  }
  return {render,summon,reset:stage.restoreView,setMode,
    get sections(){return mode==='auto'?sections:null},
    get loadingDance(){return waitingFor>=0&&performance.now()-waitingSince>400?waitingFor:-1}
  }
}
