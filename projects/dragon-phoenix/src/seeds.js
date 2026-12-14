// 每段按长度和椭圆半径分配粒子。随机序列固定在局部坐标，转身时保持原来的分布。
const size=64;
export function seeds(forms,atlas,bird){
  const rows=[],density=bird?9150:12200;
  const weight=[1.28,1.81,2.16,0,8,0,.57,.06,2.6,1.17,.64,.96,.72,.96,.61,.77,.55];
  const radius=i=>.5*(Math.hypot(atlas[i+4],atlas[i+5],atlas[i+6])+Math.hypot(atlas[i+8],atlas[i+9],atlas[i+10]));
  for(const {offset,steps,kind,tag} of forms){
    if(!weight[kind])continue;
    for(let i=0;i<steps;i++){
      const at=12*(offset+i);
      const r=.5*(radius(at)+radius(at+12));
      const ds=Math.hypot(atlas[at]-atlas[at+12],atlas[at+1]-atlas[at+13],atlas[at+2]-atlas[at+14]);
      const width=Math.max(.014,r);
      const mass=weight[kind]*width*ds;
      const desired=mass*density;
      const packets=Math.max(1,Math.ceil(desired/size));
      for(let k=0;k<packets;k++){
        rows.push(offset+i,i,steps,tag,kind,r,desired/(packets*size),(k+.5)/packets);
      }
    }
  }
  return {data:new Float32Array(rows),size,count:rows.length/8};
}
