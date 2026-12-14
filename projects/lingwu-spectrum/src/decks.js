import fox from '../media/fox.json'
import trio from '../media/trio.json'
import fan from '../media/fan.json'

export const clips=[fox,trio,fan]
export const keys=['fox','trio','fan']
export const colors=['#ff997d','#7debe4','#d0a0ff']

function urlFor(src){
  if(!src.startsWith('data:'))return src
  const chunks=[]
  for(let i=src.indexOf(',')+1;i<src.length;i+=262144){
    const encoded=src.slice(i,i+262144)
    if(Uint8Array.fromBase64)chunks.push(Uint8Array.fromBase64(encoded))
    else{
      const text=atob(encoded),bytes=new Uint8Array(text.length)
      for(let b=0;b<text.length;b++)bytes[b]=text.charCodeAt(b)
      chunks.push(bytes)
    }
  }
  return URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
}

export function createDeck(id,src,muted=false){
  const clip=clips[keys.indexOf(id)]
  const video=document.createElement('video')
  const item={video,clip,id,frame:0,dirty:true,frameAt:0}
  video.muted=muted
  video.preload='auto'
  video.playsInline=true
  video.onseeked=()=>{
    item.frame=video.currentTime*clip.fps
    item.frameAt=performance.now()
    item.dirty=true
  }
  if(video.requestVideoFrameCallback){
    const frame=(time,meta)=>{
      if(!video.seeking){
        item.frame=Math.round(meta.mediaTime*clip.fps)
        item.frameAt=time
        item.dirty=true
      }
      video.requestVideoFrameCallback(frame)
    }
    video.requestVideoFrameCallback(frame)
  }
  video.src=urlFor(src)
  return item
}

// 有些浏览器会延迟未显示的 video 的帧回调，此时按解码时间更新纹理。
export function refreshFrame(item,now){
  const {video,clip}=item
  if(video.seeking||video.readyState<2)return
  if(video.requestVideoFrameCallback&&now-item.frameAt<150)return
  const frame=Math.floor(video.currentTime*clip.fps)
  if(frame!==item.frame){item.frame=frame;item.dirty=true}
}
