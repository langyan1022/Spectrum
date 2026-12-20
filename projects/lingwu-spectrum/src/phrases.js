// 原创的舞句。肩部抬角、向前送肩的角度、屈肘、屈肘平面、折腕、手指收放。
// 手从身前经过时，以肩和肘的转动带动手腕，避免直线拉动手掌。
const hands={
  train: [-47,-29, 13, 36, -22,.63],
  low:   [-37,  7, 22, 48, -29,.47],
  glide: [-19,-12, 15, 24,  14,.31],
  reach: [  6,  7, 12, 17, -17,.19],
  float: [ 21, 17, 21, 28, -36,.35],
  high:  [ 44,  3, 17, 19,  16,.13],
  arch:  [ 44,  6, 77, 17,  33,.39],
  palm:  [-31, 24, 56, 38,  33,.37],
  pour:  [-49, 72, 43, 37, -22,.62],
  offer: [-22, 66, 30, 38,  11,.25],
  wrap:  [-64, 37, 95, 89,  -9,.81],
  heart: [-41, 48,108, 81,  12,.61],
  cross: [-38, 79, 81, 83, -11,.32],
  cheek: [-42, 33,117, 39,  13,.66],
  brush: [-12, 51, 89, 69,   7,.45],
  veil:  [  5, 36,103, 61,  19,.49]
}

// 落点给出踩实的拍位、脚在水面上的横向和纵深坐标、随后另一只脚的步法。
// 短步过渡，长步留给身体展开；转身专用一组小交叉步。
const walks={
  slide:[[0,-44,0,'brush'],[1.6,128,42,'close'],[2.85,61,-4,'glide'],[4.4,235,36,'line'],[6.5,74,89,'close'],[7.28,99,-5,'brush']],
  back: [[0,-46,23,'line'],[2.65,41,-31,'glide'],[4.1,-188,-51,'cross'],[5.15,-118,23,'brush'],[6.4,-219,42,'glide'],[7.36,34,77,'close']],
  bow:  [[0,-73,27,'glide'],[1.72,198,77,'close'],[3.4,88,44,'trail'],[6.55,71,-75,'brush']],
  trace:[[0,-128,16,'cross'],[1,-53,74,'brush'],[2.3,-169,21,'glide'],[3.72,62,50,'close'],[5.2,19,-4,'line'],[7.34,71,1,'brush']],
  pivot:[[0,-69,22,'glide'],[1.72,154,62,'close'],[2.85,95,19,'pivot'],[4,58,-32,'pivot'],[5.27,14,42,'trail'],[7.28,74,51,'brush']],
  rise: [[0,-37,-19,'close'],[1.1,54,28,'glide'],[2.6,-162,62,'trail'],[5.22,-51,-68,'brush'],[6.5,-114,-26,'cross'],[7.26,26,42,'close']],
  weave:[[0,-55,33,'brush'],[1.1,132,52,'cross'],[1.98,87,101,'close'],[2.82,181,45,'glide'],[4.35,-46,78,'cross'],[5.32,17,-7,'brush'],[6.1,-152,26,'close'],[7.25,13,40,'brush']],
  fan:  [[0,-79,33,'glide'],[1.84,128,76,'cross'],[3.05,69,3,'brush'],[4.54,193,-58,'close'],[5.52,121,-31,'glide'],[6.64,60,37,'line']]
}

// 每个乐句的控制点依次是拍位、朝向、侧倾、俯仰、下沉、视线、左右手势、开扇幅度。
// 收势与下一句共用一条曲线，句尾不回到默认站姿。
const phrases={
  stream:['slide',[
    [0,-24,-17,  6,22,-26,'glide','heart',.1],
    [1.4,  6, -4, 15,54, 19,'pour','low',.19],
    [2.9, 34, 14, -4, 8, 28,'wrap','reach',.8],
    [4.7, 14, 26,-15, 0, 34,'train','float',1],
    [5.6, -5, 16,-10,13,  6,'low','brush',.66],
    [6.95,-32,-8,  8,43,-26,'offer','wrap',.12]]],
  return:['back',[
    [0,-38,-17, -7, 8,-34,'reach','wrap',.06],
    [1.65,-19,-27,-19, 0,-24,'float','train',.21],
    [2.98, 18,  2, -4,25, 28,'cross','palm',.76],
    [4.35,-11,-12, 24,78,-22,'pour','cross',.4],
    [5.8,-49, -7,  6,12,-20,'low','offer',.52],
    [7.12,-8, 13, -9, 0, 33,'train','reach',1]]],
  sweep:['bow',[
    [0, 28,  8,-11, 0, 23,'low','float',1],
    [1.3,  5, -5,  3,32,-10,'offer','heart',.63],
    [2.4,-29,-13, 18,75,-33,'low','pour',.16],
    [3.66,-44,-22,  8,19,-21,'glide','cross',.12],
    [5.15,-18,-30,-13, 1,-29,'reach','arch',.92],
    [6.2,  2,-12,-15, 4, 28,'float','veil',1],
    [7.2, 26,  7,  0,23, 18,'cross','palm',.52]]],
  spin:['pivot',[
    [0,-23,-10,  7,27,-13,'offer','train',.44],
    [1.49,34, 15, -5,17, 25,'wrap','reach',1],
    [2.43,18,  6, 12,62, 29,'glide','low',.65],
    [3.36,94, -5, -4,10, 36,'cross','wrap',.09],
    [4.02,180,-12,-7, 0,  0,'heart','wrap',.04],
    [4.79,279,-9, -2, 9,-31,'low','heart',.19],
    [5.67,351,15, -8,24, 13,'reach','glide',.87],
    [6.81,380,25,-12, 8, 29,'float','low',1]]],
  swirl:['trace',[
    [0,-12, -7,  3,21,-15,'heart','low',.12],
    [1.3,-38,-18, -7, 6,-25,'reach','cross',.63],
    [2.2,-14,  4, -9, 8, 26,'brush','glide',.93],
    [3.6, 31, 18, 10,42, 23,'cross','offer',.78],
    [4.8, 48, 11, -8, 9, 28,'wrap','palm',1],
    [6.2, 17,-19,-13, 0,-18,'glide','high',.89],
    [7.1, -4,-11,  4,14,-23,'low','brush',.31]]],
  flight:['rise',[
    [0, 19,  8,  9,29, 16,'train','pour',.2],
    [1.54,-9,-11, 21,69,-32,'offer','wrap',.12],
    [2.55,-42,-19, 5,12,-15,'float','low',.6],
    [3.94,-49,-29,-6, 0,-28,'high','train',1],
    [4.92,-21,-16,-13,1, -4,'reach','glide',.95],
    [6.23, 27, 13,  2,23, 26,'low','heart',.31],
    [7.07, 33,  9, 12,43, 19,'pour','wrap',.13]]],
  chorus:['weave',[
    [0, -7, -8,  4,22,-21,'glide','wrap',.2],
    [1.26,24, 12, -7, 4, 19,'cross','reach',.92],
    [2.5, 21,  2, 10,30,-12,'wrap','palm',.5],
    [3.68,-6,-20,-11, 0,-28,'high','glide',.42],
    [4.98,-37,-9,  4,31,-29,'offer','heart',.15],
    [6.2,-22, -4,-10, 8, 19,'reach','palm',.8],
    [7.1, 17, 13, -3, 9, 20,'low','float',1]]],
  fold:['fan',[
    [0, 11, -9, -7,12, 21,'glide','palm',1],
    [1.05, 38,  9,-11, 0, 25,'low','reach',.97],
    [2.4, 16, 19,  7,43, 14,'train','pour',.18],
    [3.85,-24,  8, 13,52,-20,'heart','cross',.08],
    [5.08,-46,-14, -4,13,-32,'reach','heart',.76],
    [6.02,-20,-22,-15, 0, -2,'float','veil',1],
    [7.2,  8, -6, -7, 9, 22,'wrap','offer',.8]]]
}

const sequences=[
  'stream return spin sweep trace flight swirl return bow spin stream rise',
  'chorus swirl flight chorus spin return weave sweep stream flight trace spin',
  'fold sweep return spin stream swirl fold trace flight bow spin fan'
]
const variations={
  trace:['swirl','back'],bow:['sweep','rise'],rise:['flight','bow'],
  weave:['chorus','trace'],fan:['fold','slide']
}
const fanGestures={arch:'palm',high:'float',veil:'cheek'}
const wrap=(i,n)=>(i%n+n)%n
const rad=Math.PI/180

function compile(style){
  const steps=[],cues=[]
  let rotation=0
  const order=sequences[style].split(' ')
  for(let i=0;i<order.length*2;i++){
    const beat=8*i,name=order[i%order.length]
    const variant=variations[name]
    const [footwork,poses]=phrases[variant?.[0]||name]
    const walk=variant?.[1]||footwork
    const mirror=style!==2&&((i>=order.length)!==!!variant)
    const flip=mirror?-1:1
    const energy=1+.09*Math.sin(i*2.31+style)
    const lead=.19*Math.sin(i*2.217)
    for(const [count,x,z,action] of walks[walk]){
      const side=steps.length%2===0?-1:1
      steps.push({time:beat+count,x:(x-side*38)*flip+side*38,z,action,side})
    }
    for(const [count,yaw,lean,bow,sink,focus,left,right,fan] of poses){
      const at=beat+count+lead*Math.sin(count*Math.PI/4)
      const a=hands[mirror?right:left]
      const b=hands[style===2?(fanGestures[right]||right):mirror?left:right]
      cues.push({time:at,values:[rotation+yaw*rad*flip,lean*rad*flip*energy,bow*rad,
        sink*energy,focus*rad*flip,fan,...a,...b]})
    }
    if(walk==='pivot')rotation+=Math.PI*2*flip
  }
  return {steps,cues,rotation,length:order.length*16}
}
const scores=sequences.map((_,i)=>compile(i))

// 不等时距的三次 Hermite 插值。相邻动作同向时带速经过，反向时自然刹住。
function speed(a,b,c,dt1,dt2){
  const v=(b-a)/dt1,w=(c-b)/dt2
  return v*w<=0?0:2*v*w/(v+w)
}
function locate(events,t,period){
  let lo=0,hi=events.length
  const local=wrap(t,period)
  while(lo+1<hi){
    const mid=(lo+hi)>>1
    if(events[mid].time<=local)lo=mid
    else hi=mid
  }
  return lo+Math.floor(t/period)*events.length
}
export function beatWindow(style,t){
  const {steps,cues,length,rotation}=scores[style]
  const current=locate(steps,t,length)
  function step(n){
    const k=current+n
    const e=steps[wrap(k,steps.length)]
    return {...e,time:e.time+Math.floor(k/steps.length)*length}
  }
  function sample(time){
    const j=locate(cues,time,length)
    function key(k){
      const cycle=Math.floor(k/cues.length)
      const p=cues[wrap(k,cues.length)]
      return {t:p.time+cycle*length,v:p.values,r:cycle*rotation}
    }
    const a=key(j-1),b=key(j),c=key(j+1),d=key(j+2)
    const h=c.t-b.t,u=(time-b.t)/h
    const blend=u*u*(3-2*u),l=h*u*(1-u)*(1-u),r=h*u*u*(u-1)
    return i=>{
      const x=a.v[i]+(i?0:a.r),y=b.v[i]+(i?0:b.r),z=c.v[i]+(i?0:c.r),w=d.v[i]+(i?0:d.r)
      return y+(z-y)*blend+l*speed(x,y,z,b.t-a.t,h)+r*speed(y,z,w,h,d.t-c.t)
    }
  }
  return {current,step,sample}
}
