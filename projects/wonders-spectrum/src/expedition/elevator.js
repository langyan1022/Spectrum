import {T,group,uniforms,place,point,score,ease,windowed,mix} from './space.js'
import {earth} from './earth.js'
import {draft} from './draft.js'

import {cabin,banks,bundles} from './grips.js'
import {convoy} from './convoy.js'
import {waystations} from './waystations.js'
import {ark} from './ark.js'
import {pier,ignitionCloud} from './port.js'

function cables(ctx,parent,u){
  // 分段投影碳纤维束。线宽保留在屏幕空间，近处可以看到绞向和箍带掠过。
  const count=bundles.length*6*56
  const cable=new T.BufferGeometry()
  cable.setAttribute('position',new T.BufferAttribute(new Float32Array(count*6),3))
  ctx.add(cable,ctx.material(score+`
    uniform float airflow,assist,ceiling;
    uniform vec2 guides[${bundles.length}];
    out vec3 color;
    void main(){
      int i=gl_VertexID/2;
      int id=i/336;
      int strand=(i/56)%6;
      float y=(float(i%56+gl_VertexID%2)-28.)*3.4;
      float angle=TAU*float(strand)/5.+.19*(y+airflow);
      vec2 xz=guides[id]+vec2(cos(angle),sin(angle))*(strand<5?.085:.0);
      float end=ceiling+(id<4?1.8:14.4);
      y=min(y,end);
      xz*=1.-.319*ramp(ceiling-3.,ceiling+14.,y)*step(4.,float(id));
      vec3 pos=vec3(xz.x,y,xz.y);
      gl_Position=project(pos);
      float distanceFade=min(1.,12./max(.1,gl_Position.w));
      vec3 tint=strand==1?vec3(1.,.456,.129):mix(electric,ice,float(strand)/6.);
      float signal=bell((fract((airflow+y)*.073+.11*float(id))-.5)*9.);
      float glow=.28+.43*signal+.22*level(mod(float(id)*4.53,64.))+.08*assist;
      color=tint*glow*distanceFade*ramp(86.,26.,abs(y))*(id<4?1.:.34)*ramp(.1,2.,gl_Position.w);
    }`,`in vec3 color;out vec4 rgba;void main(){rgba=vec4(color,1.);}`,{depthTest:true},u),parent,T.LineSegments,4)
  ctx.points(48100,point+`
    uniform vec2 guides[${bundles.length}];
    uniform float airflow,assist,ceiling;
    void main(){
      int id=gl_VertexID%${bundles.length};
      float y=fract(aSeed.x-airflow*.024)*41.6667-20.8333;
      float line=fract(aSeed.x*8.);
      float marker=step(.983,line);
      float a=TAU*aSeed.y;
      float r=.083+.034*aSeed.z+.11*marker;
      vec2 p=guides[id]+r*vec2(cos(a),sin(a));
      float rate=level(mod(float(id)*5.,64.));
      vec3 col=mix(vec3(.09,.42,1.1),vec3(1.43,.47,.096),step(.84,line));
      float intensity=(.17+.24*rate+.65*marker+.28*assist)*ramp(19.,8.,abs(y));
      emit(vec3(p.x,y,p.y),col*intensity*(id<4?1.:.44)*ramp(ceiling+2.,ceiling+.25,y),1.31+1.21*marker+.52*assist);
    }`,{extra:u,parent,order:5,seed:732})
  ctx.points(38800,point+`
    uniform vec2 guides[${bundles.length}];
    uniform float airflow,assist,ceiling;
    void main(){
      int id=gl_VertexID%4;
      float t=fract(aSeed.x+airflow*.29);
      float a=aSeed.z*TAU;
      float f=level(63.*aSeed.y);
      float r=.107+(.029+.61*t*t)*sqrt(aSeed.w);
      float y=-.594-t*(.64+.86*f+2.48*assist+.39*kick);
      vec2 p=guides[id]+r*vec2(cos(a),sin(a));
      p+=sign(guides[id])*vec2(.566,.521);
      vec3 c=mix(vec3(.062,.32,1.21),vec3(.43,.91,1.47),aSeed.w);
      if(aSeed.y>.88)c=mix(ivory,copper,t);
      vec3 pos=vec3(p.x,y,p.y);
      float span=clamp(16./max(1.,project(pos).w),.19,1.);
      emit(pos,c*(.37+.55*f+.67*assist)*sq(1.-t)*ramp(0.,.31,assist)*span,1.42+.65*aSeed.y);
    }`,{parent,extra:u,order:7,seed:9187})
}

function seaPort(ctx,parent){
  const pad=draft(ctx,parent,'elevator',{anchor:[-.12,1.41],towerPiers:[-.28,1.46],
    stationService:[-.36,1.04],stationTrim:[.49,1.32]},{gain:.86,ghost:.049,dust:2,shade:.29,detail:49})
  pad.root.scale.set(1.75,1.24,1.75)
  pad.root.rotation.y=Math.PI/3
  pier(ctx,pad.root)
  const sets=draft(ctx,parent,'elevator',{launchBanks:[.38,1.04]},{gain:1.09,detail:43,ghost:.04})
  const launchers=banks.map(([x,z],i)=>{
    const g=i?sets.root.clone():sets.root
    if(i)parent.add(g)
    g.position.set(x,0,z)
    return g
  })
  const u=uniforms({harbour:1})
  const vapour=ignitionCloud(ctx,sets.root)
  const sea=new T.PlaneGeometry(420,420)
  sea.rotateX(-Math.PI/2)
  ctx.add(sea,ctx.material(score+`
    in vec3 position;out vec2 plane;
    void main(){
      plane=position.xz;
      gl_Position=project(position);
    }`,score+`
    in vec2 plane;out vec4 rgba;
    uniform float harbour;
    void main(){
      float d=length(plane);
      vec2 swell=plane*vec2(.41,1.78)+vec2(0.,.43*time);
      float wind=fb(swell+.39*field(plane*.59));
      float crest=pow(ramp(.42,.92,wind),2.);
      float foam=bell(2.2*(d-10.9-.24*sin(travel*5.+d)))*wind;
      float phi=atan(plane.y,plane.x);
      float piers=sq(sat(sin(3.*phi+4.7*wind*.032+PI)));
      float ripples=field(swell*3.+wind);
      vec3 sky=vec3(.24,.36,.52)*(.3+.64*wind);
      vec3 col=mix(vec3(.002,.022,.053),sky,.11+.43*crest);
      col+=vec3(.22,.64,1.1)*(foam+.53*crest*bell((d-11.)*.231));
      col+=vec3(1.,.41,.095)*crest*bell((plane.x-3.13-1.04*wind)*.73);
      col+=vec3(.16,.48,.91)*(.19+.82*ripples)*crest*pow(piers,9.)*ramp(31.,13.,d);
      col+=vec3(1.1,.48,.16)*sq(crest)*sq(piers)*ramp(18.,9.,d);
      rgba=vec4(col,harbour*ramp(117.,14.,d));
    }`,{depthTest:true,depthWrite:true,blending:T.NormalBlending},u),pad.root,T.Mesh,0)
  ctx.points(18400,point+`
    void main(){
      float a=aSeed.x*TAU;
      float sector=floor(64.*aSeed.x);
      float t=fract(aSeed.y+.24*jetSpeed);
      float r=10.67+pow(t,.67)*1.88;
      vec3 p=vec3(r*cos(a),.15+sin(t*PI)*aSeed.w*(.35+.91*kick),r*sin(a));
      vec3 col=mix(ice,ivory,step(.92,aSeed.z));
      emit(p,col*(.22+.51*level(sector))*sq(1.-t),1.37+.92*aSeed.w);
    }`,{seed:154,parent:pad.root,order:7})
  return (launch,f)=>{
    pad.root.position.set(.44,-8.32-63*launch,-7.25)
    for(const row of launchers){row.position.y=pad.root.position.y;row.visible=launch<1}
    pad.root.visible=launch<1
    vapour.value=windowed(.075,.099,.124,.163,f)
    u.harbour.value=1-ease(.43,.98,launch)
  }
}

export function skyLift(ctx,departed=false){
  const frame=group(ctx.scene),car=cabin(ctx,frame)
  const port=departed?null:seaPort(ctx,frame)
  const dock=departed?null:ark(ctx,frame)
  const u=uniforms({cloudLevel:1,airflow:0,assist:0,brake:0,ceiling:180,guides:bundles})
  const traffic=convoy(ctx,frame,car,u)
  const stations=departed?null:waystations(ctx,frame)
  cables(ctx,frame,u)
  const rain=new T.BufferGeometry()
  rain.setAttribute('position',new T.BufferAttribute(new Float32Array(3900*6),3))
  ctx.add(rain,ctx.material(score+`
    uniform float airflow,assist,cloudLevel;
    out vec3 streak;
    void main(){
      float i=float(gl_VertexID/2),tail=float(gl_VertexID%2);
      float dx=hash(i+18.);
      vec3 p=vec3(39.*(dx-.5),fract(hash(i+1.)-airflow*.023)*56.-28.,hash(i+3.)*26.-17.);
      p.y-=tail*(.22+assist*2.1+.76*kick)*(.3+hash(i));
      gl_Position=project(p);
      streak=mix(ice,ivory,hash(i*4.))*(.14+.3*assist)*(1.-tail)*cloudLevel;
    }`,`in vec3 streak;out vec4 rgba;void main(){rgba=vec4(streak,1.);}`,{depthTest:true},u),frame,T.LineSegments,5)
  ctx.points(1820,point+`
    uniform float airflow,cloudLevel;
    void main(){
      float t=fract(aSeed.x-airflow*.0096);
      vec3 p=vec3(44.*(aSeed.y-.5),t*59.-29.,29.*aSeed.z-21.);
      vec4 clip=project(p);
      gl_Position=clip;
      gl_PointSize=clamp(pixels*(168.+351.*aSeed.w)*12./max(2.,clip.w),1.,447.);
      float intensity=(.014+.039*aSeed.w)*(1.+.74*attack)*cloudLevel;
      tint=mix(vec3(.21,.36,.61),vec3(.89,.83,.72),aSeed.y*.7)*
        intensity*ramp(1.,6.,clip.w)*ramp(1.6,7.8,abs(p.x)+.33*abs(p.z))*sin(PI*t);
    }`,{parent:frame,seed:435,extra:u,order:2,fragment:`
      in vec3 tint;out vec4 rgba;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float radius=dot(d,d);
        if(radius>.249)discard;
        float detail=field(gl_FragCoord.xy*.022+.025*time);
        rgba=vec4(tint*exp(-14.*radius)*(.78+.41*detail),1.);
      }`})
  let height=0
  return (s,reveal,assist,appear=1,phase)=>{
    frame.visible=appear>.001
    if(!frame.visible)return
    const launch=phase?.launch??1
    const stop=phase?.stop??0
    height+=s.dt*(2.76+3.92*s.bass+2.54*s.kick+12.27*assist)*ease(0,.32,launch)*(1-stop)
    u.airflow.value=height
    u.brake.value=stop
    u.ceiling.value=phase?.gap??180
    u.assist.value=assist
    u.cloudLevel.value=(1.-reveal)*appear*(phase?.cloud??1)
    if(departed){
      frame.position.set(-1.24*reveal,.47*reveal,.74*reveal)
      frame.rotation.set(mix(.335,-.77,reveal),-.52+.22*Math.sin(.27*s.path),.28+.15*reveal,'ZXY')
      frame.scale.setScalar((1.03-.46*reveal)*appear)
    }else{
      frame.rotation.set(phase.tilt,phase.turn,phase.roll,'ZXY')
      port(launch,phase.f)
      dock(phase.gap,phase.grip)
      stations(phase)
    }
    traffic(s,height,phase)
  }
}

// 将点火、破云和接站锚定在附近的强段。高度直接按播放头求值，拖动进度可从任意一幕接续。
function ascent(a){
  const duration=a.duration||84
  const marks=[0,.096,.218,.352,.426,.555,.64,.755,.882,.935,1]
  const anchors=marks.map((mark,i)=>{
    const target=mark*duration
    if(i===0||i===marks.length-1)return target
    const room=Math.min(mark-marks[i-1],marks[i+1]-mark)*duration*.41
    for(const list of [a.crescendos,a.accents]){
      let best=null
      for(const hit of list||[]){
        const dist=Math.abs(hit.time-target)
        if(dist<room&&(!best||hit.power-.38*dist/room>best.score))
          best={time:hit.time,score:hit.power-.38*dist/room}
      }
      if(best)return best.time
    }
    return target
  })
  const colors=['#8bcadd','#f3bc6d','#81bded','#b8e7ff','#8aafff','#ac91ea','#ebc289','#e9a56b','#72dfc9','#9ec5ff']
  const sections=colors.map((color,i)=>({start:anchors[i],color}))
  return {sections,at(time){
    let i=0
    while(i<marks.length-2&&time>=anchors[i+1])i++
    const t=Math.min(1,Math.max(0,(time-anchors[i])/(anchors[i+1]-anchors[i])))
    return {f:mix(marks[i],marks[i+1],t),i}
  }}
}

export function elevator(ctx){
  const planet=earth(ctx),car=skyLift(ctx)
  const {u}=ctx
  const aim=new T.Vector3(),rotation=new T.Euler()
  let timeline,previous,beats,duration,accents
  function play({s,a,t,portrait:h}){
    if(!timeline||previous!==a.revision||duration!==a.duration||beats!==a.crescendos||accents!==a.accents){
      timeline=ascent(a);play.sections=timeline.sections
      previous=a.revision;duration=a.duration;beats=a.crescendos;accents=a.accents
    }
    const {f,i}=timeline.at(a.position||0)
    const step=(a,b)=>ease(a,b,f),cut=(a,b,c,d)=>windowed(a,b,c,d,f)
    const intro=1-step(.004,.081),launch=step(.096,.202),lift=step(.08,.228)
    const cloud=cut(.13,.21,.359,.444),space=step(.32,.465)
    const upward=cut(.17,.262,.291,.352),down=cut(.318,.379,.398,.466)
    const wideFleet=cut(.218,.294,.35,.401),pass=cut(.37,.431,.493,.558)
    const approach=cut(.537,.581,.618,.67),crown=cut(.608,.675,.704,.777)
    const yard=cut(.721,.774,.79,.86),dock=step(.755,.897),grip=step(.882,.918),stop=step(.746,.884)
    const finish=step(.928,.996)
    const pulse=windowed(-2.3,-.06,.47,2.14,t)
    const burn=cut(.074,.096,.112,.163)+cut(.352,.417,.442,.53)
    u.burst.value=Math.max(burn,.72*pulse)*(1-stop)
    u.rise.value=Math.max(cut(.027,.094,.1,.14),cut(.79,.873,.891,.93),pulse)
    u.hit.value=Math.max(u.hit.value,cut(.087,.096,.098,.106),cut(.895,.911,.913,.925))
    const assist=(.24+.45*s.charge+.6*burn+.31*pulse)*step(.055,.099)*(1-stop)
    // 镜头先沿塔身俯冲至待发轿厢，再由仰视转入越顶回望，最后跟随抱索器入坞。
    const tilt=.236+.36*intro-.77*upward+.39*down-.38*pass-.78*approach+(.06+.36*step(.65,.728))*crown-.73*yard-.24*dock-.46*finish+.058*Math.sin(f*26.)
    const turn=-.57+.43*intro+.11*lift+.52*Math.sin(13.*f)+.51*wideFleet+.65*pass-.32*approach-(.18+1.41*step(.631,.748))*crown+.96*finish
    const roll=.039+.16*upward-.23*down+.12*approach-.11*crown-.053*dock
    const gap=182*(1-step(.433,.57))+32*(1-step(.55,.79))+3.8*(1-step(.707,.879))
    car(s,space,assist,1,{f,launch,stop,grip,tilt,turn,roll,gap,cloud})
    // 让地面退出近景，出云后再把地平线和行星带入画面。
    const earthView=step(.343,.439),limb=cut(.33,.362,.394,.52)
    place(planet.root,1.73-3.6*dock-22.*limb-14*approach+8*yard,mix(-54.,-11.3,earthView)+5.73*down-4.1*approach-63.*limb,
      -39+16.7*earthView-4.1*finish-70.*limb,mix(22.,13.5,earthView)+71.*limb)
    planet.root.visible=f>.315
    planet.root.rotation.set(-.27+.49*earthView,-1.83+.052*s.path,-.4)
    u.overcast.value=(.18+.58*cloud)*(1-space)
    u.warp.value=.14+.26*space
    u.flare.value=.39+.7*space+.23*burn
    u.sunpos.value.set(.43-.77*space-.2*cut(.462,.526,.627,.68),.24+.09*Math.cos(f*16))
    u.dim.value=.53+.47*space
    const cap=step(.459,.478)*(1-step(.494,.531))
    const transit=cut(.603,.644,.736,.779)*(1-crown)
    const wide=41*intro+11*wideFleet+20*pass+77*approach+32*crown+122*transit+37*yard+58*finish
    const station=(.446*Math.min(gap,36)+8.61)*approach+(.43*gap+8.22)*yard
    aim.set(.72*intro-2.6*wideFleet+1.5*pass,-1.64*intro+2.44*pass-5.3*cap+station+(gap+68.5)*crown+.83*dock+13.4*finish,0)
    aim.applyEuler(rotation.set(tilt,turn,roll,'ZXY'))
    play.chapter=i
    return {d:9.28+wide+2.32*space-1.22*dock-1.01*cut(.82,.875,.915,.956),
      pitch:.047,yaw:.064*Math.sin(.19*s.path),fit:1.11+.24*intro+.47*pass+.18*finish,
      target:aim.toArray(),drag:.48}
  }
  return play
}
