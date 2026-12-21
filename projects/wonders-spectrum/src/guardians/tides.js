import {T} from '../stage.js'
import {glow} from '../spirit.js'
import {skyLight} from './brush.js'

// 足尖由离地转到触水的一帧留下世界坐标。奔跑已经向前，水花仍在原地落回。
export function tides(ctx,cast){
  const marks=Array.from({length:12},()=>new T.Vector4(0,0,0,-20))
  let next=0
  cast.impact=point=>{
    if(ctx.u.birth.value<3.95)return
    marks[next].set(point.x,cast.cat.y,point.z,ctx.u.time.value)
    next=(next+1)%marks.length
  }
  ctx.points(12*1220,skyLight+glow+`
    uniform vec4 steps[12];
    void main(){
      vec4 footprint=steps[gl_VertexID/1220];
      float t=time-footprint.w;
      if(t>1.69){
        gl_Position=vec4(2.);gl_PointSize=1.;tint=vec3(0.);return;
      }
      float angle=aSeed.x*TAU;
      vec3 radial=vec3(cos(angle),0.,sin(angle));
      float r=.17+2.62*t+.21*aSeed.w+.023*sin(11.*angle);
      float h=.061*aSeed.y;
      float spray=step(.57,aSeed.y);
      float vis=ramp(1.68,.05,t);
      if(spray>.5){
        float life=.14+.65*aSeed.z;
        h=9.1*t*(life-t);
        r=.17+t*(1.42+4.27*aSeed.w);
        vis=ramp(life,.041,t);
      }
      vec3 p=footprint.xyz+radial*r+vec3(0.,h,0.);
      vec3 c=mix(vec3(.23,.63,1.),ivory,aSeed.z*.54+.25*spray);
      shine(p,1.63+1.47*aSeed.w,c*vis*(.47+.75*voices.y+.4*spray)*ramp(-.03,.19,h+.16));
    }`,{extra:{steps:{value:marks}},seed:787})
  ctx.points(21500,skyLight+glow+`
    uniform vec3 shell;
    void main(){
      float t=fract(aSeed.y+pathTime*.27);
      float a=aSeed.x*TAU+.17*sin(t*6.28);
      float wake=level(15.99*aSeed.x);
      float width=2.53+3.61*t+sq(aSeed.z)*.74;
      vec3 p=shell+vec3(cos(a),0.,sin(a))*width;
      p.y=-5.42-.74*tall+(.16+.52*wake)*sin(a*9.+pathTime*.82+t*17.)*aSeed.z*(1.-t);
      float foam=pow(aSeed.w,4.);
      p.y+=foam*(.18+.82*voices.x)*sq(1.-t);
      vec3 c=mix(vec3(.051,.38,.93),vec3(.48,.88,1.),foam);
      shine(p,1.63+1.15*foam,c*(.48+.57*wake+.5*release)*sin(PI*t)*(1.-t)*ramp(3.2,4.72,birth));
    }`,{seed:5126,extra:{shell:{value:cast.shell}}})

  // 清晰的四簇星火从运动中的身体剥离，跃入蚀月。平时没有连线或固定阵位。
  const sources=cast.origins.map(v=>v.clone())
  const event=ctx.points(63700,skyLight+glow+`
    uniform vec3 starts[4];
    const vec3 colors[4]=vec3[](vec3(.104,.45,1.),vec3(.83,.89,1.),vec3(.061,.98,.72),vec3(1.,.19,.027));
    void main(){
      int id=gl_VertexID%4;
      vec3 origin=starts[id],c=colors[id];
      float t=sincePeak;
      float seed=aSeed.x,fan=TAU*aSeed.y;
      vec3 p;
      float light;
      vec3 target=moonPos+vec3(0.,0.,.09);
      float ray=hash(floor(aSeed.z*122.)+float(id)*11.);
      if(t<0.){
        float u=ramp(-2.23+.47*seed,-.32+.36*seed,t);
        float k=sin(u*PI);
        p=mix(origin,target,u);
        vec2 v=origin.xy-target.xy;
        p.xy+=vec2(-v.y,v.x)*k*.45;
        p.z+=4.64*k;
        float d=pow(aSeed.w,3.)*(.87+1.35*k);
        p+=vec3(cos(fan),sin(fan),sin(fan*4.))*d;
        p.xy+=vec2(cos(fan+7.*u),sin(fan+7.*u))*.14;
        light=ramp(-2.21,-1.53,t)*(.62+.72*k)*(.19+.91*d);
      }else{
        float u=max(0.,t-seed*.32),speed=1.-exp(-u*(1.08+.71*ray));
        float a=1.571*float(id)+1.49*ray+speed*1.13+.047*sin(fan);
        float r=(4.18+21.76*aSeed.w)*speed;
        p=target+vec3(cos(a)*r,sin(a)*r,speed*(14.76+14.44*aSeed.w));
        p.xy+=sq(speed)*1.57*vec2(sin(fan),cos(fan));
        light=(.43+.57*ramp(0.,.087,u))*ramp(2.95,.27,u)*(.44+.95*aSeed.z);
      }
      float starlet=pow(aSeed.z,8.);
      shine(p,2.03+2.11*starlet,mix(c,ivory,.41*starlet)*light);
    }`,{extra:{starts:{value:sources}},seed:851,order:17})
  return {
    launch(){sources.forEach((v,i)=>v.copy(cast.origins[i]))},
    frame(t){event.visible=t> -2.24&&t<3.2}
  }
}
