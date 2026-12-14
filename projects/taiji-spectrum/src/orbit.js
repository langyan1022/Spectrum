import {Matrix3,Vector2,Vector3} from 'three'

const tau=2*Math.PI
const approach=(a,b,dt,rate)=>a+(b-a)*(-Math.expm1(-dt*rate))

// 与鱼眼接近的两段圆弧向内收，同时被旋转的太极沿切线带动。
// 同一矩阵供盘面、文字、爻、星尘和鼠标定位使用。
function pose(matrix,angle,pole,pull,shear,scale){
  const x=-Math.sin(pole),y=Math.cos(pole)
  const dx=-pull*x+shear*y,dy=-pull*y-shear*x
  const c=Math.cos(angle)*scale,s=Math.sin(angle)*scale
  const a=x*c+y*s,b=y*c-x*s
  matrix.set(c+dx*a,-s+dx*b,0,s+dy*a,c+dy*b,0,0,0,1)
}

// 强拍让双鱼、内圈、外圈依次舒展。外圈收拢时将余力传回中心。
function impulse(t){
  if(t<=0||t>=1)return 0
  const a=t<.32?t/.32:(1-t)/.68
  return a*a*(3-2*a)
}

export function orbit(){
  const guaPose=new Matrix3(),hexPose=new Matrix3(),tide=new Vector2()
  const spread=new Vector3(1,1,1)
  const angles={core:-.43,gua:0,hex:0}
  let core=0,gua=0,hex=0,returning=0
  function advance(dt,sound,burst,motion,age,accent){
    // 三层各自保留惯性，鼓点向外传递，外圈积蓄的动量再传回鱼眼。
    const count=Math.ceil(dt*120)
    const step=dt/count
    const drive=.51*sound.bass+.29*sound.mid+.98*sound.kick+1.61*burst
    for(let i=0;i<count;i++){
      const center=angles.core-angles.gua
      const rim=angles.hex-angles.gua
      const meet=.5+.5*Math.cos(8*center)
      const cross=.5+.5*Math.cos(8*rim)
      const pullA=.73+.38*meet
      const pullB=.76+.4*cross
      const toGua=(core-gua)*pullA
      const toHex=(gua-hex)*pullB
      core=approach(core,Math.max(0,drive-.16*toGua+.12*returning),step,8.4)
      gua=approach(gua,Math.max(0,core+.23*toGua-.19*toHex+.09*sound.mid),step,6.9)
      hex=approach(hex,Math.max(0,gua+.24*toHex+.14*sound.air),step,5.8)
      returning=approach(returning,hex*pullB*.68+gua*pullA*.32,step,5.1)

      // 角位置造成的小幅牵引作用在基础转速上，强拍的惯性由三层之间的传递决定。
      const a=.16*Math.sin(8*center)*pullA
      const b=.11*Math.sin(8*rim)*pullB
      const h=step*motion
      angles.core=(angles.core-h*(.142*(1+.47*a)+core))%tau
      angles.gua=(angles.gua+h*(.054*(1+a+b)+.335*gua))%tau
      angles.hex=(angles.hex-h*(.032*(1+b)+.193*hex))%tau
    }
    const alignment=.5+.5*Math.cos(8*(angles.core-angles.gua))
    const exchange=.5+.5*Math.cos(8*(angles.gua-angles.hex))
    const grip=(.34+.66*alignment)*(.35+.65*Math.min(1,gua))
    const echo=(.26+.74*exchange)*(.35+.65*Math.min(1,returning))
    tide.set(grip,echo)
    spread.set(
      1+accent*(.043*impulse(age-.115)+.015*impulse(age-1.09)),
      1+accent*.082*impulse((age-.21)/1.22),
      1+accent*(.067*impulse(age/.65)-.055*impulse(age-.37)+.045*impulse(age-1.225))
    )
    pose(guaPose,angles.gua,angles.core,.032*grip,.041*grip,spread.x)
    pose(hexPose,angles.hex,angles.core+.21,.012*grip+.017*echo,-.024*echo,spread.y)
  }
  return {angles,guaPose,hexPose,tide,spread,advance}
}

export function indexAt(x,y,pose,total){
  // 逆变换只需要方向，矩阵行列式为正，归一化后可约去。
  const m=pose.elements
  const a=Math.atan2(m[4]*x-m[3]*y,m[0]*y-m[1]*x)
  return Math.floor(a*total/tau+total/16+total)%total
}
