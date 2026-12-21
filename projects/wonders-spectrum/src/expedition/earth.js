import lines from './coast.txt?raw'
import surfaceMap from './earth_atmos_2048.jpg?inline'
import {T,v,group,random,attributes,TAU,uniforms,limb,surface,bodyVertex,bodyFragment,point} from './space.js'

// Natural Earth 1:50m 陆地轮廓。灯火、信号节点和推进器共用同一组地理坐标。
export const hubs=[
  [121,31],[116,40],[114,23],[104,30],[106,29],[126,37],[140,36],[136,35],[121,15],[101,14],
  [104,1],[107,-6],[90,24],[77,29],[73,19],[78,13],[67,25],[55,25],[51,36],[37,56],
  [30,60],[29,41],[31,30],[12,42],[9,45],[2,49],[0,51],[13,52],[5,52],[-4,40],
  [3,6],[37,-1],[28,-26],[18,-34],[151,-34],[145,-38],[115,-32],[175,-37],[-123,49],
  [-122,38],[-118,34],[-112,33],[-96,33],[-98,20],[-90,30],[-80,26],[-87,42],[-79,44],
  [-74,41],[-71,42],[-77,39],[-75,5],[-77,-12],[-58,-35],[-47,-24],[-43,-23],[-71,-33],
  [118,32],[119,26],[121,25],[113,34],[108,34],[88,23],[100,4],[72,31],[67,40],[44,34],
  [4,51],[-85,34],[-83,42],[20,52],[120,36],[115,30],[114,38],[130,33],[135,35],[139,35]
]
export function radial(lon,lat){
  const p=lon*Math.PI/180,q=lat*Math.PI/180
  return v(Math.sin(p)*Math.cos(q),Math.sin(q),Math.cos(p)*Math.cos(q))
}
function cartography(){
  const canvas=document.createElement('canvas'),w=2048,h=1024
  canvas.width=w;canvas.height=h
  const b=canvas.getContext('2d',{willReadFrequently:true})
  b.fillStyle='#000';b.fillRect(0,0,w,h)
  const data=atob(lines)
  let i=0
  function read(){
    let shift=0,acc=0,c
    do{c=data.charCodeAt(i++);acc|=(c&127)<<shift;shift+=7}while(c&128)
    return (acc>>>1)^-(acc&1)
  }
  b.beginPath()
  while(i<data.length){
    let x=0,y=0
    const n=read()
    for(let j=0;j<n;j++){
      x+=read();y+=read()
      if(!j)b.moveTo(x*w/11520,y*h/5760)
      else b.lineTo(x*w/11520,y*h/5760)
    }
    b.closePath()
  }
  b.fillStyle='#f00';b.fill('evenodd')
  b.globalCompositeOperation='lighter'
  b.lineWidth=1.38;b.strokeStyle='#0000b7';b.stroke()
  const map=b.getImageData(0,0,w,h),m=map.data
  const rand=random(23397),sites=[]
  // 以城市群为中心，沿交通走廊生成带状夜灯，再剔除落入海面的点。
  for(const [lon,lat] of hubs){
    const heading=rand()*TAU
    for(let j=0;j<1300;j++){
      const r=rand()**1.93*83,a=heading+Math.PI*(j%2)+.54*Math.sin(j%9)+rand()*.86
      const x=Math.floor((lon+180)/360*w+r*Math.cos(a)),y=Math.floor((90-lat)/180*h+r*.65*Math.sin(a))
      const k=4*(w*y+x)
      if(m[k]>100)m[k+1]=Math.min(255,m[k+1]+Math.floor(41+rand()**3*174))
    }
  }
  while(sites.length<10000){
    const lon=rand()*360-180,lat=Math.asin(rand()*1.7-.73)*180/Math.PI
    const k=4*(w*Math.floor((90-lat)/180*h)+Math.floor((lon+180)/360*w))
    if(m[k]>110)sites.push(radial(lon,lat))
  }
  b.putImageData(map,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=T.RepeatWrapping;tex.anisotropy=4
  return {tex,sites}
}

export function earth(ctx,parent=ctx.scene){
  const root=group(parent)
  const {tex,sites}=cartography()
  const land=new T.TextureLoader().load(surfaceMap)
  land.wrapS=T.RepeatWrapping;land.anisotropy=4
  const u=uniforms({atlas:tex,terrain:land,awake:1,clouds:.77,grid:0,shadow:1,ignition:0})
  const material=ctx.material(bodyVertex,bodyFragment+`
    uniform sampler2D atlas,terrain;
    uniform float awake,clouds,grid,shadow,ignition;
    void main(){
      vec3 n=normalize(norm),V=normalize(eye),l=normalize(globe);
      float facing=sat(dot(n,V)),rim=1.-facing;
      float d=dot(n,sunlight),day=ramp(-.185,.43,d);
      vec2 st=mapUV(l);
      vec3 geo=texture(atlas,st).rgb;
      vec2 p=vec2(st.x*2.,st.y);
      // 经纬展开在极点会把涡流拉成一圈放射线。极区在当地切平面上采样云层。
      float pole=ramp(.86,.984,abs(l.y));
      vec2 cap=l.xz*.327+.5;
      float rock=cloud(p*98.+l.xy*2.);
      if(pole>0.)rock=mix(rock,cloud(cap*98.),pole);
      float coast=geo.b;
      float dry=ramp(.34,.71,cloud(13.*p)+.42*bell((abs(l.y)-.37)*9.));
      vec3 sand=mix(vec3(.038,.11,.095),vec3(.254,.229,.174),dry)*(.46+rock);
      float snow=ramp(.76,1.07,abs(l.y)+.16*(rock-.45));
      vec3 ocean=vec3(.009,.047,.121)*(.89+.6*rock)+vec3(.02,.15,.19)*coast;
      vec3 albedo=mix(mix(ocean,sand,geo.r),vec3(.58,.71,.81),snow);
      vec3 photo=texture(terrain,st).rgb;
      albedo=mix(albedo,photo*photo*vec3(.69,.83,1.03)+ocean*.58,.77);
      vec2 t=p+vec2(-.0019*pathTime,0.);
      vec2 warp=vec2(cloud(t*7.4),cloud(t*8.7+21.));
      vec2 c=t*vec2(49.,63.)+8.*warp+vec2(sin(18.*l.y),0.);
      float sheet=cloud(c);
      float wisp=cloud(c*3.18+2.*sheet);
      float cover=ramp(.465,.89,.6*sheet+.4*wisp+.108*sin(26.*l.y))*clouds;
      float shadowing=ramp(.39,.74,cloud(c+vec2(.18,-.1)))*clouds;
      if(pole>0.){
        vec2 wind=rot(pathTime*.003)*(cap-.5)+.5;
        vec2 polar=wind*51.+5.8*vec2(cloud(wind*7.),cloud(7.*wind+21.));
        float cell=cloud(polar),detail=cloud(polar*3.18+2.*cell);
        cover=mix(cover,ramp(.39,.84,.6*cell+.4*detail)*clouds,pole);
        shadowing=mix(shadowing,ramp(.39,.74,cell)*clouds,pole);
        wisp=mix(wisp,detail,pole);
      }
      vec3 ground=albedo*(1.-.66*shadowing);
      float wet=pow(max(0.,dot(reflect(-sunlight,n),V)),36.)*(1.-geo.r);
      vec3 lit=mix(ground,vec3(.77,.84,.95)*(.51+.69*wisp),cover)+vec3(.61,.75,.92)*wet;
      vec3 col=lit*(.049+shadow*day*(.29+.76*max(0.,d)));
      col+=vec3(.003,.01,.021)+vec3(.006,.027,.055)*(.3+rock)*max(geo.r,grid);
      float band=level(fract(st.x*2.+st.y*.24)*63.);
      float wake=ramp(.0,1.,awake*1.48-.49*length(l-vec3(.76,.43,-.46)));
      float lamps=(1.-.66*day*shadow)*(.33+1.32*wake)*(.76+.55*band)*(1.-.42*cover);
      col+=vec3(1.71,.676,.18)*geo.g*lamps*awake;
      col+=electric*(coast*.33+geo.r*.069)*grid*(.46+band);
      vec2 scale=abs(fract(st*vec2(72.,36.)+.5)-.5);
      col+=ice*.07*grid*exp(-85.*min(scale.x,scale.y))*(.5+band);
      col=mix(col,vec3(.048,.22,.46),(.14+.63*day)*pow(rim,2.1));
      col+=(vec3(.084,.423,1.24)+day*vec3(.46,.49,.38))*pow(rim,5.5)*(.48+1.25*day+.26*ignition);
      col+=vec3(1.,.26,.061)*bell((d+.04)*9.)*pow(rim,2.9)*shadow;
      rgba=vec4(col,1.);
    }`,{...surface,side:T.FrontSide},u)
  ctx.add(new T.SphereGeometry(1,176,112),material,root,T.Mesh,0)
  const atmosphere=limb(ctx,root,[.072,.384,1.02],.094)
  return {root,u,sites,atmosphere}
}

export function engines(ctx,planet){
  const root=group(planet.root),sites=planet.sites
  const u=uniforms({load:1,pressure:0,parallel:0})
  // 一万个地理锚点。喷口、马赫节和尾焰取同一频段和开度。
  const shared=point+`
    in vec3 site;
    uniform float load,pressure,parallel;
    vec3 normal,axis,side,up;
    float f,strength,extent;
    void motor(float id){
      normal=site;
      side=safeAxis(site);up=cross(side,site);
      float band=mod(id,64.);
      float energy=level(band);
      float chain=wave(.41*band/64.);
      f=hash(id+.3);
      vec3 down=normalize(transpose(mat3(modelMatrix))*vec3(.48,-.88,-.08));
      float orient=dot(down,site);
      strength=(.18+.96*energy+.53*chain+.94*pressure)*load;
      strength*=mix(1.,ramp(-.15,.32,orient),parallel);
      axis=normalize(mix(site,down,.87*parallel));
      extent=(.062+.38*pow(f,4.))*(.54+energy+1.17*pressure+.4*chain)*load;
      extent*=1.+1.3*parallel;
    }
  `
  function mount(n,fn){
    const list=new Float32Array(n*3)
    for(let i=0;i<n;i++)sites[fn(i)].toArray(list,3*i)
    const g=attributes(new T.BufferGeometry(),{site:[list,3]})
    g.setDrawRange(0,n)
    return g
  }
  const beacons=mount(10000,i=>i)
  ctx.points(10000,shared+`
    void main(){
      motor(float(gl_VertexID));
      emit(site*1.002,mix(electric,vec3(.6,1.1,1.5),f)*strength*(.29+1.47*f),1.4+2.9*f+pressure);
    }`,{parent:root,geometry:beacons,extra:u,order:6})
  const segments=mount(2048*2,i=>i>>1)
  ctx.add(segments,ctx.material('out vec3 tint;\n'+shared+`
    out vec3 color;
    void main(){
      motor(float(gl_VertexID/2));
      float x=float(gl_VertexID%2);
      gl_Position=project(site*1.001+axis*x*extent);
      color=mix(vec3(.123,.635,1.53),vec3(.02,.093,.37),x)*(.29+.54*f)*strength;
    }`,`in vec3 color;out vec4 rgba;void main(){rgba=vec4(color,1.);}`,{depthTest:true},u),root,T.LineSegments,4)
  const n=141312,grain=mount(n,i=>Math.floor(i/92))
  ctx.points(n,shared+`
    void main(){
      float id=float(gl_VertexID/92);
      motor(id);
      float j=float(gl_VertexID);
      float t=fract(hash(j+3.)+jetSpeed*(.7+f));
      float theta=TAU*hash(j*1.88);
      float cell=sin(22.*t+f*8.);
      float spread=(.0018+t*(.005+.019*t))*(.86+.27*cell);
      vec3 p=site*1.003+axis*extent*t+(side*cos(theta)+up*sin(theta))*spread*hash(j+.43);
      vec3 c=mix(vec3(.24,.82,1.72),vec3(.019,.112,.58),ramp(.01,.54,t));
      emit(p,c*strength*(.125+.34*sq(f))*(1.-t)*(.79-.32*cell),1.07+.78*f+1.13*t+pressure*.63);
    }`,{geometry:grain,parent:root,extra:u,order:7})
  return (load,pressure,parallel=0)=>{
    root.visible=load>.004
    planet.u.ignition.value=u.load.value=load
    u.pressure.value=pressure
    u.parallel.value=parallel
  }
}
