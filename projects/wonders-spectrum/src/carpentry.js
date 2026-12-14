import {T,TAU,attributes,random} from './stage.js'

// 结构坐标以水面为零点。每一段河岸为一个独立的几何体，经过镜头后移到远方。
export function builders(seed){
  const pos=[],type=[],rand=random(seed)
  function face(a,b,c,d,code){
    for(const p of [a,b,d,b,c,d]){
      pos.push(...p);type.push(code)
    }
  }
  function box(x,y,z,w,h,d,code){
    const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2
    const A=[a,c,f],B=[b,c,f],C=[b,c,g],D=[a,c,g],E=[a,e,f],F=[b,e,f],G=[b,e,g],H=[a,e,g]
    face(A,B,F,E,code);face(B,C,G,F,code);face(C,D,H,G,code);face(D,A,E,H,code)
    face(E,F,G,H,code);face(A,D,C,B,code)
  }
  function pole(x,z,y1,y2,r,code){
    for(let i=0;i<8;i++){
      const a=i*TAU/8,b=a+TAU/8
      const p=x+r*Math.cos(a),q=z+r*Math.sin(a),u=x+r*Math.cos(b),v=z+r*Math.sin(b)
      face([p,y1,q],[p,y2,q],[u,y2,v],[u,y1,v],code)
    }
  }
  function lantern(x,y,z,scale){
    const section=[[.01,.32],[.135,.28],[.19,.17],[.205,0],[.19,-.17],[.135,-.28],[.018,-.32]]
    const point=(a,[r,h])=>[x+r*Math.cos(a)*scale,y+h*scale,z+r*Math.sin(a)*scale]
    for(let j=0;j<8;j++){
      const a=j*TAU/8,b=(j+1)*TAU/8
      for(let i=1;i<section.length;i++){
        const p=section[i-1],q=section[i]
        face(point(a,p),point(a,q),point(b,q),point(b,p),i===1||i===6?5:8)
      }
    }
    box(x,y-.44*scale,z,.04,.29*scale,.04,8)
  }
  function roof(x,y,z,r,h){
    // 四坡屋顶的四条斜脊和檐口共用高度函数，屋面与底板之间封边。
    for(let side=0;side<4;side++){
      const a=side*TAU/4,c=Math.cos(a),s=Math.sin(a)
      function tile(u,v,dh=0){
        const corner=Math.pow(Math.abs(u),4)
        const t=v*r
        return [x+t*(c+s*u),y+dh+h*((1-v)**2+.48*corner*v**3+.068*corner+.074*(1-v)),z+t*(s-c*u)]
      }
      for(let i=0;i<16;i++){
        const u=i/8-1,b=u+.125
        for(let k=0;k<6;k++){
          const v=k/6,w=(k+1)/6
          face(tile(u,v),tile(u,w),tile(b,w),tile(b,v),3)
          if(!i)face(tile(-1,v,.043),tile(-1,w,.043),tile(-.96,w,.043),tile(-.96,v,.043),5)
        }
        face(tile(u,1),tile(b,1),tile(b,1,-.15),tile(u,1,-.15),2)
        face(tile(u,1,-.054),tile(b,1,-.054),tile(b,1,-.088),tile(u,1,-.088),6)
        face(tile(u,1,-.15),tile(b,1,-.15),tile(b,.56,-.18),tile(u,.56,-.18),1)
        if(i%2===0)face(tile(u,.66,-.21),tile(u,1,-.17),tile(u+.046,1,-.17),tile(u+.046,.66,-.21),5)
      }
      const end=tile(-1,1,.041)
      pole(end[0],end[2],end[1],end[1]+.29,.035,5)
      if(r>2.4)lantern(end[0],end[1]-.52,end[2],.85)
    }
  }
  function tower(x,z,y,base,floors,height){
    const slope=(floors>4?.086:.093)*base
    for(let j=0;j<floors;j++){
      const r=base-slope*j,b=y+height*j,h=height*.77,wall=r*.62
      box(x,b+.15,z,1.7*r,.3,1.7*r,1)
      box(x,b+.21+h*.46,z,2*wall,h*.89,2*wall,4)
      box(x,b+.23,z,2.1*wall,.28,2.1*wall,2)
      box(x,b+h,z,1.55*r,.22,1.55*r,2)
      for(const d of [-1,1]){
        const e=d*r*.74
        for(let i=-2;i<=2;i++){
          const v=i*r*.367
          pole(x+e,z+v,b+.18,b+h,.081,2)
          if(Math.abs(i)<2)pole(x+v,z+e,b+.18,b+h,.081,2)
          for(let m=0;m<2;m++){
            const w=.27+.19*m
            box(x+e,b+h-.19+.21*m,z+v,w,.21,w,1+m*4)
            if(Math.abs(i)<2)box(x+v,b+h-.19+.21*m,z+e,w,.21,w,1+m*4)
          }
          if(i===-1||i===1)lantern(x+e+d*.24,b+h-.54,z+v,1.05)
        }
        box(x+e,b+.62,z,.099,.12,r*1.61,5)
        box(x,b+.62,z+e,r*1.61,.12,.099,5)
        for(let k=-6;k<=6;k++){
          box(x+e,b+.44,z+k*.12*r,.057,.41,.057,2)
          box(x+k*.12*r,b+.44,z+e,.057,.41,.057,2)
        }
      }
      const last=j===floors-1,top=last?.56*r:.43*height
      roof(x,b+h+.02,z,r,top)
      if(last){
        const c=b+h+top
        pole(x,z,c,c+1.38,.062,5)
        for(let i=0;i<5;i++)box(x,c+.11+i*.19,z,.37-i*.066,.091,.37-i*.066,5)
      }else box(x,b+h+.34,z,r*.81,.81,r*.81,2)
    }
  }
  function bank(length,index){
    for(const d of [-1,1]){
      const x=d*7
      box(11*d,.42,0,8,1.16,length,0)
      box(x,1.06,0,.32,.16,length,5)
      for(let i=-4;i<=4;i++){
        box(x,1.38,i,.125,.79,.125,0)
        box(x,1.78,i,.2,.19,.2,5)
        if(!(i%3)){pole(x,i,1.3,2.56,.036,1);lantern(x,2.6,i,1.04)}
      }
      for(const y of [1.21,1.52])box(x,y,0,.12,.09,length,2)
      const n=1+Math.floor(rand()*2.64)
      tower(d*(10.8+rand()*1.47),0,1,3.25+rand()*.84,n,2.53)
      if(index%2===0)tower(d*17.4,1.4,0,3.52,2+Math.floor(rand()*4),2.88)
    }
  }
  function bridge(){
    function arch(x){return 4.58*Math.sqrt(Math.max(0,1-(x/7.41)**2))}
    for(let i=-24;i<24;i++){
      const a=i*7.26/24,b=(i+1)*7.26/24
      const h=arch(a),k=arch(b)
      const top=5.28-.064*a*a,other=5.28-.064*b*b
      face([a,h,-1],[a,h,1],[b,k,1],[b,k,-1],1)
      face([a,top,-1],[a,top,1],[b,other,1],[b,other,-1],0)
      for(const side of [-1,1]){
        face([a,h,side],[a,top,side],[b,other,side],[b,k,side],0)
        face([a,h,side*1.02],[a,h+.08,side*1.02],[b,k+.08,side*1.02],[b,k,side*1.02],6)
        face([a,top+.57,side],[a,top+.69,side],[b,other+.69,side],[b,other+.57,side],2)
        if(!(i%2))box(a,top+.35,side,.107,.77,.11,2)
        if(!(i%6))lantern(a,top+1.06,side,1.11)
      }
    }
  }
  return {bank,tower,bridge,finish:()=>attributes(new T.BufferGeometry(),{position:[pos,3],kind:[type,1]})}
}
