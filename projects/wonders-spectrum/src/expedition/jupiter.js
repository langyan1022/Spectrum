import {T,v,mix,ease,group,uniforms,bodyVertex,bodyFragment,surface,limb,point,score,place} from './space.js'
import {earth} from './earth.js'

export function gasGiant(ctx){
  const root=group(ctx.scene)
  const u=uniforms({strike:0,elapsed:-10,visibility:1,source:v(),target:v(),launch:v(),normalOut:v(),nearby:0})
  const mat=ctx.material(bodyVertex,bodyFragment+`
    uniform float strike,elapsed,visibility;
    uniform vec3 target;
    // 每个纬度的风速不同。反气旋的外圈裹着周围的云带一起转。
    vec2 cyclone(vec2 p,vec2 eye,vec2 size,float rotation){
      vec2 d=(p-eye)/size;
      float r=length(d);
      return eye+size*(rot(rotation*exp(-.78*r*r))*d);
    }
    void main(){
      vec3 V=normalize(eye),N=normalize(norm);
      vec2 p=mapUV(normalize(globe));
      p.x=(p.x-.5)*2.;p.y-=.5;
      float swirl=4.1+2.18*sin(.43*travel)+1.09*mid+1.65*strike;
      vec2 spot=vec2(-.202,-.032),size=vec2(.125,.071);
      vec2 q=(p-spot)/size;
      float r=length(q),theta=atan(q.y,q.x);
      vec2 a=cyclone(p,spot,size,swirl);
      a=cyclone(a,vec2(-.31,.124),vec2(.045,.026),-swirl);
      a=cyclone(a,vec2(-.16,-.216),vec2(.043,.029),3.1);
      float tone=level(63.*sat(a.y+.5));
      a.x+=.0025*time+.065*sin(.121*travel)*sin(47.*a.y)+.015*mid;
      a.y+=.008*sin(12.*a.x+travel*.39)+.0035*sin(49.*a.x+12.*a.y);
      vec2 stretch=a*vec2(11.,43.);
      vec2 flow=vec2(cloud(stretch+vec2(.083*travel,0.)),cloud(stretch+11.))-.47;
      float ink=cloud(stretch*1.74+flow*4.4);
      float lat=a.y+(flow.y*.024+.016*(ink-.5))*(.81+.38*mid);
      float layer=.37*sin(lat*83.)+.15*sin(lat*194.+1.64)+.18*sin(lat*344.+ink*2.)+.16*sin(lat*47.);
      float curl=cloud(a*vec2(66.,153.)+flow*4.3+ink*2.);
      vec3 c=mix(vec3(.214,.077,.042),vec3(.99,.75,.51),ramp(-.51,.53,layer+curl-.42));
      c=mix(c,vec3(.69,.45,.317),ramp(.16,.44,abs(a.y)));
      c=mix(c,vec3(.46,.53,.615),.48*ramp(.19,.35,abs(a.y))+.12*ramp(.24,.57,ink));
      c*=(.52+.47*ink+.54*curl);
      float spirals=sin(33.*r-3.*theta+3.7*travel+ink*7.);
      float lip=bell((r-.98+.13*flow.x)*7.);
      c=mix(c,mix(vec3(.37,.028,.006),vec3(1.2,.403,.147),.43*curl+.31*r+.121*spirals),ramp(1.04,.52,r+.15*flow.y));
      c+=vec3(.61,.39,.27)*lip*(.43+.32*spirals);
      float light=dot(N,normalize(vec3(-.92,.48,.052)));
      float rim=1.-sat(dot(V,N));
      c*=.077+1.04*pow(sat(light),.81);
      c+=vec3(.77,.49,.29)*pow(rim,3.)*(.45+.53*light);
      float lightning=pow(sat(.49+.53*cos(37.*a.x+29.*a.y+time*1.21)),37.);
      c+=vec3(.5,.66,1.)*lightning*bell((curl-.57)*79.)*sq(tone)*(1.2+air*5.);
      float d=length(N-normalize(target-modelMatrix[3].xyz));
      float wavefront=bell((d-1.03*max(0.,elapsed-.51)-.043*flow.y)*28.);
      c+=vec3(2.19,.66,.141)*(1.79*wavefront*exp(-d*1.13)+.72*bell(d*2.82))*strike;
      rgba=vec4(c*visibility,1.);
    }`,{...surface,side:T.FrontSide},u)
  ctx.add(new T.SphereGeometry(1,160,108),mat,root,T.Mesh,0)
  const atmo=limb(ctx,root,[1.04,.432,.155],.045)
  // 云带、风眼和引潮通道使用同一套球面经纬度。冲击波从大红斑向整个迎光面扩散。
  ctx.points(67000,point+`
    uniform float strike,elapsed,nearby;
    void main(){
      float lane=floor(aSeed.x*64.);
      float l=level(lane);
      float r=.038+1.44*sqrt(aSeed.y);
      float a=lane*2.4+travel*(.31+.64/(.37+r))+r*5.31+aSeed.z*.86;
      float h=pow(aSeed.w,6.);
      float ripple=.013*sin(5.*a+r*12.-travel);
      float orbit=r+ripple+.024*(l-.35);
      vec2 q=vec2(-.202,-.032)+vec2(.125,.071)*orbit*vec2(cos(a),sin(a));
      float strip=step(.67,aSeed.x);
      if(strip>.5){
        q.y=.33*sin(17.1*lane)+.01*aSeed.z+.012*sin(aSeed.y*9.+travel*.38);
        q.x=-.27+.41*sin(aSeed.y*TAU+travel*(.061+.123*sin(lane)));
      }
      q*=PI;
      vec3 n=vec3(cos(q.y)*sin(q.x),sin(q.y),cos(q.y)*cos(q.x));
      float ring=bell((orbit-1.06*max(0.,elapsed-.43)*2.)*10.);
      float heat=.021*l+.07*h+.25*strike*ring;
      vec3 p=n*(1.004+(.24+.78*h)*heat*(1.-.56*strip));
      vec3 c=mix(copper,ivory,.16+.58*sq(aSeed.z)+.24*strike);
      c=mix(c,ice,.49*strip);
      float amp=nearby*(.13+.43*l+strike*(.17+ring))*(.14+.7*h)*(1.-.46*strip);
      emit(p,c*amp,1.01+1.47*h+.81*strike*ring);
    }`,{extra:u,parent:root,order:7,seed:111})
  const river=ctx.points(173000,point+`
    uniform vec3 source,target,normalOut,launch;
    uniform float elapsed,strike,nearby;
    void main(){
      float id=float(gl_VertexID%192);
      float flow=hash(id+2.),phase=TAU*flow;
      float s=level(mod(id,64.));
      float t=fract(aSeed.x+jetSpeed*(.177+.21*flow));
      vec3 D=target-source;
      float reach=length(D);
      vec3 right=normalize(cross(D,vec3(.03,.21,1.)));
      vec3 up=normalize(cross(right,D));
      float bow=sin(PI*t);
      float wind=phase+10.*t-travel*.97+.36*sin(9.*t+phase)+4.*t*t*t;
      vec3 center=mix(source,target,t)+3.*t*(1.-t)*(
        (1.-t)*launch*reach*.34+t*normalOut*reach*.62);
      center+=right*sq(bow)*(.15+.89*cos(4.*t+travel*.43))+up*(sq(bow)*1.37+4.2*t*t*(1.-t));
      float spark=pow(aSeed.z,6.);
      float r=(.17+.49*sq(hash(id+37.))+.43*spark*(aSeed.w-.5))*(.42+s+.33*strike);
      vec3 radial=right*sin(wind)+up*cos(wind);
      vec3 p=center+radial*r*(.39+.41*bow+1.19*sq(t));
      p+=up*.19*sin(t*9.4+phase+time*.76)*bow;
      float ignition=ramp(t-.09,t+.11,elapsed*1.96)*strike;
      float filament=step(154.,id);
      if(filament>.5){
        float wire=mod(id,4.);
        float wave=5.4*t+wire*1.57+travel*1.25;
        vec3 core=mix(right,up,.5+.5*sin(wire*1.37));
        vec2 k=vec2(t*26.,wire*31.+time*6.);
        float jag=(noise(k)-.5)*.18+(noise(k*4.1)-.5)*.061;
        p=center+(.24+.18*s)*bow*(right*cos(wave)+up*sin(wave))+core*jag*bow;
      }
      vec3 c=mix(vec3(.039,.25,.91),vec3(1.21,.23,.041),ramp(.32,.83,t));
      c=mix(c,mix(ice,ivory,t),.52*spark+.18*s);
      float front=bell((t-elapsed*1.96)*10.);
      c=mix(c,vec3(1.46,.54,.127),ignition)+vec3(1.,.78,.46)*front*1.8;
      float alpha=(.096+.63*spark)*(.18+.67*flow)*(.43+s+.52*rise+ignition);
      alpha=mix(alpha,.066+.155*s+.19*strike+.096*attack,filament);
      emit(p,c*alpha*nearby*(.72+.28*bow+.67*t*t),1.09+1.13*spark+front*.8);
    }`,{extra:u,order:9,seed:1981})
  const spark=ctx.points(17800,point+`
    uniform float elapsed,strike;uniform vec3 target;
    void main(){
      float t=max(0.,elapsed-.51-.32*aSeed.x);
      vec3 ray=normalize(aSeed.xyz-.5);
      vec3 p=target+ray*(.091+12.*aSeed.w)*(1.-exp(-1.91*t));
      emit(p,mix(copper,ivory,aSeed.z)*strike*exp(-1.6*t)*ramp(.0,.14,t),1.32+2.3*aSeed.y);
    }`,{extra:u,order:10})
  return (planet,x,y,z,r,amount,t,strike)=>{
    place(root,x,y,z,r)
    root.rotation.set(-.09,.18*Math.sin(.149*ctx.u.travel.value),-.17+.051*Math.cos(ctx.u.time.value*.138))
    const lon=-.202*Math.PI,lat=-.032*Math.PI
    const N=u.normalOut.value.set(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat))
      .applyQuaternion(root.quaternion)
    const target=u.target.value.copy(root.position).addScaledVector(N,r*1.007)
    const launch=u.launch.value.subVectors(target,planet.root.position).normalize()
    launch.z+=.34;launch.y+=.15
    u.source.value.copy(planet.root.position).addScaledVector(launch.normalize(),planet.root.scale.x*1.018)
    atmo.value=u.visibility.value=amount
    u.nearby.value=amount
    river.visible=root.visible&&amount>.003
    spark.visible=river.visible&&t>.36&&strike>.001
    u.strike.value=strike
    u.elapsed.value=t
  }
}

export function tide(ctx){
  const planet=earth(ctx),giant=gasGiant(ctx)
  ctx.u.sunpos.value.set(-.57,.27)
  ctx.u.sunlight.value.set(.71,.48,.19).normalize()
  return ({s,t,portrait:h,focus,power})=>{
    const travel=ctx.u.travel.value
    const x=mix(-5.84,-2.1,h)+.56*Math.sin(travel*.42)+focus*.42-power*.46
    place(planet.root,x,-1.12-h*3.05+.56*Math.cos(travel*.34),.33+.3*focus,2.14+.24*focus+.07*s.bass)
    planet.root.rotation.set(.26,-1.78+.112*travel,-.49)
    const dim=1-.68*ease(-.61,-.13,t)*ease(.119,.0,t)
    planet.u.shadow.value=dim
    ctx.u.dim.value=dim
    giant(planet,7.92-5.65*h-.63*focus+.62*Math.sin(travel*.24),1.08+4.59*h+.19*Math.cos(.41*travel),
      -5.4+1.12*focus+.33*power,7.97-2.31*h,dim,t,power)
    return {d:14.7+1.22*power-1.51*focus,pitch:.045,yaw:.054*Math.sin(s.path*.21),fit:1.34-.54*h,drag:.49}
  }
}
