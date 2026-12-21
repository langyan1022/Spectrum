import {T,group,place,point,v,ease} from './space.js'
import {draft} from './draft.js'

// 机座贴近月球上半球。将平台的 Y 轴对准月面法线，喷口 Z 轴沿局部切线。
export function lunarBase(ctx,u){
  const root=group(ctx.scene),installation=group(root)
  const normal=v(-.62,.33,.74).normalize()
  const right=v().crossVectors(normal,v(-.89,-.066,.875)).normalize()
  const facing=v().crossVectors(right,normal)
  installation.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,normal,facing))
  installation.position.copy(normal).multiplyScalar(.991)
  installation.scale.setScalar(.047)
  const legs=[]
  for(const x of [-7.8,-4.6,4.6,7.8])for(const z of [-3.6,3.6]){
    const d=(Math.sqrt(1-.047**2*(x*x+z*z))-.991)/.047
    for(const side of [-1,1]){
      legs.push([[x,1.1,z],[x+side*.39,d-.35,z],-.26,1.4])
      legs.push([[x,1.1,z],[x+side*.39,d-.35,z+.47],.47,.92])
    }
  }
  const machine=draft(ctx,installation,'lunarEngine',{
    platform:[-.48,1.34],reactor:[-.17,1.46],buffer:[-.27,1.18],nozzle:[.51,1.13],
    bunker:[-.54,1.3],shutter:[.87,1.25]
  },{detail:125,axis:[0,0,1,.097],dust:3,extra:legs,ghost:.047,shade:.49})
  ctx.points(22600,point+`
    uniform float fracture,eruption,fade;
    void main(){
      int jet=gl_VertexID%13;
      const vec3 ring[5]=vec3[5](vec3(1.25,1.97,.35),vec3(1.92,2.52,.32),
        vec3(1.92,1.42,.32),vec3(.74,2.76,.19),vec3(.74,1.18,.19));
      vec3 n=jet<3?vec3(0.,1.97,.78):ring[(jet-3)%5];
      if(jet>7)n.x*=-1.;
      float t=fract(aSeed.y-jetSpeed*(.75+.36*aSeed.w));
      float a=aSeed.x*TAU;
      float band=level(float(jet)*4.92);
      float k=.23+.65*band+.72*fracture;
      float cell=.75+.25*sin(36.*t-travel*3.);
      float r=(n.z*cell+(1.6+.7*band)*t*t)*sqrt(aSeed.z);
      vec3 p=vec3(n.xy+r*vec2(cos(a),sin(a)),5.32+t*(7.+12.*k)*(jet<3?1.4:1.));
      vec3 c=mix(ice,vec3(.09,.17,1.31),t)+ivory*.51*pow(1.-t,9.);
      emit(p,c*k*fade*sq(1.-t)*(.15+.23*aSeed.w)*(1.-eruption),1.16+1.4*cell+.68*fracture);
    }`,{parent:installation,extra:u,order:9})
  // 震源沿月面大圆传播。粒子在解体时沿着各自法线离开月壳。
  ctx.points(47300,point+`
    uniform float fracture,eruption,fade;
    uniform vec3 epicenter;
    void main(){
      float lane=floor(aSeed.x*64.),amp=level(lane);
      float a=lane*TAU/64.;
      float t=fract(aSeed.y+.12*travel);
      float angle=(2.63+.19*sin(19.*lane))*t;
      float wave=pow(.5+.5*cos(13.*angle-4.67*travel),8.);
      vec3 u=safeAxis(epicenter),v=cross(u,epicenter);
      a+=.08*sin(4.56*angle+lane)+.053*(aSeed.z-.5);
      vec3 dir=epicenter*cos(angle)+(u*sin(a)+v*cos(a))*sin(angle);
      vec3 p=dir*(1.007+.012*aSeed.w+.031*wave*fracture+eruption*sq(aSeed.w)*1.27);
      vec3 c=mix(ice,ivory,fracture*.6+.27*wave);
      float lum=fade*(.053+wave*(.16+.36*fracture))*(.33+amp)*(1.-eruption);
      emit(p,c*lum,1.14+wave*1.23+.59*amp);
    }`,{parent:root,extra:{...u,epicenter:{value:normal}},seed:58})
  return ()=>{
    const p=u.moonPos.value,e=u.eruption.value
    const active=u.fade.value*ease(.58,.02,e)
    place(root,p.x,p.y,p.z,u.moonR.value)
    root.rotation.set(0,-u.spin.value,-.24,'ZXY')
    root.visible=active>.001&&u.moonR.value>.04
    installation.position.copy(normal).multiplyScalar(.991+.59*e)
    installation.scale.setScalar(.047*active)
    machine.gain.value=(1.22+.31*u.fracture.value)*active
  }
}
