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
  const item={video,clip,id,frame:0,dirty:true}
  video.muted=muted
  video.preload='auto'
  video.playsInline=true
  video.onseeked=()=>{
    item.frame=video.currentTime*clip.fps
    item.dirty=true
  }
  if(video.requestVideoFrameCallback){
    const frame=(time,meta)=>{
      item.frame=Math.round(meta.mediaTime*clip.fps)
      item.dirty=true
      video.requestVideoFrameCallback(frame)
    }
    video.requestVideoFrameCallback(frame)
  }
  video.src=urlFor(src)
  return item
}
