import {group,uniforms,point} from './space.js'
import {draft} from './draft.js'

// 方位台带动耳座，俯仰轴只带动反射面、馈源和配重。雷达的实物支点位于主桁架上方。
export function antenna(ctx,parent){
  const mount=group(parent)
  mount.scale.setScalar(.464)
  mount.position.set(10.19,1.32,0)
  const azimuth=group(mount),elevation=group(azimuth)
  elevation.position.y=5
  const options={gain:.82,detail:34,dust:2,shade:.52,ghost:.042}
  const base=draft(ctx,mount,'dish',{foundation:[-.19,1.1]},options)
  const gimbal=draft(ctx,azimuth,'dish',{turntable:[.37,1.01],yoke:[-.11,1.03]},options)
  const bowl=draft(ctx,elevation,'dish',{reflector:[-.14,1.02],backframe:[-.72,.83],
    balance:[-.44,.85],feed:[.56,1.23]},options)
  bowl.root.position.y=-5
  const axis=group(elevation)
  axis.rotation.x=47*Math.PI/180
  const u=uniforms({gain:1,signalPhase:0,transmit:0})
  ctx.points(16384,point+`
    uniform float gain,signalPhase,transmit;
    void main(){
      float petal=floor(aSeed.x*24.);
      float a=(petal+.045+.91*fract(aSeed.x*24.))*TAU/24.;
      float t=fract(aSeed.y+signalPhase*.67);
      float r=mix(.76,6.38,sqrt(t));
      float power=level(petal*2.65);
      float sweep=bell((fract(a/TAU-signalPhase*.19)-.5)*17.);
      vec3 surface=vec3(r*cos(a),1.19+1.8*sq(r/6.4),r*sin(a));
      float ray=step(.93,aSeed.w);
      vec3 p=mix(surface,vec3(0.,6.81,0.),ray*t);
      vec3 color=mix(electric,ivory,sat(.14+sweep*.72+ray*.61));
      float pulse=.075+.18*power+.64*sweep+.61*ray*transmit;
      emit(p,color*gain*pulse,gain*(1.05+.54*power+1.16*sweep+.33*ray));
    }`,{extra:u,parent:axis,order:7,seed:810})
  // 发射点、接收弧与天线共用局部坐标和焦距，随碟面一起指向。
  ctx.points(11900,point+`
    uniform float gain,signalPhase,transmit;
    void main(){
      float t=fract(signalPhase*.81+floor(aSeed.y*3.)/3.);
      float a=aSeed.x*TAU,s=level(aSeed.x*64.);
      float r=(1.+6.8*t)*t;
      vec3 p=vec3(r*cos(a),7.32+13.*t-.061*r*r,r*sin(a))+.12*(aSeed.zyw-.5);
      float separate=pow(.5+.5*sin(6.*a),.26);
      float amt=(.05+.12*s+.46*transmit)*sq(1.-t)*separate;
      emit(p,mix(ice,ivory,sq(1.-t))*amt*gain,(1.+.61*s)*gain);
    }`,{extra:u,parent:axis,order:8,seed:196})
  return (s,focus,power,appear)=>{
    const t=ctx.u.travel.value
    azimuth.rotation.y=.84+.69*Math.sin(t*.61)+.23*focus
    elevation.rotation.x=.12+.26*Math.sin(t*.79)-.23*focus+.14*power
    u.gain.value=appear
    u.signalPhase.value=t
    u.transmit.value=focus+.73*power+.31*s.kick
    base.gain.value=gimbal.gain.value=appear*.84
    bowl.gain.value=(.73+.19*focus)*appear
  }
}
