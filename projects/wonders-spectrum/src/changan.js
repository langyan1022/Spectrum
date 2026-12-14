import {T,surface} from './stage.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {builders} from './carpentry.js'

const architecture=`
  in vec3 at;in float tag;out vec4 rgba;
  void main(){
    vec3 n=normalize(cross(dFdx(at),dFdy(at)));
    float side=step(abs(n.x),abs(n.z));
    float x=mix(at.z,at.x,side);
    float distanceToEye=length(cameraPosition-at);
    float pattern=field(8.*at.xy+at.z);
    float k=level(mod(abs(floor(x*1.7))+floor(at.y)*7.,64.));
    float light=.26+.74*max(0.,dot(n,normalize(vec3(-.36,.9,.31))));
    vec3 c;
    if(tag<.5){
      vec2 brick=vec2(x*1.24,at.y*3.62);
      brick.x+=.5*mod(floor(brick.y),2.);
      c=vec3(.093,.088,.129)*(.72+.4*pattern)*(.23+.77*step(.04,min(fract(brick.x),fract(brick.y))));
    }else if(tag<1.5)c=vec3(.106,.038,.012);
    else if(tag<2.5)c=vec3(.37,.045,.032);
    else if(tag<3.5){
      vec2 pitch=fract((side>.5?at.xz:at.zx)*5.6);
      float seam=abs(pitch.x-.5);
      c=mix(vec3(.028,.056,.104),vec3(.083,.19,.25),seam);
      c+=vec3(.16,.18,.17)*halo(seam,.039)+vec3(.16,.047,.011)*halo(pitch.y,.051);
    }else if(tag<4.5){
      vec2 grid=fract(vec2(x*5.1,at.y*3.7));
      float frame=step(.073,min(grid.x,grid.y))*step(grid.x,.926);
      float slat=step(.058,fract(x*1.08));
      float lamp=hash2(floor(vec2(x*1.08,at.y*.4)));
      c=mix(vec3(.18,.026,.016),vec3(1.57,.41+.36*lamp,.087)*(.55+lamp*.52+k*.62),slat*frame);
    }else if(tag<5.5)c=vec3(.88,.38,.092);
    else if(tag<6.5)c=vec3(1.61,.6,.108)*(1.+k*.91);
    else{
      c=vec3(2.24,.162,.019)*(.72+.67*k+.28*kick);
      c+=vec3(.25,.12,.033)*pattern;
    }
    if(tag<3.5||tag>4.5&&tag<5.5)c*=light*(.64+.41*pattern);
    if(tag>1.5&&tag<2.5)c+=vec3(.16,.052,.021)*(.45+k*.92);
    c*=ramp(1.31,3.,distanceToEye)*.83+.17;
    float mist=1.-exp(-distanceToEye*.012);
    c=mix(c,vec3(.039,.064,.134),mist*mist);
    rgba=vec4(c,1.);
  }`

function river({scene,u}){
  const shader={...Reflector.ReflectorShader,fragmentShader:`
    uniform sampler2D tDiffuse,grain;
    uniform float time,kick,bass,air,pathTime;
    varying vec4 vUv;
    void main(){
      vec2 uv=vUv.xy/vUv.w;
      vec2 n=texture2D(grain,uv*vec2(.062,.54)+vec2(.008*time,.074*pathTime)).rg;
      vec2 grit=texture2D(grain,uv*vec2(.24,1.47)-vec2(.013*pathTime,.12*time)).rb;
      vec2 bend=(n-.5+.58*(grit-.5))*vec2(.024,.084)*(.63+bass*.63);
      vec3 reflection=texture2D(tDiffuse,uv+bend).rgb*.65;
      reflection+=texture2D(tDiffuse,uv+bend*.65).rgb*.35;
      vec3 c=reflection*vec3(.57,.63,.75)*(.79+n.y*.37);
      c+=vec3(.016,.056,.095)*(.37+grit.r)+vec3(.11,.21,.32)*pow(n.y,10.)*(.69+air);
      gl_FragColor=vec4(c,1.);
    }`}
  const water=new Reflector(new T.PlaneGeometry(146,255),{textureWidth:904,textureHeight:536,shader,multisample:0,clipBias:.001})
  for(const name of ['grain','time','kick','bass','air','pathTime'])water.material.uniforms[name]=u[name]
  water.rotation.x=-Math.PI/2
  water.position.set(0,0,-68)
  scene.add(water)
}
function festival({points,material,add}){
  const balloons=new T.InstancedBufferGeometry().copy(new T.CylinderGeometry(.21,.117,.43,12,4))
  balloons.instanceCount=754
  add(balloons,material(`
    in vec3 position;in vec2 uv;out vec2 v;out float heat;
    void main(){
      float i=float(gl_InstanceID),a=hash(i+1.4),b=hash(i+3.7);
      float rising=fract(hash(i+47.)+.038*pathTime*(.67+b));
      float d=fract(hash(i+9.)+pathTime*.023);
      vec3 p=vec3((a-.5)*24.,.82+rising*23.,9.-78.*(1.-d));
      if(i<130.){
        p.x*=.49;p.y=.27+.073*sin(time+i);
      }else{
        p.y+=.69*sin(i*15.+time*.68)+pulse*3.;
        p.x+=.81*sin(time*.61+i)+.8;
      }
      vec3 q=position*(.52+hash(i*24.)*.85);
      q.xy=rot(.11*sin(i+time))*q.xy;
      q.xz*=.94+.12*sin(uv.y*PI);
      gl_Position=project(p+q);
      v=uv;heat=(.38+level(63.*a)*.97+.28*hash(i+3.))*(1.-.72*pow(1.-d,3.));
      heat*=ramp(.54,4.4,gl_Position.w)*(.84+.043*sin(5.*time+52.*i));
    }`,`
    in vec2 v;in float heat;out vec4 rgba;
    void main(){
      float glow=pow(1.-v.y,1.41);
      vec3 c=mix(vec3(1.54,.082,.016),vec3(3.2,1.36,.34),glow);
      float paper=.85+.15*cos(12.*PI*v.x);
      float rim=ramp(.0,.039,v.y)*ramp(1.,.965,v.y);
      rgba=vec4(c*heat*paper*(.29+.71*rim),1.);
    }`,{depthTest:true}))
  points(9*152*32,`
    void main(){
      float n=float(gl_VertexID);
      float id=floor(n/(152.*32.));
      float ray=mod(floor(n/32.),152.),tail=mod(n,32.)/31.;
      float c=pathTime*.176+id*.279+hash(72.*id)*.077;
      float cycle=floor(c),t=fract(c);
      float phase=id+cycle*19.;
      if(id<3.&&age<4.6){phase=eventId*73.+id;t=sat((age-id*.38)/3.4);}
      float size=4.4+hash(phase)*4.;
      vec3 anchor=vec3((hash(phase*3.1)-.5)*41.,11.+hash(phase+39.)*8.,-27.-hash(phase+11.)*21.);
      if(id<3.&&age<4.6)anchor=vec3((id-1.)*9.6,10.5+1.41*id,-24.-id*4.);
      float seed=ray+phase*791.;
      float y=2.*(ray+.5)/152.-1.,a=2.399963*ray+phase*35.;
      vec3 dir=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y));
      float delay=tail*(.052+.06*hash(seed))+.016*hash(seed+41.);
      float elapsed=t-.205-delay;
      float progress=1.-exp(-max(0.,elapsed)*5.);
      vec3 p=anchor+size*dir*progress*(.74+.26*hash(seed+36.));
      p.y-=sq(elapsed)*17.;
      p+=tail*(aSeed.xyz-.5)*(.12+progress*.38);
      bool launch=t<.205;
      if(launch){
        p=anchor;
        p.y-=15.*sq(1.-sat((t-tail*.056)/.205));
      }
      gl_Position=project(p);
      float fade=ramp(.98,.42,t)*pow(1.-tail,1.85);
      float color=hash(phase*2.);
      vec3 hue=color<.27?ice:color<.6?vec3(1.,.26,.054):ivory;
      float shine=.72+.28*sin(seed+time*15.+aSeed.w*2.);
      tint=mix(hue,ivory,.62*pow(1.-tail,7.))*fade*shine*(1.54+air+level(mod(ray,64.)))*ramp(.0,.025,t);
      if(launch?ray>.5:elapsed<0.)tint=vec3(0.);
      gl_PointSize=pixels*(1.21+1.73*(1.-tail)+float(launch));
    }`)
}
export function buildWorld(ctx){
  const {u,sky,scene,add,camera,material}=ctx
  sky(`
    void main(){
      vec2 p=screen(uv);
      float d=length(p-vec2(-.118,.232));
      float n=fb(p*9.+vec2(time*.026,.16));
      float cloud=fb(vec2(p.x*3.,p.y*14.)+n*1.34);
      vec3 c=mix(vec3(.012,.013,.067),vec3(.062,.094,.214),cloud);
      c+=vec3(.12,.25,.34)*halo(d,.141);
      c+=vec3(.93,.83,.51)*halo(d,.072);
      c+=ivory*(.91+n*.96)*ramp(.077,.074,d);
      c+=star(p,92.,.2)*.93;
      c+=vec3(.29,.068,.041)*halo(p.y+.06,.089);
      rgba=vec4(c,1.);
    }`)
  const shell=material(`
    in vec3 position;in float kind;out vec3 at;out float tag;
    void main(){
      at=(modelMatrix*vec4(position,1.)).xyz;tag=kind;
      gl_Position=project(position);
    }`,architecture,surface)
  const sections=[]
  const length=10.4,count=12
  for(let i=0;i<count;i++){
    const b=builders(846+i*937)
    b.bank(length,i)
    if(i%6===3)b.bridge()
    sections.push(add(b.finish(),shell))
  }
  const backdrop=builders(918)
  backdrop.tower(4.45,-88,0,6.4,8,3.12)
  backdrop.tower(-6.9,-93,0,5.4,6,3.14)
  add(backdrop.finish(),shell)
  river(ctx);festival(ctx)
  let distance=0
  return {frame(s){
    distance+=s.dt*(1.34+.53*s.bass+.46*s.mid+.44*s.pulse)
    for(let i=0;i<count;i++){
      const z=distance-i*length
      sections[i].position.z=z-Math.floor((z+length*count-19)/(length*count))*length*count
    }
    const x=1.34*Math.sin(distance*.093)
    const v=u.look.value
    camera.fov=58
    camera.position.set(x,2.26+.37*Math.sin(distance*.23)+.34*s.pulse,4.8)
    camera.lookAt(x+Math.sin(v.x)*16.,4.39+v.y*7.+2.67*s.pulse,4.8-Math.cos(v.x)*18.)
    camera.updateMatrixWorld()
  }}
}
