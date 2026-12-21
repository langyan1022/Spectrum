import {T,attributes} from '../stage.js'
import {skyLight} from './brush.js'

// 按观天图上北下南、左东右西安放。各宿采用局部示意坐标，同一条折线的分支用节点编号连接。
// 从北方斗宿顺时针，每七宿对应一象。最后两组为月心的北极、四辅，不计入二十八宿。
const paths=[
  ['斗',[1,0,4,1,4,4,1,5,0,8,0,11]],
  ['牛',[1,0,0,2,1,4,3,2,1,9,3,8],[[0,2,4,5],[1,2,3]]],
  ['女',[0,0,3,2,3,7,0,7],[[0,1,2]]],
  ['虚',[1,0,0,6]],
  ['危',[0,0,3,3,0,6]],
  ['室',[1,0,0,6]],
  ['壁',[0,0,0,6]],
  ['奎',[5,0,3,0,1,2,0,3,2,4,3,5,5,5,6,6,8,6,10,6,12,5,13,4,12,3,11,2,9,2,7,1]],
  ['娄',[0,2,5,3,8,0]],
  ['胃',[0,0,2,3,5,0]],
  ['昴',[4,0,1,0,1,2,3,3,4,5,0,6,0,4],[[0,1,2,3,4,5,6]]],
  ['毕',[0,1,2,1,5,2,9,0,3,4,1,6,0,8,-1,11],[[0,1,2,3],[2,4,5,6,7]]],
  ['觜',[0,0,2,1,0,3],[[0,1,2,0]]],
  ['参',[0,1,4,2,9,0,4,4,5,6,1,8,10,8,6,4,7,3,8,2],[[0,1,2],[1,3,4,5],[4,6],[7,8,9]]],
  ['井',[1,0,5,0,1,3,5,3,0,6,5,6,0,9,5,9],[[0,2,4,6],[1,3,5,7],[2,3],[4,5]]],
  ['鬼',[0,2,2,4,4,2,2,0,2,2],[[0,1,2,3]]],
  ['柳',[0,6,3,6,5,5,6,4,8,4,9,3,9,0,7,0]],
  ['星',[2,0,0,2,2,4,4,3,2,10,2,12,3,14],[[0,1,2,3,0],[2,4,5,6]]],
  ['张',[0,0,2,2,4,1,4,4,2,4,6,6],[[0,1,2,3,4,1],[3,5]]],
  ['翼',[5,0,8,0,10,1,12,1,15,2,10,4,9,3,9,5,7,6,3,6,11,7,14,7,9,8,8,10,5,11,8,12,10,13,6,13,3,13,0,12,12,14,15,15],
    [[0,1,2,3,4],[2,5,6],[5,7,8,9],[7,10,11],[10,12,13,14,15,16,17,18,19],[16,20,21]]],
  ['轸',[2,0,5,3,3,6,0,4,2,9],[[0,1,2,3],[2,4]]],
  ['角',[0,0,7,0]],
  ['亢',[0,0,2,4,6,4,9,0]],
  ['氐',[0,0,5,0,5,4,0,4],[[0,1,2,3,0]]],
  ['房',[0,0,3,2,5,2,9,0]],
  ['心',[0,0,2,1,3,4]],
  ['尾',[3,0,6,1,4,2,0,3,1,6,3,6,7,6,3,9,5,10],[[1,2],[3,4,5,6],[7,8]]],
  ['箕',[0,3,3,0,7,0,7,5]],
  ['',[-9,0,-7,.55,-5,.55,-3,.2,1,0]],
  ['',[-.6,-3.4,2.4,-1.75,2.8,1.4,.4,2.8]]
]

function atlas(){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const c=canvas.getContext('2d')
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  c.font='50px "STKaiti","KaiTi","Songti SC","SimSun",serif'
  paths.forEach(([label],i)=>c.fillText(label,32+64*(i%8),34+64*Math.floor(i/8)))
  const tex=new T.CanvasTexture(canvas)
  tex.flipY=false
  return tex
}

export function mansions(ctx){
  const stars=[],links=[],names=[]
  paths.forEach(([label,xy,lines],id)=>{
    const first=stars.length/4
    const x=xy.filter((_,i)=>i%2===0),y=xy.filter((_,i)=>i%2!==0)
    const center=a=>(Math.max(...a)+Math.min(...a))/2
    const range=a=>Math.max(...a)-Math.min(...a)
    const scale=.115/Math.max(range(x),range(y),6)
    for(let i=0;i<x.length;i++){
      if(label)stars.push((x[i]-center(x))*scale,(center(y)-y[i])*scale,id,i)
      else stars.push(x[i]+3,-y[i],id,i)
    }
    for(const line of lines||[x.map((_,i)=>i)]){
      for(let j=1;j<line.length;j++)links.push(first+line[j-1],first+line[j])
    }
    if(label)names.push(0,0,id,-1)
  })
  const space=ctx.u.skyHeight
  const extra={letters:{value:atlas()}}
  const vert=skyLight+`
    uniform float travel;
    in vec4 mark;
    out vec3 light;
    out vec2 cell;
    void main(){
      float id=mark.z,stepIndex=mod(id,7.);
      int family=int(id/7.);
      const vec3 colors[4]=vec3[](vec3(.36,.65,1.),vec3(1.,.88,.64),vec3(1.,.43,.17),vec3(.19,.95,.8));
      const float start[4]=float[](0.,16.,48.,32.);
      int zone=min(family,3);
      float offset=floor(stepIndex*16./7.);
      float bin=start[zone]+offset;
      float tone=max(level(bin),level(bin+1.));
      if(floor((stepIndex+1.)*16./7.)-offset>2.)tone=max(tone,level(bin+2.));
      float pass=bell(5.*sin((stepIndex-.77*travel-1.44*float(zone))*.4488));
      float fire=bell((stepIndex-6.1*pull)*1.5)*pull+.77*release;
      vec3 color=mix(colors[zone],ivory,.21+.4*pass);
      float px=min(viewport.x,viewport.y*skyHeight)*.5;
      vec2 ndc;
      if(family<4){
        float a=(id-3.)*TAU/28.;
        vec2 dir=vec2(sin(a),cos(a));
        vec2 ext=vec2(.845,.792*skyHeight);
        vec2 local=mark.xy*px;
        if(mark.w<0.)local+=dir*max(px*.112,17.*pixels);
        ndc=dir*ext+local*2./viewport;
        ndc.y-=projectionMatrix[2][1];
        ndc+=.007*vec2(sin(.21*pathTime+a),cos(.19*pathTime-a))+.026*look.xy;
      }else{
        vec2 poleXY=rot(.13*travel)*mark.xy*.45;
        vec3 pole=vec3(poleXY,.05)+moonPos;
        vec4 projected=project(pole);
        ndc=projected.xy/projected.w;
        color=ivory;pass=.46;fire=pull+release;tone=charge;
      }
      gl_Position=vec4(ndc,.999,1.);
      float pulse=.56+.62*tone+.37*pass+.52*fire;
      light=color*pulse*(family==4?1.4:1.);
      cell=vec2(mod(id,8.),floor(id/8.));
      float mainStar=step(mark.w,.1);
      gl_PointSize=(7.3+2.2*mainStar+2.3*tone+1.9*fire)*pixels;
      if(mark.w<0.){
        gl_PointSize=clamp(.063*px,16.*pixels,27.*pixels)+tall*3.6*pixels;
        light=mix(color,ivory,.57)*(.58+.34*tone+.71*pass+.64*fire);
      }else light*=.85+.18*mainStar+.23*shine(.231*id+.113*mark.w);
      float ignite=birth-.064*stepIndex-.112*float(zone);
      float intro=bell((ignite-.46)*2.7);
      light*=ramp(-.09,.29,ignite)*(1.+3.3*intro+.41*ramp(4.,1.5,birth));
      if(mark.w>=0.)gl_PointSize*=1.+.49*intro;
    }`
  const g=attributes(new T.BufferGeometry(),{mark:[stars,4]})
  g.setDrawRange(0,stars.length/4)
  const lines=new T.BufferGeometry().setAttribute('mark',g.getAttribute('mark')).setIndex(links)
  const add=(geometry,type,fs)=>ctx.add(geometry,ctx.material(vert,
    'in vec3 light;in vec2 cell;out vec4 rgba;'+fs,{},extra),ctx.scene,type,1)
  add(lines,T.LineSegments,'void main(){rgba=vec4(light*.32,1.);}')
  add(g,T.Points,`
    void main(){
      vec2 st=gl_PointCoord*2.-1.;
      float r=length(st);
      float crossLight=bell(14.*min(abs(st.x),abs(st.y)))*bell(r*2.5);
      rgba=vec4(light*(1.88*bell(r*4.87)+.23*bell(r*2.2)+.66*crossLight),1.);
    }`)
  const letters=attributes(new T.BufferGeometry(),{mark:[names,4]})
  letters.setDrawRange(0,names.length/4)
  add(letters,T.Points,`
    uniform sampler2D letters;
    void main(){
      float a=texture(letters,(cell+gl_PointCoord)/vec2(8.,4.)).a;
      rgba=vec4(light*a,1.);
    }`)
  return height=>{space.value=height}
}
