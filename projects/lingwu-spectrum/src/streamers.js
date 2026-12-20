import fox from '../motion/fox.gz?url'
import trio from '../motion/trio.gz?url'
import fan from '../motion/fan.gz?url'
import {readMotion,bodyAt} from './motion.js'

const {min,max,floor}=Math
const width=2200,height=1480,baseline=1330
const uv=(x,y)=>[.5+x/width,(baseline-y)/height]

export function loadMotions(){
  return Promise.all([fox,trio,fan].map(async url=>{
    try{
      const response=await fetch(url)
      if(!response.ok)throw Error('舞姿读取失败')
      const bytes=response.body.pipeThrough(new DecompressionStream('gzip'))
      return readMotion(await new Response(bytes).arrayBuffer())
    }catch(error){
      // 离线缓存不全或浏览器不支持解压时，仍可用关节编舞。
      console.warn('改用程序舞步',error)
      return null
    }
  }))
}

// 同一圈用连续二次曲线围合。交叉手势的空隙也作为闭合曲线，保留透明孔洞。
function contours(frame,delta,project){
  const {points,speed,loops}=frame
  const sections=[new Path2D(),new Path2D(),new Path2D(),new Path2D()]
  let i=0
  function pair(k){
    const y=points[k+1]*.5+speed[k+1]*delta
    return project(points[k]*.5+speed[k]*delta,y)
  }
  for(const code of loops){
    const shape=sections[code>>13],last=i+2*(code&8191)
    let [x,y]=pair(last-2)
    for(let n=i;n<last;n+=2){
      const [vx,vy]=pair(n)
      const dx=(vx-x)*.32,dy=(vy-y)*.32
      if(n===i)shape.moveTo(x+dx,y+dy)
      else shape.quadraticCurveTo(x,y,x+dx,y+dy)
      shape.lineTo(vx-dx,vy-dy)
      x=vx
      y=vy
    }
    const [u,v]=pair(i)
    shape.quadraticCurveTo(x,y,x+(u-x)*.32,y+(v-y)*.32)
    shape.closePath()
    i=last
  }
  return sections
}

// 金线沿真实衣摆裁剪。上端跟腰，膝下沿着前一刻的胯位拖曳，落脚之后才收回来。
function threads(ctx,style,{bodies,project}){
  for(const {p,before,past,height,weight} of bodies){
    const [x,y]=project(p[4]+.27*(p[2]-p[4]),p[5]+.26*height)
    const [hip]=project(p[4],p[5])
    const [left,ly]=project(p[10],p[11]),[right,ry]=project(p[12],p[13])
    const short=style===0,h=max(0,y-min(ly,ry)),length=short?h*.49:h*.97
    const drag=72*Math.tanh((past[4]-p[4])/80)
    const bottom=short?hip+.52*drag:.5*(left+right)+.37*drag
    const span=short?126:129+min(82,(right-left)*.23)
    const fade=ctx.createLinearGradient(x,y,x,y-length)
    fade.addColorStop(0,'rgba(252,0,0,.32)')
    fade.addColorStop(.42,'rgba(213,0,0,.19)')
    fade.addColorStop(.83,'rgba(233,0,0,.31)')
    fade.addColorStop(1,'rgba(209,0,0,0)')
    ctx.strokeStyle=fade
    ctx.lineWidth=1.9
    ctx.beginPath()
    for(let i=-6;i<=6;i++){
      const u=i/6+.052*Math.sin(i*2.42)
      const tail=bottom+u*span+.12*drag*Math.cos(i*1.44)
      const lift=u*weight*12+14*u*u
      ctx.moveTo(x+u*56,y+lift)
      ctx.bezierCurveTo(hip+u*92+weight*17,y-.26*length+lift,
        hip+u*86+(before[4]-p[4])*.42+u*drag*.25-weight*19,y-.59*length,
        tail,y-length+20*u*u)
    }
    ctx.stroke()
    const tilt=12*weight
    ctx.lineWidth=3
    ctx.beginPath()
    for(const side of [-1,1]){
      ctx.moveTo(x+side*72,y+18+side*tilt)
      ctx.quadraticCurveTo(x+side*34,y+11+side*tilt,x,y-6)
      ctx.quadraticCurveTo(x+side*10,y-17,x,y-33)
    }
    ctx.stroke()
  }
}

function drawLayers(ctx,paths,style,figure){
  const [veil,body,brocade,light]=paths
  ctx.lineJoin='round'
  ctx.fillStyle='rgba(119,0,0,.31)'
  ctx.fill(veil,'evenodd')
  ctx.fillStyle='rgba(83,0,0,.91)'
  ctx.fill(body,'evenodd')
  ctx.save()
  ctx.clip(veil,'evenodd')
  ctx.fillStyle='rgba(166,0,0,.53)'
  ctx.fill(brocade,'evenodd')
  ctx.fillStyle='rgba(215,0,0,.37)'
  ctx.fill(light,'evenodd')
  ctx.strokeStyle='rgba(225,0,0,.26)'
  ctx.lineWidth=1.8
  ctx.stroke(brocade)
  ctx.stroke(body)
  threads(ctx,style,figure)
  ctx.restore()
  ctx.lineWidth=2.1
  ctx.strokeStyle='rgba(222,0,0,.42)'
  ctx.stroke(veil)
}

function anchors(style,clip,frame,{bodies,project}){
  const heads=[],feet=[],steps=[],contacts=[],hands=[]
  for(const {p:body} of bodies){
    heads.push(...uv(...project(body[0],body[1])))
    const weight=.5+.5*body[14]
    steps.push(body[15])
    for(let k=0;k<2;k++){
      const x=body[10+2*k],y=body[11+2*k]
      const position=uv(...project(x,y))
      contacts.push(...position,k?weight:1-weight)
      if(k===Number(weight>=.5))feet.push(...position)
    }
  }
  for(const age of [0,.052,.13,.238,.365,.51]){
    const t=frame-age*clip.fps
    const ref=age?bodyAt(clip,t):{bodies,project}
    const a=ref.bodies[0].p,b=ref.bodies.at(-1).p
    hands.push([...uv(...ref.project(a[6],a[7])),...uv(...ref.project(b[8],b[9]))])
  }
  return {style,heads,feet,steps,contacts,hands,crop:[.5,baseline/height,height/1610,width/height]}
}

export function createBrush(){
  // 只需当前姿态和下一姿态。分别沿速度推进和回溯，合成时两侧的轮廓已对齐。
  const layer=document.createElement('canvas'),ink=layer.getContext('2d')
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  function paint(style,clip,seconds,quality){
    const frame=max(0,min(clip.count-1,seconds*clip.fps)),j=floor(frame),u=frame-j
    const figure=bodyAt(clip,frame)
    const w=Math.round(width*.64*quality),h=Math.round(height*.64*quality)
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=layer.width=w
      canvas.height=layer.height=h
    }
    ctx.clearRect(0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    function draw(index,amount){
      if(amount<=.001)return
      ink.resetTransform()
      ink.clearRect(0,0,w,h)
      ink.setTransform(w/width,0,0,-h/height,w/2,baseline*h/height)
      drawLayers(ink,contours(clip.curves(index),frame-index,figure.project),style,figure)
      ctx.globalAlpha=amount
      ctx.drawImage(layer,0,0)
    }
    const blend=u*u*(3-2*u)
    draw(j,1-blend)
    draw(j+1,blend)
    return {canvas,...anchors(style,clip,frame,figure)}
  }
  return {paint,canvas}
}
