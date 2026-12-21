import {T,group,attributes,uniforms,point,score,place,mix,windowed} from './space.js'
import {exchange} from './exchange.js'
import {earth,hubs,radial} from './earth.js'

// 线路在地球本地坐标生成，缩放旋转后仍与沿海节点重合。
export function connections(ctx,planet){
  const root=group(planet.root),u=uniforms({current:1,signal:1})
  const cities=hubs.map(p=>radial(...p))
  const cables=[],unique=new Set()
  for(const [i,p] of cities.entries()){
    const byDistance=cities.map((n,j)=>[p.distanceTo(n),j]).sort((a,b)=>a[0]-b[0])
    for(const k of [1,2,3,5,11,19]){
      const [d,j]=byDistance[k]
      const key=Math.min(i,j)*1000+Math.max(i,j)
      if(unique.has(key)||d<.025)continue
      unique.add(key)
      cables.push([i,j,d])
    }
  }
  const path=[],tags=[],indices=[]
  cables.forEach(([i,j,d],k)=>{
    for(let l=0;l<=48;l++){
      const t=l/48,p=cities[i].clone().lerp(cities[j],t).normalize()
      const h=.003+d*(.041+.16*((k*73%127)/127))*Math.sin(Math.PI*t)
      const offset=path.length/3
      if(l)indices.push(offset-1,offset)
      path.push(...p.multiplyScalar(1+h).toArray())
      tags.push(k%64,t,k*.67,1-p.dot(cities[0]))
    }
  })
  const g=attributes(new T.BufferGeometry(),{path:[path,3],meta:[tags,4]})
  const code=score+`
    in vec3 path;
    in vec4 meta;
    uniform float current,signal;
    out vec3 color;
    void main(){
      float t=meta.y;
      float a=fract(meta.z*.31+jetSpeed*(.25+.24*fract(meta.z)));
      float packet=bell((t-a)*18.);
      float node=float(t<.008||t>.992);
      float strength=level(meta.x);
      float live=ramp(-.01,.21,current*2.38-meta.w+.11*strength);
      vec3 p=path*(1.+(length(path)-1.)*.41*strength);
      gl_Position=project(p);
      vec3 c=mix(vec3(.019,.346,.513),vec3(.09,1.018,.943),packet);
      c=mix(c,vec3(1.36,.57,.112),sat(node+packet*strength));
      color=c*(.61+1.13*packet+.61*node)*(.64+strength+.49*hit)*signal*live;
      gl_PointSize=clamp(pixels*(1.13+packet*3.9+node*2.18),1.,12.);
    }`
  const lines=new T.BufferGeometry().setIndex(indices)
  for(const [key,attr] of Object.entries(g.attributes))lines.setAttribute(key,attr)
  g.setDrawRange(0,path.length/3)
  ctx.add(lines,ctx.material(code,`in vec3 color;out vec4 rgba;void main(){rgba=vec4(color*.49,1.);}`,{depthTest:true},u),root,T.LineSegments,6)
  ctx.add(g,ctx.material(code,`in vec3 color;out vec4 rgba;void main(){vec2 x=gl_PointCoord-.5;rgba=vec4(color*exp(-dot(x,x)*17.),1.);}`,{depthTest:true},u),root,T.Points,7)
  // 星链绕地球运行，只有飞到地面站上空才建立下行链路。
  const geo=new T.BufferGeometry()
  const data=[],anchors=[]
  function segment(i,pt){
    data.push(i,...pt)
    anchors.push(...cities[i*5%cities.length].toArray())
  }
  for(let i=0;i<18;i++){
    for(let k=0;k<60;k++){
      for(const t of [k,k+1])segment(i,[t/60,0,1])
    }
    for(const side of [-1,1]){
      for(const x of [.018,.038,.058,.078]){
        segment(i,[x*side,-.014,0]);segment(i,[x*side,.014,0])
      }
      for(const y of [-.014,0,.014]){
        segment(i,[.018*side,y,0]);segment(i,[.078*side,y,0])
      }
    }
    segment(i,[-.016,0,0]);segment(i,[.016,0,0])
    segment(i,[0,-.02,0]);segment(i,[0,.02,0])
    segment(i,[0,0,2]);segment(i,[1,0,2])
  }
  attributes(geo,{design:[data,4],hub:[anchors,3]})
  geo.setDrawRange(0,anchors.length/3)
  ctx.add(geo,ctx.material(score+`
    in vec4 design;in vec3 hub;out vec3 light;
    uniform float current,signal;
    void main(){
      float id=design.x,plane=floor(id/6.),band=level(id*3.53);
      float a=id*TAU/6.+travel*(.153+.063*plane)*mix(1.,-1.,step(1.5,plane));
      float line=design.w;
      if(line==1.)a-=design.y*TAU/6.;
      float tilt=plane*.82-.91;
      vec3 radial=vec3(cos(a),0.,sin(a));
      vec3 q=radial*(1.24+plane*.096);
      if(line<.5)q+=vec3(-sin(a)*design.y,design.z,cos(a)*design.y);
      q.yz=rot(tilt)*q.yz;
      q.xy=rot(tilt*.97+.31)*q.xy;
      float link=ramp(1.,1.25,dot(hub,q));
      if(line>1.5)q=mix(q,hub*1.008,design.y);
      gl_Position=project(q);
      vec3 c=mix(electric,ice,.31+.67*band);
      if(line<.5)c=mix(ice,ivory,step(abs(design.y),.018))*(.84+band);
      if(line==1.)c*=.27*(1.-design.y);
      if(line>1.5)c=ivory*link*(.46+band);
      light=c*signal*sq(current);
    }`,`in vec3 light;out vec4 rgba;void main(){rgba=vec4(light,1.);}`,{depthTest:true},u),root,T.LineSegments,6)
  return (power,signal)=>{
    root.visible=signal>.001
    u.current.value=power
    u.signal.value=signal
    planet.u.grid.value=signal
  }
}

export function relay(ctx){
  const planet=earth(ctx),send=connections(ctx,planet),station=exchange(ctx)
  ctx.u.flare.value=.14
  return ({s,t,portrait:h,power})=>{
    const orbit=windowed(-1.46,.89,3.71,6.43,t)
    const depth=1-orbit,r=mix(4.05,10.76,depth)
    place(planet.root,0,depth*(10.85+1.48*h),-1.39-17.01*depth,r)
    planet.root.rotation.set(.37,-1.948+.33*Math.sin(.342*s.path)+.053*s.path,-.33,'ZXY')
    planet.u.shadow.value=.098+.34*power
    planet.u.clouds.value=.126
    planet.u.awake.value=.19+.78*orbit+.1*s.bass
    send(.23+.73*orbit+.13*s.charge,.58+.71*orbit)
    station(planet,depth)
    ctx.u.dim.value=.88-.78*depth
    return {d:14.81-1.63*depth,pitch:.18*depth,fit:.98,yaw:.125*Math.sin(.31*s.path)}
  }
}
