// 量取 Muybridge《Tigress walking》连续摄影的背、肩、腹轮廓。
// 逐帧以地面为基准消去镜头竖移。单位为 400×238 的半尺寸帧像素。
// https://commons.wikimedia.org/wiki/File:Tigress_walking_1884~1886.gif
const outline=[
  // 地面、臀背、腰背、肩峰、收腹点、胸腹
  [198,36,35,39,103,122],[201,40,39,44,111,124],[199,43,42,45,112,129],
  [202,47,44,48,115,126],[202,47,42,44,109,126],[202,49,43,46,117,125],
  [201,50,44,49,101,127],[208,58,51,57,110,132],[209,55,50,52,107,133],
  [206,60,56,57,116,140],[207,63,57,63,114,135],[205,57,55,62,111,136]
].map(([ground,...row])=>row.map(y=>(ground-y)/33))
// 从前后掌离地到再次接触，记录水平净位移、抬爪高度、腕部屈伸、脚掌转角。
// 遮挡处按对侧相邻帧补全。落地一段由逆运动学稳住世界坐标。
const paw=[
  [[0,0,-.16,0],[.044,12,.19,.89],[.21,23,.61,1.27],[.53,28,.39,1.04],[.82,19,-.21,.29],[.98,8,-.66,-.07],[1,0,-.78,0]],
  [[0,0,.12,0],[.065,10,.23,.93],[.29,22,.1,1.1],[.61,24,-.27,.91],[.88,17,-.5,.35],[.99,8,-.74,.08],[1,0,-.77,0]]
]
// IFAW 影像 51.15–52.72 秒的侧前方腾跃（CC BY 3.0），按头宽归一化前掌相对肩部的伸展。
// https://commons.wikimedia.org/wiki/File:Tiger_Release_in_Far_East_Russia.webm
const reach=[.04,.02,.01,.051,.178,.321,.583,.892,1,.967,.886,.802]
function sample(rows,u,k,loop=false){
  const f=(loop?rows.length:rows.length-1)*u,i=Math.floor(f),t=f-i
  const at=j=>{
    const row=rows[loop?(j+rows.length)%rows.length:Math.max(0,Math.min(rows.length-1,j))]
    return k===null?row:row[k]
  }
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
export function profile(u){
  const f=u-Math.floor(u)
  const [hip,back,crest,loin,chest]=outline[0].map((_,k)=>sample(outline,f,k,true))
  return {hip:hip-1.12,back:back-1.06,crest:crest-1.14,loin:(back-loin)/1.96,chest:(crest-chest)/2.31}
}
export function pawArc(rear,u){return paw[0][0].map((_,i)=>sample(paw[+rear],u,i))}
export const extension=t=>sample(reach,t,null)
