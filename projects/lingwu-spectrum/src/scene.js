import {createStage} from './stage.js'
import {analyzeSong,choreography} from './arrangement.js'
import {clips,keys,colors,createDeck} from './decks.js'
import palace from './palace.png'
import fox from '../media/stage/fox.mp4?url'
import trio from '../media/stage/trio.mp4?url'
import fan from '../media/stage/fan.mp4?url'

const masks=[fox,trio,fan]

// 万象只播放主页面的音乐。三个静音视频提供衣纹、轮廓和粒子运动数据。
export async function createScene(canvas,mode,{track:readTrack,position:readPosition,notify}){
  const image=new Image(),decks=new Map(),plans=new WeakMap()
  image.src=palace
  let song,job,routine,sections,stage,current,disposed=false
  let revision=-1,position=0,origin=0,part=-1,preload,changed=true
  function deck(index){
    if(!decks.has(index)){
      const item=createDeck(keys[index],masks[index],true)
      item.video.onerror=()=>{if(!disposed)notify('舞姿文件读取失败，请使用支持 H.264 的浏览器。')}
      decks.set(index,item)
    }
    return decks.get(index)
  }
  function dispose(){
    disposed=true
    clearTimeout(preload)
    job?.cancel()
    for(const {video} of decks.values()){
      video.pause()
      if(video.src.startsWith('blob:'))URL.revokeObjectURL(video.src)
      video.removeAttribute('src')
      video.load()
    }
    decks.clear()
  }
  window.addEventListener('pagehide',dispose,{once:true})
  async function setSong(track){
    job?.cancel()
    clearTimeout(preload)
    current?.video.pause()
    song=track?.src?track:null
    job=routine=sections=null
    part=-1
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
    part=-1
    changed=true
    clearTimeout(preload)
    origin=mode==='auto'?0:position
  }
  function summon(){stage.burst(.5,.48)}
  await Promise.all([image.decode(),setSong(readTrack())])
  if(disposed)return
  stage=createStage(canvas,image)
  canvas.addEventListener('click',e=>stage.burst(e.clientX/innerWidth,e.clientY/innerHeight))
  const initial=mode==='auto'?routine?.locate(readPosition(),true).part.id??0:keys.indexOf(mode)
  current=deck(initial)
  if(current.video.readyState<2)await new Promise((resolve,reject)=>{
    current.video.addEventListener('loadeddata',resolve,{once:true})
    current.video.addEventListener('error',()=>reject(Error('无法解码舞姿数据。')),{once:true})
  })

  function render(dt,signal){
    const track=readTrack()
    if((track?.src?track:null)!==song)setSong(track)
    const t=signal.position
    const loop=signal.duration>0&&position>signal.duration-.45&&t<.45
    const jump=changed||(!loop&&revision!==signal.revision)
    revision=signal.revision
    position=t
    if(jump)stage.reset()
    if(mode==='auto'&&!routine){
      stage.draw(current,keys.indexOf(current.id),signal,dt)
      return
    }
    let index,rate=1,fade=0,cursor
    if(mode==='auto'){
      const cue=routine.locate(t,jump)
      index=cue.part.id
      rate=cue.rate
      cursor=cue.cursor
      fade=cue.transition
      if(part!==cue.number){
        part=cue.number
        clearTimeout(preload)
        const next=routine.plan[(part+1)%routine.plan.length].id
        if(next!==index&&!decks.has(next))preload=setTimeout(()=>deck(next),300)
      }
    }else{
      index=keys.indexOf(mode)
      const clip=clips[index]
      if(t<origin||loop)origin=0
      cursor=(t-origin)%(clip.count/clip.fps)
    }
    const item=deck(index),{video,clip}=item
    const entering=current!==item
    if(entering){current.video.pause();current=item}
    const target=Math.min(cursor,(clip.count-1)/clip.fps)
    const delta=Math.abs(video.currentTime-target)
    if((jump||entering||(!video.seeking&&delta>.14))&&delta>.01){
      video.currentTime=target
      item.frame=Math.floor(target*clip.fps)
      item.dirty=true
    }
    if(video.playbackRate!==rate)video.playbackRate=rate
    if(signal.playing&&video.paused&&!video.ended){
      video.play().catch(error=>{
        if(error.name!=='AbortError'&&!disposed)notify('请点击画面以恢复舞蹈。')
      })
    }else if(!signal.playing&&!video.paused)video.pause()
    if(!video.requestVideoFrameCallback){
      const frame=Math.floor(video.currentTime*clip.fps)
      if(item.frame!==frame){item.frame=frame;item.dirty=true}
    }
    changed=false
    stage.draw(item,index,signal,dt,fade)
    return index
  }
  return {render,summon,reset:stage.restoreView,setMode,get sections(){return mode==='auto'?sections:null}}
}
