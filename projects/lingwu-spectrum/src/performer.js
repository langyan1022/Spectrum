import {poseAt,silhouette} from './kinematics.js'
import {shift,lerp,ray,angle,M,L,Q,C,tint,brushes,curve,silk,scarf,foxTrain,skirt} from './silk.js'

const {cos,sin,abs,min,max,PI}=Math
const width=2200,height=1480,baseline=1330
const uv=({x,y})=>[.5+x/width,(baseline-y)/height]
const up=PI*.5

function hand(ctx,pen,arm,s,holding){
  const {wrist,palm,side,curl,bend}=arm
  const a=angle(wrist,palm)
  const reach=Math.hypot(wrist.x-palm.x,wrist.y-palm.y)
  ctx.save()
  ctx.translate(wrist.x,wrist.y)
  ctx.rotate(a)
  ctx.scale(max(.23,min(1.09,reach/43)),s*side*(.82+.12*cos(bend)))
  if(holding){
    pen.fill('M-7 -12 Q12 -12 27 -18 Q51 -25 56 -14 L61 4 Q58 19 39 18 L-7 12Z',130)
    pen.line('M27 15 Q32 0 52 -7',188,6)
    ctx.restore()
    return
  }
  pen.fill('M-6 -11 Q21 -16 42 -10 L52 -5 45 9 Q24 15 -6 11Z',129)
  pen.fill('M12 8 Q26 22 52 18 Q54 16 45 13 L30 5Z',143)
  const arch=8*sin(bend)-9*curl
  for(let i=0;i<4;i++){
    const y=8-5.4*i,tip=[87,90,81,70][i]-[3,8,14,18][i]*curl
    const lift=arch+[6,0,-4,-6][i]-(3+i*4)*curl
    pen.fill('M34 '+(y-4)+' Q62 '+(y+arch-4)+' '+tip+' '+(y+lift-2)+' q4 2 -1 4 Q60 '+(y+arch+4)+' 34 '+(y+3)+'Z',134+i*9)
  }
  ctx.restore()
}

function sleeve(ctx,pen,arm,body){
  const {root,elbow,wrist,side}=arm,s=body.scale
  const {fill,line,gradient}=pen
  const t=body.t,fold=lerp(elbow,wrist,.58)
  const hem=shift(fold,17*sin(.98*t+side),-(body.style===0?72:113)*s)
  const upper=angle(root,elbow),fore=angle(elbow,wrist)
  const p=ray(root,32*s,upper+up),q=ray(root,32*s,upper-up)
  const joint=lerp(elbow,lerp(root,wrist),.10)
  const jointAngle=angle(root,wrist)
  const armTop=ray(joint,23*s,jointAngle+up),armBase=ray(joint,23*s,jointAngle-up)
  const a=ray(wrist,12*s,fore+up),b=ray(wrist,12*s,fore-up)
  const shoulder=ray(root,-31*s,upper)
  const limb=M(p)+C(ray(lerp(root,elbow,.44),31*s,upper+up),ray(armTop,-33*s,jointAngle),armTop)+
    C(ray(armTop,33*s,jointAngle),ray(lerp(elbow,wrist,.5),23*s,fore+up),a)+L(b)+
    C(ray(lerp(elbow,wrist,.52),23*s,fore-up),ray(armBase,33*s,jointAngle),armBase)+
    C(ray(armBase,-33*s,jointAngle),ray(lerp(root,elbow,.4),36*s,upper-up),q)+Q(shoulder,p)
  fill(limb,gradient(root,wrist,104,79,148))
  pen.oval(root,31*s,30*s,upper,104)
  // 宽袖下缘由重力牵引，内衬贴着小臂，手腕露在袖口外。
  const mid=lerp(wrist,elbow,.23)
  const skirtEdge=shift(mid,side*17,-.72*(fold.y-hem.y))
  const inside=shift(elbow,-side*19,-43*s)
  const drape=M(root)+Q(elbow,mid)+Q(shift(skirtEdge,side*30,-13),hem)+Q(inside,root)
  fill(drape,gradient(root,hem,tint(115,.8),tint(65,.74),tint(157,.42)))
  line(M(inside)+Q(hem,skirtEdge),tint(227,.69),3)
  for(let i=1;i<=4;i++){
    const r=i*.19
    line(M(lerp(root,elbow,r))+Q(lerp(elbow,hem,r),lerp(wrist,skirtEdge,r)),tint(199,.46),2)
  }
  line(M(ray(mid,21*s,fore+up))+L(ray(mid,23*s,fore-up)),223,5)
  hand(ctx,pen,arm,s,body.style===2&&side===1)
}

function bodice(pen,b){
  const {waist:w,chest:c,neck:n,shoulders:sh,head:h,scale:s,ribs}=b
  const {fill,line,gradient}=pen
  const width=.60+.4*abs(ribs.right.x)
  const slope=ribs.right.y*Math.tanh(ribs.right.x*3.3)
  const shoulder=k=>shift(sh,k*102*s*width,k*slope*90*s-5)
  const rib=k=>shift(c,k*(62+20*width)*s,k*slope*49*s)
  const hip=k=>shift(w,k*55*s,0)
  const throat=k=>shift(n,k*24*s,3)
  const A=shoulder(-1),B=shoulder(1),F=hip(-1),G=hip(1)
  const d=M(F)+C(shift(F,3,55),shift(rib(-1),-16,-14),lerp(A,rib(-1),.49))+
    Q(shift(A,-26,8),shift(A,5,24))+Q(shift(sh,-29*s,18),throat(-1))+
    L(shift(h,-24*s,-14))+L(shift(h,24*s,-14))+L(throat(1))+
    Q(shift(sh,28*s,18),shift(B,-4,24))+Q(shift(B,26,9),lerp(B,rib(1),.49))+
    C(shift(rib(1),14,-14),shift(G,-4,64),G)+'Z'
  fill(d,gradient(F,G,71,152,101,62))
  // 转至背面时交领退到颈后，腰带仍随胯部转动。
  const face=.5+.5*ribs.front.z
  const collar=shift(lerp(c,sh,.31),ribs.front.x*45*s,(63-90*face)*s)
  const seam=lerp(A,n,.44),endSeam=lerp(B,n,.44)
  line(M(seam)+Q(lerp(seam,collar),collar)+Q(lerp(endSeam,collar),endSeam),tint(201,.48+.32*face),4*s)
  for(let j=0;j<4;j++){
    const end=shift(G,-j*11,22)
    line(M(lerp(A,n,.35))+Q(lerp(rib(-1),G,.35),end),tint(192,.56*face),2.4)
  }
  fill(M(shift(F,-2,-5))+Q(shift(w,0,-14),shift(G,3,-4))+L(shift(G,4,24))+Q(shift(w,0,14),shift(F,-3,24))+'Z',
    gradient(F,G,138,218,161))
  pen.oval(shift(w,0,7*s),11*s,8*s,0,205)
}

function hair(pen,b,history){
  const back=shift(b.head,-34*sin(b.gaze),26)
  const tip=shift(history.at(-1).head,-63*sin(b.gaze)-74*b.turnRate,-382)
  const flow=[back,shift(back,0,-68),shift(lerp(back,tip,.51),38*sin(b.t*.88),7),
    shift(lerp(back,tip,.83),-32*cos(b.t*.75),16),tip]
  silk(pen,flow,[23,39,35,23,0],77,.65)
  for(let k=0;k<3;k++)silk(pen,flow.map((p,i)=>shift(p,i*14*sin(i*.8+b.t+k),-5*k*i)),[3,8,5,3,0],183,.55)
}

function headdress(ctx,pen,b){
  const {head:h,neck,t,gaze,style}=b
  const {fill,line,oval}=pen
  ctx.save()
  ctx.translate(h.x,h.y)
  ctx.rotate(angle(neck,h)-up)
  ctx.scale(h.scale,h.scale)
  // 脸部只保留从额头到下颌的剪影。
  const chin=sin(gaze)*24
  fill('M-45 16 C-46 79 47 82 45 15 C47 -19 34 -59 '+chin+' -61 Q-46 -49 -45 16Z',99)
  oval({x:-10*sin(gaze),y:25},49,48,.12,99)
  if(style===0){
    for(const side of [-1,1]){
      ctx.save()
      ctx.translate(-14*sin(gaze),0)
      ctx.scale(side*(.48+.52*cos(gaze)**2),1)
      fill('M7 57 Q32 84 55 95 Q60 72 47 21Z',117)
      line('M16 56 Q39 82 54 94',224,3)
      ctx.restore()
    }
  }else{
    const k=-21*sin(gaze)
    oval({x:k,y:73},31,27,-.31,71)
    oval({x:k-9,y:85},25,19,.44,84)
    line('M-66 67 Q-8 32 67 72',227,3)
    for(let i=-2;i<=2;i++){
      const p={x:k+13*i,y:67+4*i*i}
      oval(p,5,11,i*.45,222)
    }
  }
  for(const side of [-1,1]){
    const at={x:side*45,y:36}
    for(let i=0;i<5;i++)oval(ray(at,10,i*1.256),5,8,i*1.256,193)
    const tip=shift(at,side*18+17*sin(.97*t)-20*b.turnRate,-99)
    line(M(at)+Q(shift(at,side*15,-31),tip),201,2)
    oval(tip,3.8,8,.13,236)
  }
  ctx.restore()
}

function fan(pen,b){
  const hand=b.arms[1],base=hand.palm,t=b.t
  const {line,fill}=pen
  const open=.09+.91*b.fanOpen
  const a=up-.92*Math.tanh((base.x-b.head.x)/173)+.45*hand.bend+.007*(base.y-hand.wrist.y)
  const rotate=.42*hand.bend+.17*b.turnRate
  const radius=(197+35*open)*b.scale
  const flatten=.48+.52*cos(b.yaw+hand.bend)**2
  const edge=(i,r)=>{
    const theta=(i/22-.5)*2.71*open
    const u=r*cos(theta+rotate),v=r*sin(theta+rotate)*flatten
    return shift(base,u*cos(a-rotate)-v*sin(a-rotate),u*sin(a-rotate)+v*cos(a-rotate))
  }
  // 每褶的迎光面和背光面交替，外沿再叠一圈金边。
  // 扇骨共用两种底色，避免开扇时同时创建大量不同朝向的渐变。
  const shade=[tint(97,.77),tint(152,.79)]
  for(let j=0;j<22;j++){
    const p=edge(j,radius),q=edge(j+1,radius)
    const root=edge(j,radius*.34)
    fill(M(root)+L(p)+L(q)+L(edge(j+1,radius*.34))+'Z',shade[j%2])
    fill(M(edge(j,radius*.76))+L(p)+L(q)+L(edge(j+1,radius*.76))+'Z',tint(218,.41))
    line(M(base)+L(p),j===0?240:tint(212,.73),j===0?5:2.1)
  }
  line(M(base)+L(edge(22,radius)),233,5)
  for(const r of [.35,.76,.93,1])line(curve(Array.from({length:23},(_,i)=>edge(i,r*radius))),218,r===1?4:2)
  const knot=shift(base,14*sin(t),-95)
  line(M(base)+Q(shift(base,29*sin(t),-58),knot),201,2)
  pen.oval(knot,5,14,.21,203)
}

// 从膝盖经小腿、踝骨连到绣鞋。鞋底是足跟、前掌、足尖三处接触面。
function footwork(pen,leg,s){
  const {hip,knee,ankle:a,heel:h,ball:b,toe:p,pointed}=leg
  const {fill,line,gradient}=pen
  const shin=angle(knee,a),normal=shin+up
  const side=Math.tanh((p.x-h.x)/29)
  const calf=lerp(knee,a,.33)
  const offset=(q,r)=>ray(q,r*s,normal)
  const drawLeg=M(offset(knee,-28))+Q(offset(calf,-44),offset(a,-15))+
    Q(shift(a,0,-23),offset(a,15))+Q(offset(calf,41),offset(knee,28))+'Z'
  fill(drawLeg,gradient(knee,a,92,105,146))
  fill(M(shift(hip,-44,0))+Q(shift(lerp(hip,knee),-46,0),offset(knee,-28))+
    Q(shift(knee,0,-34),offset(knee,28))+Q(shift(lerp(hip,knee),46,0),shift(hip,44,0))+'Z',89)
  const width=14*s
  const nose=shift(p,side*2,-1)
  const vamp=shift(b,side*7,16*s)
  const rear=shift(h,-side*6,7*s)
  const toe=shift(nose,side*9,5*s)
  const from=shift(a,-width*side,6),into=shift(a,width*side,6)
  fill(M(from)+Q(shift(rear,-side*7,2),rear)+Q(h,b)+Q(shift(p,side*7,0),toe)+
    Q(shift(p,side*8,14*s),vamp)+Q(lerp(vamp,a,.74),into)+Q(shift(a,0,19),from)+'Z',
    gradient(a,p,116,148,191))
  pen.oval(shift(a,0,-3),16*s,21*s,0,127)
  pen.oval(shift(p,0,8*s),s*(14-6*abs(side)),s*(8+pointed*4),0,167)
  line(M(from)+Q(shift(a,0,-13*s),into),tint(222,.71),3.6*s)
  line(M(vamp)+Q(shift(p,0,11*s),nose),tint(231,.66),3*s)
}

function drawPerson(ctx,pen,b,past){
  const {style,legs,arms}=b
  hair(pen,b,past)
  if(style===0)foxTrain(pen,b,past)
  for(const arm of arms)scarf(pen,b,past,arm.side)
  skirt(pen,b,past,true)
  for(const l of legs.slice().sort((a,b)=>a.ankle.z-b.ankle.z))footwork(pen,l,b.scale)
  const back=arms.filter(arm=>arm.elbow.z<b.shoulders.z-22)
  for(const arm of back)sleeve(ctx,pen,arm,b)
  skirt(pen,b,past)
  bodice(pen,b)
  headdress(ctx,pen,b)
  for(const arm of arms)if(!back.includes(arm))sleeve(ctx,pen,arm,b)
  if(style===2)fan(pen,b)
}

export function createPerformer(){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{alpha:true})
  const pen=brushes(ctx)
  function paint(style,beat,quality=1){
    const factor=.67*quality
    const w=Math.round(width*factor),h=Math.round(height*factor)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.setTransform(w/width,0,0,-h/height,w/2,baseline*h/height)
    ctx.lineCap='round'
    ctx.lineJoin='round'
    const dancers=style===1?[-1,0,1]:[0]
    const bodies=dancers.map(slot=>silhouette(poseAt(style,slot,beat)))
    const paths=dancers.map(slot=>[.11,.26,.43,.66,.93].map(age=>silhouette(poseAt(style,slot,beat-age))))
    for(const index of style===1?[0,2,1]:[0])drawPerson(ctx,pen,bodies[index],paths[index])
    const hands=[]
    for(let i=0;i<6;i++){
      const row=bodies.map((b,j)=>i?paths[j][i-1]:b)
      // 光带固定在同一只手上。双手交错时光带会跟着交织。
      hands.push([...uv(row[0].arms[0].wrist),...uv(row.at(-1).arms[1].wrist)])
    }
    return {canvas,style,hands,heads:bodies.flatMap(b=>uv(b.head)),
      feet:bodies.flatMap(b=>uv(b.legs[b.support<0?0:1].ball)),steps:bodies.map(b=>b.step),
      contacts:bodies.flatMap(b=>b.legs.flatMap((leg,j)=>[...uv(leg.ball),.5+.5*(j*2-1)*b.load])),
      crop:[.5,baseline/height,height/1610,width/height]}
  }
  return {paint,canvas}
}
