import {T} from './stage.js'
import {cloudVolume} from './tempest.js'

const flow=`
  uniform float drive,rush,wind,travel,throb;
  float billow(vec2 p){
    return field(p)*.52+field(p*2.18+31.)*.28+field(p*4.51)*.14+field(p*9.74-37.)*.06;
  }`
export function cloudSea({sky,add,material,scene,points}){
  sky(flow+`
    uniform highp sampler3D vapour;
    float cloud(vec3 p){return textureLod(vapour,p,0.).r;}
    vec3 dawn(vec2 p){
      float y=p.y;
      vec2 axis=vec2(.031*sin(.17*time),.062+.143*drive+.1*rush);
      vec2 sd=p-axis;
      float sun=length(sd),radius=.043+.024*drive;
      vec3 blue=vec3(.003,.011,.047);
      vec3 bg=mix(vec3(.054,.077,.174),blue,ramp(.0,.22,y));
      float haze=halo(sd.x,.177)*halo(sd.y,.085);
      bg+=vec3(.85,.22,.048)*haze*.58+vec3(.046,.021,.011)*halo(y,.098);
      bg+=vec3(.27,.107,.039)*halo(sun,radius*1.2);
      bg+=vec3(1.52,.94,.29)*ramp(radius,radius-.0011,sun);
      bg+=star(p,105.,.33)*ramp(.09,.24,y);
      vec2 swirl=vec2(p.x,y*2.13)+vec2(time*.0051,0.);
      float clouds=fb(swirl*5.4);
      float f=fb(swirl*12.+clouds*1.5);
      float cover=ramp(.39,.73,.52*clouds+.48*f)*ramp(.026,.104,y);
      bg=mix(bg,blue+.073*ice+vec3(.72,.145,.024)*haze*(.2+1.86*f),cover*.88);
      bg+=vec3(.82,.33,.116)*haze*cover*ramp(.57,.41,clouds);
      float trail=fb(vec2(p.x*10.+.035*time,y*78.)+clouds);
      bg*=1.-.77*ramp(.43,.72,trail)*ramp(.26,.025,y);
      for(int k=0;k<4;k++){
        float id=float(k);
        vec2 rock=vec2(p.x*11.+id*14.5+.012*time,id*10.);
        float ridge=.123*fb(rock)+.027*fb(rock*4.8)+.015*fb(rock*21.);
        ridge*=.59+.76*ramp(.025,.32,abs(p.x));
        ridge+=.011-.025*id;
        float rim=halo(ridge-y,.008);
        float rockLight=fb(rock*vec2(4.5,1.)+vec2(47.*y,-91.*y));
        vec3 mountain=mix(vec3(.008,.021,.061),vec3(.108,.035,.019),haze)*(.23+rockLight);
        mountain+=mix(vec3(.056,.122,.184),vec3(.61,.29,.076),haze)*rim*sq(rockLight);
        bg=mix(bg,mountain,ramp(ridge+.002,ridge,y)*(.51+.13*id));
      }
      return bg+vec3(.32,.139,.063)*halo(y-.019,.026)*(.05+haze);
    }
    void main(){
      vec2 slope=(2.*uv-1.)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec3 ray=transpose(mat3(viewMatrix))*vec3(slope,-1.);
      vec2 p=ray.xy/max(.1,-ray.z);
      vec3 c=dawn(p);
      float z=max(0.,cameraPosition.y-.94)/max(.0001,-ray.y);
      if(ray.y<0.&&z<235.){
        // 沿视线穿过云层。每层的高度和受光量随云团的形状改变。
        vec3 sea=vec3(0.);
        float visible=1.;
        float jitter=hash2(gl_FragCoord.xy);
        float light=halo(p.x,.135+.18*drive);
        float scale=.043+.047*drive;
        for(int i=0;i<23;i++){
          float t=(float(i)+.56*jitter)/23.;
          float d=z+t*4.6/-ray.y;
          vec3 world=cameraPosition+ray*d;
          vec3 q=world*vec3(scale,.114,scale);
          q.z-=wind*.017;
          q.y+=.026*time;
          float f=cloud(q);
          float n=cloud(q*2.41+.45*f+.017*pathTime);
          float k=cloud(q*7.13+.41*n);
          float billows=(f-.52)*4.33+(n-.5)*1.81+(k-.5)*1.11;
          float density=billows-world.y-1.12+.47*ramp(4.,18.,abs(world.x));
          float body=ramp(-.29,.59,density);
          if(body<.005)continue;
          float sun=cloud(q+vec3(-.021,.047,-.082));
          float daylight=sat(.35+(f-sun)*3.84-.22*body);
          float edge=sq(sat(1.-body*.9+.22*(k-.48)));
          float highlight=sat(.34+(n-.47)*1.71+(k-.46)*.7);
          vec3 shade=vec3(.005,.016,.057)+vec3(.051,.127,.32)*daylight;
          vec3 silver=mix(vec3(.156,.366,.69),vec3(.91,.46,.19),light);
          shade+=silver*(.29+.64*daylight)*(.18+.64*highlight)*(.12+edge*1.17);
          shade+=vec3(.77,.19,.032)*light*(daylight+.29*edge)*(.19+.66*highlight);
          shade*=ramp(1.,.16,t)*(.7+.51*k);
          float block=1.-exp(-1.37*body);
          sea+=visible*block*shade;
          visible*=1.-block;
          if(visible<.016)break;
        }
        float shade=1.-ramp(144.,235.,z);
        float scatter=.19+.81*ramp(125.-80.*drive,24.-19.*drive,z);
        c=mix(c,sea*scatter*(.78+.14*throb)+vec3(.003,.006,.022),shade);
      }
      rgba=vec4(c,1.);
    }`,{vapour:{value:cloudVolume()}})
  const fog=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  fog.instanceCount=360
  add(fog,material(flow+`
    in vec3 position;
    out vec2 sheet;out float seed,fade;
    void main(){
      float i=float(gl_InstanceID);
      seed=hash(i+11.);
      float x=(hash(i*14.+5.)-.5)*102.;
      float k=fract(hash(i+8.)+wind/153.);
      float bank=ramp(7.,29.,abs(x));
      float d=151.*(1.-k);
      vec3 p=vec3(x,-.93+.65*hash(i*7.)+.34*sin(time+seed*36.)+bank*(1.9+2.9*seed)+ramp(40.,141.,d)*2.6,-d);
      vec4 q=modelViewMatrix*vec4(p,1.);
      q.xy+=position.xy*vec2(6.2+11.*seed,2.6+3.*seed+2.7*bank);
      sheet=position.xy;fade=ramp(1.,7.,d)*ramp(114.,18.,d);
      gl_Position=projectionMatrix*q;
    }`,flow+`
    in vec2 sheet;in float seed,fade;out vec4 rgba;
    void main(){
      float n=billow(sheet*vec2(6.,3.5)+seed*81.+time*.19);
      float fog=exp(-dot(sheet,sheet)*12.)*sq(n)*fade*ramp(.5,.31,max(abs(sheet.x),abs(sheet.y)));
      rgba=vec4(mix(vec3(.096,.189,.38),vec3(.36,.136,.073),seed),fog*.6);
    }`,{blending:T.NormalBlending}),scene,T.Mesh,3)
  points(11500,flow+`
    void main(){
      float k=fract(aSeed.z+wind/63.);
      float x=(aSeed.x-.5)*44.;
      float y=-.12+sq(aSeed.y)*(1.2+2.7*rush+throb+.16*abs(x));
      vec3 p=vec3(x,y,63.*k-62.);
      gl_Position=project(p);
      gl_PointSize=clamp(pixels*(1.+2.9*aSeed.w)*9./max(.5,gl_Position.w),.89,12.);
      tint=mix(ice,amber,aSeed.w)*sin(PI*k)*(.19+.46*level(63.*aSeed.x)+throb*.43);
    }`,{order:18})
  const wake=new T.BufferGeometry()
  wake.setDrawRange(0,2*2600)
  add(wake,material(flow+`
    out vec3 streak;
    void main(){
      float id=floor(float(gl_VertexID)*.5),tip=mod(float(gl_VertexID),2.);
      float side=sign(hash(id+43.)-.5);
      float t=fract(hash(id+31.)+wind/34.);
      float n=hash(id*8.42),power=hash(id+48.);
      vec3 p=vec3(side*(1.1+10.*sq(n)),.19+6.4*sq(hash(id*19.)),34.*t-32.);
      p.z-=tip*(.14+2.72*power)*(rush+.13);
      p.x+=side*.027*sin(id+time);
      gl_Position=project(p);
      float fade=ramp(21.,5.,-p.z)*ramp(.98,.8,t)*(.62+.38*throb);
      streak=mix(vec3(.19,.49,1.),vec3(1.39,.65,.13),hash(id*14.))*(1.-tip)*fade*sq(power)*rush;
    }`,`in vec3 streak;out vec4 rgba;void main(){rgba=vec4(streak,1.);}`),scene,T.LineSegments,19)
}
