// 沿实际经过的尾梢位置留下短暂余焰，时间采样与屏幕刷新率分离。
export function createWake(){
  const history=new Float32Array(54*4);
  let elapsed=0;
  const interval=1/33;
  let start=true;
  function record(q,dt,strength){
    if(start){
      for(let i=0;i<54;i++)q.toArray(history,4*i);
      start=false;
    }
    elapsed+=dt;
    if(elapsed>=interval){
      elapsed%=interval;
      history.copyWithin(4,0,history.length-4);
    }
    q.toArray(history,0);
    history[3]=strength;
  }
  return {record,history};
}
