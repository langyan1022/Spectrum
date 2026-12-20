// Path2D 接收 SVG 路径。透明度控制粒子密度，红色通道记录衣料明暗。
const {cos,sin,abs,min,max,atan2,hypot,PI}=Math
export const shift=(p,x,y)=>({x:p.x+x,y:p.y+y})
export const lerp=(p,q,t=.5)=>shift(p,t*(q.x-p.x),t*(q.y-p.y))
export const ray=(p,r,a)=>shift(p,r*cos(a),r*sin(a))
export const angle=(a,b)=>atan2(b.y-a.y,b.x-a.x)
const pathPoint=p=>Math.round(p.x*10)/10+' '+Math.round(p.y*10)/10+' '
export const M=p=>'M'+pathPoint(p)
export const L=p=>'L'+pathPoint(p)
export const Q=(a,b)=>'Q'+pathPoint(a)+pathPoint(b)
export const C=(a,b,c)=>'C'+pathPoint(a)+pathPoint(b)+pathPoint(c)
export const tint=(light,alpha=1)=>'rgba('+Math.round(light)+',0,0,'+alpha+')'

export function brushes(ctx){
  function fill(d,color){
    ctx.fillStyle=typeof color==='number'?tint(color):color
    ctx.fill(new Path2D(d))
  }
  function line(d,color,width){
    ctx.strokeStyle=typeof color==='number'?tint(color):color
    ctx.lineWidth=width
    ctx.stroke(new Path2D(d))
  }
  function gradient(a,b,...stops){
    const paint=ctx.createLinearGradient(a.x,a.y,b.x,b.y)
    stops.forEach((s,i)=>paint.addColorStop(i/(stops.length-1),typeof s==='number'?tint(s):s))
    return paint
  }
  function oval(o,w,h,rotation,color){
    ctx.beginPath()
    ctx.ellipse(o.x,o.y,w,h,rotation,0,2*PI)
    ctx.fillStyle=typeof color==='number'?tint(color):color
    ctx.fill()
  }
  return {fill,line,gradient,oval}
}

// 依次穿过各控制点，保持接缝两侧的切线相同。
export function curve(points){
  let d=M(points[0])
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],before=points[i-2]||a,after=points[i+1]||b
    d+=C(shift(a,(b.x-before.x)/6,(b.y-before.y)/6),shift(b,(a.x-after.x)/6,(a.y-after.y)/6),b)
  }
  return d
}

// 两条曲线围出的轻纱，横截面随速度、扭转和垂坠改变。
export function silk(pen,spine,radii,light,opacity=1){
  const edge=(i,side)=>{
    const a=spine[max(0,i-1)],b=spine[min(i+1,spine.length-1)]
    const norm=max(.01,hypot(b.x-a.x,b.y-a.y))
    return shift(spine[i],side*radii[i]*(a.y-b.y)/norm,side*radii[i]*(b.x-a.x)/norm)
  }
  const left=spine.map((_,i)=>edge(i,1)),right=spine.map((_,i)=>edge(i,-1))
  const d=curve(left)+curve(right.slice().reverse()).replace('M','L')+'Z'
  const paint=pen.gradient(spine[0],spine.at(-1),tint(light,opacity),tint(light*.75,.85*opacity),tint(light*1.27,.37*opacity))
  pen.fill(d,paint)
  pen.line(curve(left),tint(225,opacity*.62),1.9)
  pen.line(curve(right),tint(186,opacity*.65),1.55)
  for(const offset of [.25,.69]){
    pen.line(curve(right.map((q,i)=>lerp(q,left[i],offset+.13*sin(i*2)))),tint(224,opacity*.44),2.2)
  }
}

// 整条裙裾共用一个连续的下摆。裙腰随髋，膝部先推开布料，裙边延后回落。
function cloth(b,past){
  const {center,waist,t,legs,turnRate,style}=b
  const s=b.scale
  const swing=past[2].center.x-center.x
  const wake=past[4].center.x-center.x
  const spin=turnRate*.43
  const flare=min(1,spin*spin+.24*abs(wake)/140)
  const floor=min(...legs.map(l=>l.toe.y))
  const gap=legs[1].ankle.x-legs[0].ankle.x
  const lower=lerp(legs[0].knee,legs[1].knee)
  const mid=lerp(legs[0].ankle,legs[1].ankle)
  const breeze=.17*swing+.33*wake-48*spin
  const edgeX=center.x*.65+.35*mid.x+breeze
  const spread=s*((style===2?170:145)+112*flare)+.21*abs(gap)
  const [left,right]=legs.map(l=>max(0,l.ankle.y-l.toe.y-39*s)+.7*max(0,l.toe.y-floor))
  const lift=left+right
  const tilt=(right-left)*Math.tanh(gap/111)
  const wave=1.25*t+.006*wake
  function strand(u,back=false){
    const phase=u*3.25+wave
    const flow=sin(phase)+.37*sin(phase*2.1-.66*t)
    const pleat=sin(u*12+wave*.71)+.24*sin(u*21-wave*.33)
    const flutter=9*flow+2*pleat
    const stride=lift*.24+tilt*.31*u
    const hem=back?19+22*u*u+31*flare:45+26*(1-u*u)+stride+flare*(45+83*u*u)
    const sway=spin*(47*u+18*flow)
    const x=edgeX+u*spread+(back?.36*breeze:0)+flutter
    const y=floor+s*max(14,hem+6*pleat+flutter+sway+.12*breeze*u)
    const top=shift(waist,54*u*s,7)
    const hip=shift(center,u*89*s,3)
    const knee=shift(lerp(lower,lerp(center,{x:edgeX,y:floor},.47),.63),
      u*s*(116+27*flare)+swing*.15+9*flow,-9+stride*.38)
    const tip={x,y}
    const tangent=shift(lerp(hip,knee,.58),-7*u,swing*.04)
    return [top,shift(lerp(top,hip,.55),-u*6,-4),hip,tangent,
      shift(lerp(knee,tip,.48),breeze*.14+3*pleat,0),tip]
  }
  return {strand,base:{x:edgeX,y:floor}}
}
const panel=([a,b,c,d,e,f])=>M(a)+Q(b,c)+C(d,e,f)
const closePanel=([a,b,c,d,e,f])=>L(f)+C(e,d,c)+Q(b,a)+'Z'
export function skirt(pen,body,past,back=false){
  const {strand,base}=cloth(body,past)
  const {fill,line,gradient}=pen
  const n=back?14:24
  const folds=Array.from({length:n+1},(_,i)=>strand(i*2/n-1,back))
  const hem=curve(folds.map(f=>f.at(-1)))
  const shape=panel(folds[0])+hem.replace('M','L')+closePanel(folds[n])
  if(back){
    fill(shape,gradient(body.waist,base,tint(70,.66),tint(74,.43),tint(76,.20)))
    line(hem,tint(143,.31),2)
    return
  }
  fill(shape,gradient(body.waist,base,97,tint(63,.96),tint(112,.85),tint(75,.62)))
  for(let i=0;i<n;i++){
    const d=panel(folds[i]),p=Math.sin(i*2.48+body.t*.27)
    fill(d+closePanel(folds[i+1]),tint(117+63*p,.14+.10*p))
    line(d,tint(178+40*p,.23+.12*p),1.85)
  }
  // 从腰间沿同一组裙褶绣下去，避免腰饰穿出两侧轮廓。
  for(const k of [-1,1]){
    const [a,b,c,d,e]=folds[n/2+3*k]
    line(M(a)+Q(b,c)+Q(d,lerp(d,e,.42)),tint(201,.41),3*body.scale)
  }
  line(hem,tint(212,.66),3)
  line(curve(folds.map(f=>shift(f.at(-1),0,14*body.scale))),tint(193,.39),2)
}


export function scarf(pen,body,past,side){
  const j=side<0?0:1
  const {root,elbow,wrist}=body.arms[j],{style,t,turnRate}=body
  const trail=past.map(frame=>frame.arms[j].wrist)
  const tail=(style===1?185:style===0?287:212)*body.scale
  const attach=lerp(elbow,wrist,.78)
  const spine=[lerp(root,elbow,.4),elbow,attach]
  const speed=Math.hypot(wrist.x-trail[1].x,wrist.y-trail[1].y)
  const lift=min(1,speed/152+abs(turnRate)*.18)
  for(let i=0;i<trail.length;i++){
    const u=(i+1)/trail.length
    const drift=lerp(attach,trail[i],.27+.37*u)
    const air=side*(33+36*lift)+46*sin(.88*t-u*5+side)-26*turnRate
    const next={x:drift.x+air*u,y:drift.y-tail*u*(1-.47*lift)+34*u*sin(.78*t-u*4)}
    const last=spine.at(-1)
    const len=Math.hypot(next.x-last.x,next.y-last.y)
    spine.push(lerp(last,next,min(1,tail*.257/max(1,len))))
  }
  const widths=[12,21,24,32,41,37,32,18]
  silk(pen,spine,widths,142,.52)
  silk(pen,spine.slice(1).map((p,i)=>shift(p,2*i*side,-5*i+7*sin(t+i))),widths.slice(1).map(w=>w*.31),152,.36)
}

export function foxTrain(pen,body,past){
  const {center,t,turnRate}=body
  const trail=past.at(-1).center.x-center.x
  const wake=240*Math.tanh(trail/125-.67*sin(body.yaw)-.38*turnRate)
  for(let j=-1;j<2;j++){
    const tip=shift(center,wake*1.46+57*j,25+86*j+59*sin(t*.8+j))
    const dip=shift(center,wake*.83+23*j,-182+39*j+21*cos(t*.6))
    const spine=[center,shift(center,wake*.43,-127),dip,
      shift(lerp(dip,tip,.48),wake*.21,12),shift(tip,-5,-48),tip]
    silk(pen,spine,[17,37,46,27,14,0],121,.19-.035*abs(j))
  }
}
