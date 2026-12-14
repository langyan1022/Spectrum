import {T,TAU,random,attributes,surface} from './stage.js'
import {glow} from './spirit.js'
import {passage} from './heaven-flight.js'

// 瓦面与殿墙负责遮挡。金线、檐铃和飘动的星尘沿用同一套檐口坐标。
const shape=passage+`
  in vec3 position;
  in vec4 mark;
  uniform float palace;
  vec3 place(){
    return mark.w==0.?position:hinge(position,mark.w);
  }
  float frequency(vec3 p){
    float channel=mix(abs(p.x)*5.8+p.y*3.,1.21*p.x+2.13*p.y,palace);
    return level(mod(floor(channel)+64.,64.));
  }
`
const walls=passage+`
  uniform float palace;
  in vec3 world;in vec3 local;flat in float part;out vec4 rgba;
  void main(){
    float d=length(cameraPosition-world);
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float edge=1.-abs(dot(n,normalize(cameraPosition-world)));
    float facing=step(abs(n.x),abs(n.z));
    float x=mix(local.z,local.x,facing);
    vec2 grid=vec2(x,local.y);
    float sun=sat(.44+.62*n.y+.26*n.x);
    float speck=hash2(gl_FragCoord.xy);
    float band=level(mod(floor(x*2.+world.y*3.),64.));
    float wave=.5+.5*sin(.23*x+pathTime*2.55+.66*world.y);
    vec3 c;
    if(part<.5){
      vec2 p=world.xz*mix(6.,1.57,palace);
      float tile=abs(fract(mix(p.y,p.x,facing))-.5);
      float fleck=field(p+world.y*.63);
      c=mix(vec3(.002,.014,.048),vec3(.015,.128,.198),fleck*sun);
      c+=vec3(.031,.29,.35)*halo(tile,.069)*(.33+.57*speck+.43*band)*sun;
      c+=palace*vec3(.45,.149,.019)*(.23+sun)*pow(fleck,4.)*(.72+.55*wave);
    }else if(part<1.5){
      c=vec3(.011,.018,.048)+vec3(.19,.072,.018)*(.33+.56*edge+band*.29)*sun;
    }else if(part<2.5){
      vec2 g=grid*vec2(3.35,2.84);
      float grille=ramp(.12,.2,fract(g.x))*ramp(.1,.21,fract(g.y))*ramp(.27,.33,fract(x*.65));
      float lamp=hash2(vec2(floor(x*.65),floor(world.y*.21)));
      float wake=ramp(1.64,2.84,journey-.088*world.y-.012*abs(world.x));
      float flicker=.37+.22*wave+.46*band;
      vec3 lantern=mix(vec3(.066,.49,.67),vec3(1.68,.74,.111),ramp(.09,.52,lamp));
      c=vec3(.008,.037,.062)+lantern*flicker*(.29+.54*lamp)*(.12+.88*grille)*(.18+.82*wake);
    }else if(part<3.5){
      c=vec3(.009,.026,.063)+vec3(.071,.083,.102)*sun*field(world.xz*3.+world.y);
      c+=vec3(.15,.066,.019)*halo(fract(world.y*2.),.037);
    }else if(part<4.5){
      vec2 q=grid+vec2(0.,.786);
      float a=atan(q.y,q.x),r=length(q);
      float vignette=sin(q.x*1.1)*cos(q.y*.47);
      float plaque=fb(2.1*q+vec2(.13*time,0.));
      c=mix(vec3(.002,.009,.028),vec3(.019,.124,.159),plaque*abs(vignette));
      c+=vec3(.038,.153,.132)*halo(r-1.17,.31)*(.3+.53*plaque);
      c+=vec3(.174,.061,.009)*sq(sin(8.*a))*ramp(1.01,.19,r)*(.67+prelude);
      c+=vec3(.56,.32,.072)*halo(abs(x),.057)*(.053+.35*prelude+.37*impulse);
      c+=vec3(.19,.05,.012)*pow(.5+.5*sin(8.4*q.y-3.5*time),18.)*prelude*.58;
    }else{
      float ring=abs(fract(world.y*.19)-.5);
      float stone=field(world.xy*.42+world.z*.21);
      c=mix(vec3(.009,.023,.062),vec3(.012,.079,.13),stone)*(.25+.75*ring);
      c+=vec3(.13,.047,.018)*edge*stone;
    }
    c*=.65+.51*speck;
    if(part<3.5){
      float bead=pow(speck,17.)*field(vec2(x,world.y)*3.6+.33*pathTime);
      c+=mix(vec3(.036,.45,.65),vec3(.87,.47,.13),sun)*bead*(.74+.71*band);
    }
    float depthFog=ramp(42.,173.,d)*.76;
    c=mix(c,vec3(.064,.136,.188)+vec3(.25,.102,.027)*halo(world.x,31.),depthFog*palace);
    float opacity=1.;
    if(palace>.5){
      opacity=ramp(-4.2,1.6,world.y)*ramp(.19,.89,sunrise);
      if(opacity<.004)discard;
      c=mix(vec3(.361,.223,.129),c,ramp(.22,.92,sunrise));
    }
    rgba=vec4(c,opacity);
  }
`

const glints=shape+glow+`
  void main(){
    vec3 p=place();float q=mark.z,kind=mark.x;
    float f=frequency(p),k=spark(q);
    float front=bell((journey-.025-abs(p.x)*.049)/.255);
    float crown=bell((journey-2.58-.083*p.y-.017*abs(p.x))/.53);
    float shimmer=pow(.5+.5*cos(p.x*.82+p.y*.33-.46*p.z-pathTime*2.7),6.);
    float wave=palace>.5?crown:front;
    float dust=pow(q,7.)*(.096+.051*f+.27*wave)*mix(1.,3.7,palace);
    p+=vec3(sin(q*700.+time),cos(q*461.-time),sin(41.*q))*dust;
    vec3 c=vec3(1.42,.71,.179);
    if(kind==1.)c=vec3(.044,.71,.96);
    if(kind==2.)c=vec3(1.88,.211,.024);
    if(kind==3.)c=vec3(1.27,1.06,.73);
    if(kind==4.)c=vec3(.098,.96,.78);
    if(kind==5.)c=vec3(.24,.37,.71);
    if(kind==6.)c=vec3(1.56,.86,.31);
    float d=length(p-cameraPosition);
    float intensity=.44+.84*k+.23*shimmer+.46*f+.71*wave;
    if(mark.w!=0.)intensity*=(.86+.56*prelude+.78*front)*(1.-.77*ramp(.54,.97,aperture));
    if(kind==6.)intensity*=mix(1.94,.61,palace);
    if(kind==2.)intensity*=1.16+.55*accent;
    float attenuation=mix(1.,.38,ramp(45.,159.,d));
    float width=mark.y*pixels*clamp(mix(18.1,62.,palace)/max(d,.3),.44,2.28);
    float fade=mix(ramp(-5.,-2.,cameraPosition.z),ramp(.17,.88,sunrise)*ramp(-5.,1.1,p.y),palace);
    gl_Position=project(p);
    gl_Position.z-=.000018*gl_Position.w;
    gl_PointSize=clamp(width*(1.+.45*k+.18*wave),.86,9.);
    tint=c*intensity*fade*attenuation*ramp(.33,1.73,gl_Position.w)*mix(.56,1.,ramp(.4,1.12,ratio));
  }
`

export function court(ctx,palace=false){
  const rand=random(palace?73:96)
  const mesh=[],parts=[],points=[],marks=[]
  const hair=[],silk=[]
  const density=palace?3.46:31
  const extra={palace:{value:palace?1:0}}
  function dot(p,kind,size=1.31,side=0){
    points.push(...p)
    marks.push(kind,size,rand(),side)
  }
  function strand(a,b,kind,size=1.28,rate=1,side=0){
    if(!palace||size>=1.44){
      hair.push(...a,...b)
      const light=(kind===0?.49:kind===1?.19:.35)*rate
      silk.push(kind,light,0,side,kind,light,1,side)
    }
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dy,dz)*density*rate))
    const scatter=(palace?.081:.018)*size
    for(let i=0;i<count;i++){
      const t=(i+rand()*.61)/count
      const jitter=()=>scatter*(rand()-.5)
      dot([a[0]+dx*t+jitter(),a[1]+dy*t+jitter(),a[2]+dz*t+jitter()],kind,size,side)
    }
  }
  function face(a,b,c,d,id,side=0){
    for(const p of [a,b,c,a,c,d]){mesh.push(...p);parts.push(id,0,0,side)}
  }
  function base(x,y,z,w,h,d,id,side=0){
    const b=[[x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d]]
    const top=b.map(([a,b,c])=>[a,b+h,c])
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(b[i],b[j],top[j],top[i],id,side)
    }
    face(...top,id,side);face(...b,id,side)
  }
  function column(x,z,y,h,r,detail=true){
    const n=detail?12:6
    const at=(j,t,f=1)=>[x+r*f*Math.cos(j*TAU/n),y+h*t,z+r*f*Math.sin(j*TAU/n)]
    for(let j=0;j<n;j++){
      face(at(j,0),at(j,1),at(j+1,1),at(j+1,0),1)
      if(detail||j%2===0)strand(at(j,0,1.05),at(j,1,1.05),j%3?1:0,detail?1.49:1.09,detail?.84:.46)
      if(detail)for(const t of [.03,.086,.881,.931,.98])strand(at(j,t,1.38),at(j+1,t,1.38),0,1.56,1.16)
    }
    if(detail){
      for(let i=0;i<68;i++)strand(at(i*.73,i/68,1.13),at((i+1)*.73,(i+1)/68,1.13),0,1.41,.97)
    }
  }
  function lamp(x,y,z,r){
    strand([x,y,z],[x,y-3*r,z],0,1.09)
    const count=palace?19:110
    for(let i=0;i<count;i++){
      const a=rand()*TAU,t=rand()*2-1,b=r*Math.sqrt(1-t*t)
      dot([x+b*Math.cos(a),y-3*r+1.41*r*t,z+b*Math.sin(a)],i%6?2:0,1.43)
    }
    strand([x,y-4*r,z],[x,y-6.4*r,z],2,1.17)
  }
  function roof(x,y,z,w,d,h,ridge=.46,rich=false){
    const n=rich?22:10,m=rich?8:5
    // 正脊到四个檐角采用同一条起翘曲线，背坡、山面与正面共用边界。
    const at=(u,t,s,lift=0)=>[x+w*u*(ridge+(1-ridge)*t),
      y+h*((1-t)**2+.55*Math.pow(Math.abs(u),5)*(.26+.74*t*t)+lift),z+d*t*s]
    const end=(s,t,v)=>[x+s*w*(ridge+(1-ridge)*t),
      y+h*((1-t)**2+.55*(.26+.74*t*t)*Math.abs(v)**4),z+d*t*v]
    for(const s of [-1,1]){
      for(let i=-n;i<n;i++){
        const a=i/n,b=(i+1)/n
        for(let j=0;j<m;j++){
          const u=j/m,v=(j+1)/m
          face(at(a,u,s),at(a,v,s),at(b,v,s),at(b,u,s),0)
          strand(at(a,u,s,.008),at(a,v,s,.008),i===-n?0:1,i===-n?1.68:1.13,rich?.72:.41)
          if(i===n-1)strand(at(1,u,s,.01),at(1,v,s,.01),0,1.63)
          if(i%2===0){
            face(end(s,u,a),end(s,v,a),end(s,v,b+1/n),end(s,u,b+1/n),0)
            strand(end(s,u,a),end(s,v,a),1,1.1,.43)
          }
        }
        face(at(a,1,s),at(b,1,s),at(b,1,s,-.13),at(a,1,s,-.13),1)
        for(const t of [0,.93,1])strand(at(a,t,s,.018),at(b,t,s,.018),t===.93?4:0,1.74,1.44)
        strand(at(a,1,s,-.123),at(b,1,s,-.123),0,1.34,.9)
        strand(end(s,1,a),end(s,1,b),0,1.55,1.25)
      }
      for(const j of [-1,1]){
        const [a,b,c]=at(j,1,s)
        strand([a,b,c],[a+.063*w*j,b+.193*h,c+.028*d*s],0,1.75,1.83)
        strand([a+.063*w*j,b+.193*h,c+.028*d*s],[a+.06*w*j,b+.32*h,c],0,1.54,1.62)
        lamp(a,b-.085*h,c,rich?h*.077:h*.052)
      }
      for(let j=-4;j<=4;j++){
        const a=x+w*.171*j
        const k=Math.abs(j/4)**4*h*.16
        for(let i of [-1,1]){
          strand([a,y-h*.34,z+d*s*.68],[a+i*.071*w,y+k-.071*h,z+d*s*.87],0,1.35,.92)
          if(rich)strand([a,y-h*.19,z+d*s*.77],[a+i*.093*w,y+k-.025*h,z+d*s*.94],1,1.56,1.01)
        }
      }
    }
    base(x,y-h*.31,z,w*.73,h*.33,d*.73,1)
    for(let j of [-1,1]){
      for(let t of [-.29,-.14,-.05])strand([x-w*.75,y+t*h,z+j*d*.74],[x+w*.75,y+t*h,z+j*d*.74],t===-.14?4:0,1.52,1.53)
    }
  }
  function plaque(text,x,y,z,height){
    const paper=document.createElement('canvas')
    paper.width=text.length*192;paper.height=192
    const ink=paper.getContext('2d')
    ink.fillStyle='#ffffff'
    ink.textBaseline='middle';ink.textAlign='center'
    ink.font='bold 161px KaiTi,STKaiti,"Kaiti SC",SimSun,serif'
    for(let i=0;i<text.length;i++)ink.fillText(text[i],96+i*192,99)
    const bitmap=ink.getImageData(0,0,paper.width,paper.height).data
    const w=(.5*text.length+.24)*height
    base(x,y-height*.57,z,w,height*1.14,.037,3)
    for(let s of [-1,1]){
      strand([x+s*w,y-height*.57,z+.05],[x+s*w,y+height*.57,z+.05],0,1.48,2.)
      for(let edge of [.47,.57]){
        const yy=y+s*height*edge
        strand([x-w,yy,z+.055],[x+w,yy,z+.055],0,1.45,1.92)
      }
    }
    for(let i=0;i<paper.width;i+=palace?4:3){
      for(let j=0;j<paper.height;j+=palace?4:3){
        if(bitmap[4*(j*paper.width+i)+3]<64)continue
        dot([x+(i-paper.width/2)/192*height,y+(96-j)/192*height,z+.071],6,palace?1.08:.91)
      }
    }
  }
  function emit(){
    const g=attributes(new T.BufferGeometry(),{position:[mesh,3],mark:[parts,4]})
    const finish=palace?{depthTest:true,depthWrite:true,blending:T.NormalBlending}:surface
    ctx.add(g,ctx.material(shape+`
      out vec3 world;out vec3 local;flat out float part;
      void main(){world=place();local=position;part=mark.x;gl_Position=project(world);}
    `,walls,finish,extra))
    const geometry=attributes(new T.BufferGeometry(),{position:[points,3],mark:[marks,4]})
    ctx.points(points.length/3,glints,{geometry,extra,order:7})
    const inlay=attributes(new T.BufferGeometry(),{position:[hair,3],mark:[silk,4]})
    ctx.add(inlay,ctx.material(shape+`
      out vec3 tone;
      void main(){
        vec3 p=place();
        float heat=frequency(p);
        float fade=mix(ramp(-5.,-2.,cameraPosition.z),ramp(.32,.92,sunrise)*ramp(-3.,4.,p.y),palace);
        vec3 c=mark.x==1.||mark.x==4.?vec3(.036,.79,.89):mark.x==2.?vec3(1.26,.16,.024):vec3(1.05,.59,.165);
        float k=.5+.5*sin(p.x*4.3+p.y*3.06+p.z*.47-pathTime*2.81);
        float f=mark.y*(.35+.65*k+.37*heat+.31*accent)*fade;
        tone=c*f*mix(.88,.32,palace)*ramp(143.,38.,distance(p,cameraPosition));
        gl_Position=project(p);
        gl_Position.z-=.000015*gl_Position.w;
      }`,'in vec3 tone;out vec4 rgba;void main(){rgba=vec4(tone,1.);}',{depthTest:true},extra),ctx.scene,T.LineSegments,8)
  }
  return {strand,face,base,column,dot,lamp,roof,plaque,emit,rand}
}
