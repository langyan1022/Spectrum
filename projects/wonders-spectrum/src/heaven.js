import {flyThrough} from './heaven-flight.js'
import {gates} from './heaven-gate.js'
import {palace} from './heaven-palace.js'
import {heavens,gateMist} from './heaven-sky.js'
import {passageWind,starArc,cranes} from './heaven-winds.js'

export function buildWorld(ctx){
  const route=flyThrough(ctx)
  heavens(ctx)
  const group=make=>{
    const base=ctx.scene.children.length
    make(ctx)
    const objects=ctx.scene.children.slice(base)
    return visible=>{for(const obj of objects)obj.visible=visible}
  }
  const gate=group(ctx=>{gates(ctx);passageWind(ctx)})
  const city=group(ctx=>{palace(ctx);starArc(ctx);cranes(ctx)})
  const mist=gateMist(ctx)
  // 首帧一起编译殿宇与回程云雾，并上传粒子。它们在闭门时完全透明，
  // 后续只在镜头经过时绘制，避免在开门的重拍上首次创建 GPU 资源。
  let warmup=true
  return {timeline:true,trigger:route.trigger,frame(s,a,dt){
    const visible=route.frame(s,a,dt)
    gate(warmup||visible.gate)
    city(warmup||visible.city)
    mist.visible=warmup||ctx.u.curtain.value>.001
    warmup=false
  }}
}
