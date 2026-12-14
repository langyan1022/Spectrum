import * as T from 'three'

const turn=2*Math.PI

// 青玉、错金云纹与朱漆使用独立材质。正反两面都保留浮雕。
export function ornament({part,stroke,hoop,relief}){
  function cabochon(x,y,z,w,h,d,kind=5){
    part(new T.SphereGeometry(1,20,13).scale(w,h,d),kind,x,y,z)
  }
  function disc(y,z,r,inner,depth,m){
    const ring=new T.Shape()
    ring.absarc(0,y,r,0,turn)
    const cut=new T.Path()
    cut.absarc(0,y,inner,0,turn,true)
    ring.holes.push(cut)
    relief(ring,depth,m,.002,z)
  }
  // 云头向下回卷，铜边沿镂空的如意纹收进中轴。
  for(const s of [-1,1]){
    const cloud=new T.Shape()
    cloud.moveTo(0,.493)
    cloud.bezierCurveTo(.047*s,.488,.079*s,.453,.103*s,.449)
    cloud.lineTo(.165*s,.438)
    cloud.quadraticCurveTo(.218*s,.423,.218*s,.351)
    cloud.bezierCurveTo(.216*s,.324,.202*s,.307,.192*s,.301)
    cloud.lineTo(.186*s,.329)
    cloud.bezierCurveTo(.163*s,.363,.127*s,.339,.096*s,.343)
    cloud.quadraticCurveTo(.071*s,.344,.054*s,.322)
    cloud.lineTo(0,.238)
    cloud.closePath()
    relief(cloud,.064,1,.006)
    const inset=new T.Shape()
    inset.moveTo(0,.472)
    inset.bezierCurveTo(.061*s,.461,.064*s,.439,.129*s,.429)
    inset.quadraticCurveTo(.212*s,.418,.201*s,.349)
    inset.bezierCurveTo(.161*s,.383,.111*s,.341,.063*s,.354)
    inset.lineTo(0,.267)
    inset.closePath()
    for(const face of [-1,1]){
      relief(inset,.008,5,.003,.039*face)
      function curl(path,r=.004,m=1,z=.049){
        stroke(path.map(([x,y])=>[x*s,y,z*face]),r,m)
      }
      curl([[.041,.439],[.071,.43],[.111,.403],[.139,.407],[.146,.39],[.134,.38],[.121,.388]],.0056,4)
      curl([[.072,.421],[.082,.385],[.118,.366],[.156,.387],[.172,.383],[.197,.352]],.0053)
      curl([[.102,.436],[.168,.419],[.195,.393],[.199,.371]],.0033,4)
      curl([[.042,.463],[.106,.437],[.139,.441],[.154,.452],[.155,.433],[.139,.418]],.0056)
      curl([[.026,.348],[.064,.353],[.041,.325],[.016,.288],[0,.255]],.0053,4)
      curl([[.075,.36],[.064,.342],[.073,.305],[.048,.286],[.048,.312],[.055,.314]],.004)
      cabochon(s*.17,.399,.049*face,.009,.009,.006,3)
    }
  }
  for(const face of [-1,1]){
    const line=(r,t,m,z)=>hoop(0,.395,face*z,r,t,m)
    cabochon(0,.395,face*.039,.081,.079,.024,2)
    line(.075,.006,1,.056)
    line(.063,.0025,4,.061)
    line(.048,.0055,1,.064)
    for(let i=0;i<16;i++){
      const a=i*turn/16
      cabochon(.056*Math.sin(a),.395+.056*Math.cos(a),face*.063,.003,.003,.003,4)
    }
    cabochon(0,.395,face*.064,.044,.044,.014)
    line(.029,.0022,4,.077)
    cabochon(0,.395,face*.078,.018,.018,.009,3)
  }
  // 朱漆与乌青编绳交叠，金箍间露出漆色。
  part(new T.CylinderGeometry(.031,.035,.373,28),6,0,.663)
  for(const side of [-1,1]){
    const path=[]
    for(let j=0;j<=160;j++){
      const u=j/160,a=turn*u*5*side
      path.push([Math.cos(a)*(.035-.004*u),.519+u*.297,Math.sin(a)*(.035-.004*u)])
    }
    stroke(path,.007,5)
    stroke(path.map(([x,y,z])=>[x*1.18,y,z*1.18]),.0018,1)
  }
  for(const [y,r,h,kind] of [[.474,.06,.025,1],[.498,.047,.025,5],[.521,.047,.008,1],
    [.546,.039,.009,1],[.79,.037,.009,1],[.815,.043,.009,1],[.831,.041,.022,5],[.853,.055,.025,1]]){
    part(new T.CylinderGeometry(r*.96,r,h,24),kind,0,y)
    part(new T.TorusGeometry(r*.96,.0033,8,32).rotateX(Math.PI/2),4,0,y+h*.5)
  }
  // 古玉璧中央透空，圆周上饰八枚卷云。
  const top=.937
  disc(top,0,.081,.035,.035,5)
  for(const face of [-1,1]){
    hoop(0,top,.018*face,.081,.0052,1)
    hoop(0,top,.019*face,.073,.0019,4)
    hoop(0,top,.019*face,.035,.0046,1)
    for(let i=0;i<8;i++){
      const a=i*turn/8
      const path=[[0,.043],[.19,.048],[.39,.066],[.64,.062],[.69,.05],[.5,.047],[.47,.054]]
      stroke(path.map(([v,r])=>[r*Math.cos(a+v),top+r*Math.sin(a+v),.021*face]),.0037,1)
    }
  }
  for(const side of [-1,1]){
    stroke([[0,.841,.013],[.052*side,.86,.018],[.077*side,.886,.019],[.068*side,.902,0]],.0054,1)
  }
  stroke([[.032,.942,-.028],[.029,.942,.028],[.061,.928,.032],[.088,.927,.021],[.081,.932,-.025],[.032,.942,-.028]],.006,6)
  stroke([[.025,.949,-.034],[.027,.949,.024],[.058,.951,.031],[.097,.925,.023]],.004,6)
  cabochon(.094,.925,.02,.014,.014,.014,1)
}
