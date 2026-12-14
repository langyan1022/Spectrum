import * as T from 'three'
import {circle} from './changes.js'

const tau=2*Math.PI

// 在高分辨率透明纹理上绘制刻度和云纹，透视缩小时使用 mipmap。
export function engraving(kind){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const c=canvas.getContext('2d')
  c.translate(1024,1024)
  c.scale(960,960)
  c.strokeStyle=c.fillStyle='white'
  const stroke=(width,a)=>{
    c.lineWidth=width/960
    c.globalAlpha=a
    c.stroke()
  }
  const arc=(r,w,a,from=0,to=tau)=>{
    c.beginPath()
    c.arc(0,0,r,from,to)
    stroke(w,a)
  }
  const line=(x,y,u,v,w,a)=>{
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    stroke(w,a)
  }
  const dot=(x,y,r,a)=>{
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.globalAlpha=a
    c.fill()
  }
  const diamond=(x,y,w,h,a)=>{
    c.beginPath()
    c.moveTo(x-w,y)
    c.lineTo(x,y+h)
    c.lineTo(x+w,y)
    c.lineTo(x,y-h)
    c.closePath()
    stroke(1.7,a)
  }
  function repeat(n,offset,draw){
    for(let i=0;i<n;i++){
      c.save()
      c.rotate(tau*(i+offset)/n)
      draw(i)
      c.restore()
    }
  }
  function cloud(x,y,s){
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(.034,0,.031,-.031,.063,-.031)
    c.bezierCurveTo(.095,-.031,.084,.005,.064,-.002)
    c.bezierCurveTo(.047,-.009,.066,-.026,.071,-.016)
    c.moveTo(.01,.008)
    c.bezierCurveTo(.066,-.002,.067,.044,.135,.001)
    c.bezierCurveTo(.12,.004,.111,-.012,.093,-.002)
    c.moveTo(.06,.009)
    c.bezierCurveTo(.098,.028,.145,.025,.16,-.022)
    stroke(1.85/s,.66)
    c.restore()
  }
  if(kind==='text'){
    c.globalAlpha=1
    c.textAlign='center'
    c.textBaseline='middle'
    repeat(8,0,i=>{
      c.translate(0,-.555)
      c.rotate(-i*tau/8)
      c.scale(1/960,1/960)
      c.font='83px STXingkai, 华文行楷, STKaiti, KaiTi, serif'
      c.fillText(circle[i].name,0,3)
    })
  }else if(kind==='inner'){
    arc(.481,1.3,.48)
    arc(.491,2,.78)
    arc(.507,1.15,.46)
    arc(.727,1.3,.52)
    arc(.743,2.5,.88)
    arc(.752,1,.39)
    repeat(128,0,i=>line(0,-.493,0,i%4===0?-.506:-.5,1.9,.49))
    repeat(8,.5,()=>{
      line(0,-.509,0,-.57,1.45,.7)
      line(0,-.655,0,-.72,1.45,.84)
      diamond(0,-.61,.022,.045,.89)
      diamond(0,-.61,.012,.023,.68)
      dot(0,-.61,.0055,1)
      dot(0,-.729,.0053,1)
      dot(0,-.505,.004,.9)
      for(const s of [-1,1]){
        c.save()
        c.scale(s,1)
        c.rotate(.062)
        cloud(0,-.619,.81)
        c.restore()
      }
    })
    repeat(8,0,()=>{
      for(const s of [-1,1]){
        c.save()
        c.scale(s,1)
        arc(.563,1.5,.55,-Math.PI/2+.121,-Math.PI/2+.282)
        dot(.064,-.56,.0041,.83)
        dot(.16,-.54,.0034,.62)
        c.restore()
      }
    })
  }else if(kind==='outer'){
    arc(.77,1.4,.72)
    arc(.918,1.7,.68)
    arc(.929,2.8,.95)
    arc(.97,1.2,.56)
    arc(.986,1.7,.9)
    repeat(64,0,i=>{
      line(0,-.781,0,-.905,1.3,i%8===4?.92:.31)
      line(0,-.922,0,-.968,1.5,.8)
      if(i%8===4){
        diamond(0,-.945,.011,.026,.84)
        dot(0,-.945,.0055,.9)
      }
    })
    repeat(256,0,i=>line(0,-.933,0,i%4?-.944:-.958,i%4?1.6:2.2,i%4?.47:.86))
    repeat(8,0,()=>{
      diamond(0,-.988,.024,.032,1)
      diamond(0,-.988,.012,.016,1)
      dot(0,-.988,.007,1)
      line(0,-1.02,0,-1.055,1.53,.87)
      for(const s of [-1,1]){
        c.save()
        c.scale(s,1)
        line(0,-1.018,.062,-.987,1.33,.93)
        dot(.065,-.986,.004,.91)
        arc(1.002,1.4,.42,-Math.PI/2+.075,-Math.PI/2+.31)
        c.restore()
      }
    })
  }else{
    repeat(8,0,()=>{
      for(let i=0;i<3;i++){
        arc(.994+i*.013,1.37-i*.15,.84-i*.16,-.373+i*.123,.027+i*.098)
        arc(1.037+i*.009,1.15,.61-i*.11,.077+i*.041,.29+i*.034)
      }
      dot(1.017,.036,.0046,.94)
    })
  }
  const texture=new T.CanvasTexture(canvas)
  texture.anisotropy=4
  return texture
}
