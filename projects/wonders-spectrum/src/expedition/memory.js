import {random,uniforms,attributes,seeds,point,ease} from './space.js'

// 合成纹线。内圈用偏心螺旋，指腹下缘逐步过渡为拱线，不读取任何人的指纹。
function ridges(n){
  const data=new Float32Array(n*3),rand=random(1092)
  const {hypot,atan2,sin,cos,abs,round,PI}=Math
  let i=0
  while(i<n){
    const u=2*rand()-1,y=2*rand()-1
    if(u*u+y*y>1)continue
    const x=u*(1-.098*y)-.075*y+.028*sin(5*y)
    const a=x+.14*y+.018*sin(14*y+4*x)+.071*cos(y*5+x*2)
    const b=y-.126-.09*sin(3.32*x)+.015*cos(14*x+6*y)
    const radius=hypot(a,b*.77)
    const whorl=radius+.035*sin(6*a+4*b)*radius+.024*sin(b*7-a*3)
    const arch=.94+.81*y-.27*a*a+.06*sin(5*x-.43)
    const d=.5*(whorl+arch-hypot(arch-whorl,.052))
    let line=d*22+atan2(b,a)/(2*PI)+.06*sin(27*y+26*x)
    for(const [px,py,sign] of [[-.48,.06,1],[.3,.51,-1],[.55,-.17,1],[-.22,-.62,-1]])
      line+=sign*atan2(y-py,x-px)/(2*PI)
    const cut=abs(line-round(line))
    if(cut>.178&&rand()>.012)continue
    data.set([x,y,Math.max(0,1-cut*4)],i++*3)
  }
  return data
}

export function memory(ctx){
  const n=156000,g=attributes(seeds(n,827),{printPoint:[ridges(n),3]})
  const u=uniforms({shape:0})
  ctx.points(n,point+`
    in vec3 printPoint;
    uniform float shape;
    void main(){
      float lane=floor(aSeed.x*64.),l=level(lane),side=sign(aSeed.y-.5);
      float node=step(.953,aSeed.z);
      bool rung=aSeed.z<.38;
      float d=rung||node>.5?(lane+.5)/64.:aSeed.x;
      float a=d*TAU*(2.27-.29*rise-.15*bass)+travel*.91+.23*sin(9.*d-1.5*travel);
      float gate=bell(9.*(fract(d-.23*travel)-.5));
      float fibre=floor(6.*aSeed.w);
      float width=.035+.18*fract(6.*aSeed.w);
      float rad=TAU*fibre/6.+24.*d+travel*1.7;
      float span=(1.71+.3*bass+.39*rise+.26*gate);
      float along=rung?(abs(aSeed.y*2.-1.)*(.85+.15*l)+.15*(1.-l)):1.;
      vec3 offset=vec3(width*sin(rad),width*cos(rad),.075*sin(rad*2.));
      vec3 fuzz=vec3(hash(aSeed.z),hash(aSeed.y),hash(aSeed.w))-.5;
      if(rung)offset=fuzz*.083;
      else if(node>.5)offset=normalize(fuzz)*(.116+.17*l)*sqrt(aSeed.w);
      else offset+=fuzz*(.042+.55*pow(aSeed.z,13.));
      vec3 dna=vec3((d-.5)*15.6,span*side*along,0.)+offset;
      dna.yz=rot(a)*dna.yz;
      dna.y+=.42*sin(7.51*d+travel*.46);
      dna.z+=.59*cos(d*6.23-travel*.38);
      dna.xy=rot(.34+.12*sin(travel*.31)+1.01*portrait)*dna.xy;
      float dotLight=pow(aSeed.w,12.);
      vec3 seq=mix(vec3(.035,.55,1.18),vec3(1.35,.285,.04),step(0.,side));
      seq=mix(seq,side<0.?vec3(.38,1.21,.92):ivory,.47*l+.47*gate);
      float lit=(.18+.37*l+.57*gate+.59*dotLight)*(.57+.42*aSeed.z);
      lit*=rung?.34+.53*l:1.;
      lit*=.82+.16*dna.z;
      vec3 printPos=vec3(printPoint.x*3.69,printPoint.y*5.04,1.21-2.5*dot(printPoint.xy,printPoint.xy));
      float bin=level((.5+.5*printPoint.y)*64.);
      float sweep=bell((printPoint.y-1.18*sin(travel*1.24))*14.);
      float core=length(printPoint.xy);
      float trace=pow(.5+.5*cos(23.*core-travel*4.19+printPoint.x*2.6),8.);
      printPos.z+=.15*printPoint.z+.41*bin+.24*trace;
      printPos.xz=rot(.46*sin(travel*.59))*printPos.xz;
      printPos.xy=rot(-.162+.12*cos(travel*.41))*printPos.xy;
      vec3 lines=mix(vec3(.039,.32,.91),vec3(.28,1.05,.97),.37+.26*bin+.26*printPoint.x);
      lines=mix(lines,mix(copper,ivory,printPoint.z),sat(sweep+trace*.42+sq(bin)*.38));
      float ink=(.23+.36*bin+.46*dotLight+.16*trace+.55*sweep)*(.15+.85*printPoint.z);
      float k=ramp(.22*aSeed.x,.74+.26*aSeed.x,shape),flight=4.*k*(1.-k);
      vec3 p=mix(dna,printPos,k);
      p+=flight*vec3(4.2*cos(aSeed.w*TAU),3.17*sin(aSeed.w*TAU),6.*(aSeed.z-.39));
      p.xy=rot(flight*side*.88)*p.xy;
      vec3 c=mix(seq*lit,lines*ink,k);
      emit(p,c*(1.+2.45*flight+.8*portrait),1.35+.54*l+1.12*dotLight+.46*gate+.41*node+.76*flight);
    }`,{geometry:g,extra:u})
  // 环绕指纹的 64 道短码与双链上的碱基一一对齐。
  ctx.points(14200,point+`
    uniform float shape;
    void main(){
      float lane=floor(aSeed.x*64.),l=level(lane);
      float t=fract(aSeed.y+.11*travel);
      float r=5.03+.52*aSeed.w+.38*l+.18*sin(lane+travel);
      float a=(lane+.74*t)*TAU/64.+.11*travel;
      vec3 p=vec3(r*cos(a),r*sin(a),.23*sin(a*4.));
      p.yz=rot(1.24+.2*sin(travel*.33))*p.yz;
      p.xy=rot(-.26)*p.xy;
      vec3 c=mix(ice,ivory,step(.79,l));
      emit(p,c*(.046+.36*l)*shape*sin(t*PI),.96+1.4*l);
    }`,{extra:u,seed:73})
  const b=ctx.u
  b.sunpos.value.set(-.46,-.18)
  b.flare.value=.25
  b.dim.value=.51
  b.warp.value=.18
  return ({s,t,power,focus,portrait:h})=>{
    const k=ease(-.29,1.86,t)
    const shape=u.shape.value=s.number%2?k:1-k
    b.band.value=.24+.65*power
    const frame=14.22+2.18*h*(1-shape)
    return {d:frame+1.24*power-.93*focus,pitch:.075,fit:1.38-.67*h,yaw:.105*Math.sin(s.path*.48)}
  }
}
