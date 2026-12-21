const galaxyFiles=['particles','dynamics','renderer','cpu','camera']
const tidesFiles=['filament-field','ejecta','galactic-motion','sharp-render','scene-control']
let spiritURL
function particleScript(){
  const embedded=__SPIRIT_BASE64__
  if(!embedded)return '<script src="assets/spirits.js"></script>'
  if(!spiritURL){
    const bytes=Uint8Array.from(atob(embedded),c=>c.charCodeAt(0))
    spiritURL=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  }
  return '<script src="'+spiritURL+'"></script>'
}

// 每次切换都单独管理这个场景的画布、事件和解压线程。音乐由主页面持续播放。
function createFrame(theme){
  const frame=document.createElement('iframe')
  frame.title=theme.name
  frame.tabIndex=-1
  const files=theme.id==='galaxy'?galaxyFiles.map(id=>'galaxy/'+id)
    :theme.id==='tides'?['tides',...tidesFiles.map(id=>'tides/'+id)]:[theme.kind||theme.id]
  const scripts=theme.kind==='spirits'?particleScript():files.map(id=>'<script src="assets/'+id+'.js"></script>').join('')
  frame.srcdoc='<!doctype html><html lang="zh" data-mode="'+theme.id+'">'+
    '<meta charset="utf-8"><link rel="stylesheet" href="assets/frame.css"><body>'+
    '<main><canvas tabindex="0" aria-label="'+theme.name+'"></canvas></main>'+
    '<button id="fly" hidden><span></span></button><button id="orbit" hidden></button>'+
    '<div id="notice" hidden></div><section id="reading" hidden><small></small><div class="figure"></div><strong></strong><span></span></section>'+
    scripts+'</body></html>'
  return frame
}

async function prepare(frame,theme,mode,updateCalls,hooks){
  const win=frame.contentWindow,doc=win.document
  const $=s=>doc.querySelector(s)
  const canvas=$('canvas'),root=$('main'),orbit=$('#orbit'),fly=$('#fly')
  const make=win.createScene||win.SpectrumScene?.createScene
  if(!make)throw Error('场景文件无法加载，请检查 assets 目录。')
  let scene,action,draw
  if(theme.id==='galaxy'||theme.id==='tides'){
    let sky
    if(theme.id==='tides'){
      sky=doc.createElement('canvas')
      sky.id='sky'
      root.append(sky)
    }
    scene=make(root,canvas,sky)
    scene.setPalette(Object.keys(theme.modes).indexOf(mode))
    action=()=>fly.click()
    draw=(dt,signal,raw)=>scene.draw(dt,raw.bands,raw.levels,signal.playing)
  }else if(theme.kind==='infinity'){
    scene=make(root,canvas,orbit,mode)
    if(!$('#notice').hidden)throw Error($('#notice').textContent)
    scene.adjust('classic',mode==='classic')
    scene.adjust('center',mode)
    action=()=>mode==='binary'||mode==='taiji'?scene.pulse():orbit.click()
    draw=(dt,signal,raw)=>scene.draw(dt,raw.bands,raw.levels,signal.playing,raw.strike)
  }else{
    if(theme.id==='dragon')scene=await make(canvas,['dragon','duet','phoenix'].indexOf(mode),updateCalls)
    else if(theme.id==='herd')scene=await make(canvas,updateCalls)
    else if(theme.id==='taiji')scene=await make(canvas,$('#reading'))
    else if(theme.id==='lingwu')scene=await make(canvas,mode,hooks)
    else if(theme.id==='shui'||theme.id==='yue')scene=await make(canvas,mode)
    else scene=await make(canvas)
    if(theme.kind==='siyu')scene.select(theme.index)
    draw=(dt,signal)=>scene.render(dt,signal)
    action=scene.summon||scene.cross
  }
  return {
    theme,mode,frame,scene,draw,action,orbit:()=>orbit.click(),
    orbiting:()=>orbit.getAttribute('aria-pressed')==='true',
    actionLabel(){
      if(theme.id==='galaxy'&&fly.getAttribute('aria-pressed')==='true')return '退出穿行'
      if(theme.kind==='infinity'&&!['binary','taiji'].includes(mode))return this.orbiting()?'停止环绕':'环绕'
      return scene.actionName||theme.action
    },
    quiet(hidden,idle){
      doc.body.classList.toggle('clean',hidden)
      doc.body.classList.toggle('idle',idle)
      if(hidden||idle)scene.clear?.()
    }
  }
}

function release(frame){
  if(!frame.isConnected)return
  const canvas=frame.contentDocument.querySelector('canvas')
  const gl=canvas&&(canvas.getContext('webgl2')||canvas.getContext('webgl'))
  frame.remove()
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
}

export function createStage({mount,meter,hooks}){
  let active,pending,sequence=0
  const retiring=new Set()
  function retire(){
    for(const frame of retiring)release(frame)
    retiring.clear()
  }
  async function show(theme,mode){
    const transaction=++sequence
    retire()
    pending?.remove()
    const frame=createFrame(theme)
    pending=frame
    const loaded=new Promise(resolve=>frame.onload=resolve)
    mount.append(frame)
    const win=frame.contentWindow
    win.addEventListener('error',e=>{
      if(transaction===sequence)hooks.error(e.message)
    })
    try{
      await loaded
      if(transaction!==sequence)return
      for(const [name,handler] of Object.entries(hooks.events))win.addEventListener(name,handler,true)
      const next=await prepare(frame,theme,mode,view=>{
        if(active?.frame===frame)hooks.calls(view)
      },hooks)
      if(transaction!==sequence)return
      next.quiet(hooks.clean(),hooks.idle())
      next.draw(.016,meter.signal,meter.raw)
      const previous=active
      active=next
      pending=null
      if(previous){
        hooks.silence()
        previous.frame.style.pointerEvents='none'
        retiring.add(previous.frame)
        setTimeout(()=>{
          if(retiring.delete(previous.frame))release(previous.frame)
        },400)
      }
      frame.classList.add('live')
      frame.contentDocument.querySelector('canvas').addEventListener('webglcontextlost',()=>{
        if(active?.frame===frame&&theme.id!=='galaxy')hooks.error('图形设备已断开，请重新选择主题。')
      })
      hooks.ready(next)
    }catch(error){
      if(transaction!==sequence)return
      pending=null
      release(frame)
      hooks.error(error.message)
      throw error
    }
  }
  function draw(dt){
    if(!active)return
    return active.draw(dt,meter.signal,meter.raw)
  }
  return {show,draw,get active(){return active}}
}
