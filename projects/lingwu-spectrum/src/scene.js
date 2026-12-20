import {createStage} from './stage.js'
import {loadMotions} from './streamers.js'
import {analyzeSong,choreography,keys,colors} from './arrangement.js'
import palace from './palace.png'

// 万象的音轨是唯一时钟。只缓存乐段和拍点，舞者在每个画面重新生成。
export async function createScene(canvas,mode,{track:readTrack,notify}){
  const image=new Image(),plans=new WeakMap()
  image.src=palace
  let song,job,routine,sections,revision=-1,disposed=false
  window.addEventListener('pagehide',()=>{
    disposed=true
    job?.cancel()
  },{once:true})

  async function setSong(track){
    job?.cancel()
    song=track?.src?track:null
    job=routine=sections=null
    if(!song)return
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
        if(!disposed&&task===job&&error.name!=='AbortError')notify('无法分析这首音乐，可在主题设置中选择舞蹈。')
        return
      }finally{if(job===task)job=null}
    }
    routine=choreography(plan)
    sections=plan.map(({id,start})=>({start,color:colors[id]}))
  }
  const [clips]=await Promise.all([loadMotions(),image.decode(),setSong(readTrack())])
  if(disposed)return
  const stage=createStage(canvas,image,clips)
  canvas.addEventListener('click',e=>stage.burst(e.clientX/innerWidth,e.clientY/innerHeight))
  function render(dt,signal){
    const track=readTrack()
    if((track?.src?track:null)!==song)setSong(track)
    if(revision!==signal.revision)stage.reset()
    revision=signal.revision
    const cue=routine?.locate(signal.position)
    const index=mode==='auto'?(cue?.part.id??0):keys.indexOf(mode)
    const timing={time:signal.position,beat:cue?.beat??signal.position*1.7,duration:routine?.duration||0,
      part:mode==='auto'?cue?.part:null,original:index===2&&track?.id==='violetFan'}
    stage.draw(index,timing,signal,dt,mode==='auto'?cue?.transition||0:0)
    return index
  }
  return {render,summon:()=>stage.burst(.5,.48),reset:stage.restoreView,
    setMode(next){mode=next},
    get sections(){return mode==='auto'?sections:null}
  }
}
