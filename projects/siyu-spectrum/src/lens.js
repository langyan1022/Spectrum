// 使用极角积分，u 为引力半径与当前半径之比。横轴用临界碰撞参数作单位。
export const maxImpact=12, maxAngle=Math.PI*3
export function rayTable(width=2048,height=192){
  const map=new Float32Array(width*height)
  const angleStep=maxAngle/(height-1)
  for(let col=0;col<width;col++){
    const b=maxImpact*(col+.5)/width
    let u=0,v=1/(b*1.5*Math.sqrt(3))
    for(let row=0;row<height;row++){
      map[row*width+col]=u
      const a=1.5*u*u-u
      u+=angleStep*(v+.5*angleStep*a)
      v+=.5*angleStep*(a+1.5*u*u-u)
      if(u>1.12||u<0){
        for(let k=row+1;k<height;k++)map[k*width+col]=u>1?1.15:0
        break
      }
    }
  }
  return map
}
