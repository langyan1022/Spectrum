import * as T from 'three'
import {circle,hexagrams,lines,numberText} from './changes.js'
import {indexAt} from './orbit.js'

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))

export function interact(canvas,reading,camera,mount,U,summon){
  const target={x:0,y:0,zoom:1}
  const active=new Map()
  const ray=new T.Raycaster(),plane=new T.Plane(),point=new T.Vector3()
  const pointer=new T.Vector2()
  const figure=reading.querySelector('.figure')
  let start,pinch,current,held,tracking
  function show(id){
    if(id===current)return
    current=id
    U.selectId.value.set(-2,-2)
    reading.hidden=id==null
    if(id==null)return
    const group=id>=64
    const item=group?circle[id-64]:hexagrams[id]
    U.selectId.value.set(group?id-64:item.sector,group?-2:id)
    reading.querySelector('small').textContent=group?'先天八卦':'第'+numberText(item.order)+'卦'
    reading.querySelector('strong').textContent=item.full
    reading.querySelector('span').textContent=group?'下卦为'+item.name:'上'+item.upper.name+'　下'+item.lower.name
    figure.classList.toggle('trigram',group)
    figure.replaceChildren(...lines(item.bits,group?3:6).map((yang,row)=>{
      const mark=document.createElement('i')
      mark.className=yang?'yang':'yin'
      mark.style.setProperty('--row',row)
      return mark
    }))
  }
  function clear(){
    held=null
    tracking=null
    show(null)
  }
  function step(sign){
    const group=current>=64
    const total=group?8:64,base=group?64:0
    const index=current==null?(sign>0?0:total-1):(current-base+sign+total)%total
    held=index+base
    show(held)
    summon(.35)
  }
  function reset(){
    clear()
    target.x=target.y=0
    target.zoom=1
  }
  function hit(e){
    if(document.body.classList.contains('clean')||document.body.classList.contains('idle'))return null
    pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
    ray.setFromCamera(pointer,camera)
    plane.setComponents(0,0,1,0).applyMatrix4(mount.matrixWorld)
    if(!ray.ray.intersectPlane(plane,point))return null
    const p=mount.worldToLocal(point)
    const r=Math.hypot(p.x,p.y)
    const split=.746*U.spread.value.x
    if(r>.477*U.spread.value.x&&r<split)
      return 64+indexAt(p.x,p.y,U.guaPose.value,8)
    if(r>=split&&r<1.024*U.spread.value.y)
      return indexAt(p.x,p.y,U.hexPose.value,64)
    return null
  }
  function follow(){
    if(tracking&&held==null&&!active.size){
      mount.updateWorldMatrix(true,false)
      camera.updateMatrixWorld()
      show(hit(tracking))
    }
    if(current==null)return
    const level=current>=64?3*U.octave.value[current-64]:6*U.levels.value[current]
    figure.style.setProperty('--level',level.toFixed(3))
  }
  function setZoom(z){target.zoom=clamp(z,.67,2.39)}
  function distance(){
    const [a,b]=active.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    active.set(e.pointerId,{x:e.clientX,y:e.clientY})
    canvas.setPointerCapture(e.pointerId)
    if(active.size===2)pinch={d:distance(),zoom:target.zoom}
    start={x:e.clientX,y:e.clientY,rx:target.x,ry:target.y,drag:active.size>1,pick:hit(e)}
    tracking=null
  }
  canvas.onpointermove=e=>{
    if(!active.has(e.pointerId)){
      if(e.pointerType==='touch')return
      const hover=hit(e)
      tracking=hover==null?null:{clientX:e.clientX,clientY:e.clientY}
      canvas.style.cursor=hover==null?'grab':'pointer'
      if(held==null)show(hover)
      return
    }
    active.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(active.size>=2){setZoom(pinch.zoom*distance()/pinch.d);return}
    if(pinch)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    start.drag ||= Math.hypot(dx,dy)>5
    if(!start.drag)return
    clear()
    canvas.style.cursor='grabbing'
    target.x=clamp(start.rx+dy*.0048,-1.03,1.03)
    target.y=clamp(start.ry+dx*.0048,-1.12,1.12)
  }
  canvas.onpointerup=e=>{
    if(!active.delete(e.pointerId))return
    if(!pinch&&!start.drag){
      const id=start.pick
      held=id===held?null:id
      show(held)
      summon(id==null?1:.58)
    }
    if(!active.size)pinch=null
    canvas.style.cursor='grab'
  }
  canvas.onpointercancel=e=>{
    active.delete(e.pointerId)
    if(!active.size)pinch=null
  }
  canvas.onpointerleave=()=>{tracking=null;if(held==null)show(null)}
  canvas.ondblclick=reset
  canvas.onwheel=e=>{
    e.preventDefault()
    setZoom(target.zoom*Math.exp(-e.deltaY*.0013))
    tracking=null
    if(held==null)show(null)
  }
  return {reset,target,step,clear,follow}
}
