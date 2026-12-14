function tap(t){
  if(Math.abs(t)>.7)return 0
  const x=t/.235
  return Math.min(1,1.06*Math.exp(-x*x))
}

// 卦盘、星尘和选中后的卦象共用同一组读数。内圈汇集下卦相同的八个频段。
export function updateMeters(signal,levels,octave,tapAge){
  const inner=tap(tapAge-.35),outer=tap(tapAge-.61)
  for(let s=0;s<8;s++){
    let sum=0,peak=0
    for(let i=s*8;i<s*8+8;i++){
      const v=signal[i]
      sum+=v
      peak=Math.max(peak,v)
      levels[i]=Math.max(outer,v)
    }
    octave[s]=Math.max(inner,Math.min(1,.086*sum+.55*peak))
  }
}
