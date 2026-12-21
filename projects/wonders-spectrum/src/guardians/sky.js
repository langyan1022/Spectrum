import {skyLight} from './brush.js'
import {glow} from '../spirit.js'

// 月蚀边沿以连续角度读取 64 段频谱。云、山、银汉和倒影共享同一个视线方向。
export function firmament(ctx){
  ctx.sky(skyLight+`
    uniform float travel;
    const vec3 dawn=vec3(1.,.4,.106);
    float band(float a){
      float k=fract(a/TAU)*64.;
      return mix(level(floor(k)),level(mod(floor(k)+1.,64.)),smoothstep(.0,1.,fract(k)));
    }
    float ridge(vec2 p){
      float a=field(p)*.59+field(2.43*p)*.28+field(6.5*p)*.12+field(20.*p)*.061;
      return a;
    }
    void main(){
      vec2 slope=(uv*2.-1.+vec2(projectionMatrix[2][0],projectionMatrix[2][1]))/
        vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      vec3 ray=transpose(mat3(viewMatrix))*vec3(slope,-1.);
      vec2 q=ray.xy/max(.1,-ray.z);
      vec2 moon=(moonPos.xy-cameraPosition.xy)/(cameraPosition.z-moonPos.z);
      float R=4.73/(cameraPosition.z-moonPos.z)*(1.+.067*bass+.18*pull+.19*release);
      float horizon=-.113;
      float water=ramp(horizon+.035,horizon-.09,q.y);
      vec2 p=q; p.y=mix(q.y,horizon+abs(horizon-q.y)*.76,water);
      float track=field(vec2(q.x*108.,q.y*1160.+time*1.77));
      float ripple=field(vec2(q.x*37.+time*.56,q.y*372.));
      p.x+=water*(.35*track+.06*ripple-.205)*(.38+.58*bass);
      vec2 v=p-moon;
      float r=length(v),d=r-R,a=atan(v.y,v.x);
      float m=fb(p*vec2(4.57,7.83)+vec2(-time*.014,0.));
      float n=fb(p*vec2(7.49,18.26)+.87*m+vec2(time*.029,-time*.006));
      float f=fb(p*vec2(24.,75.)+vec2(n*.71-.083*time,n*.48));
      float vapour=sat((m*.39+n*.35+f*.26-.32)*3.26);
      float gold=halo(v.x,.32)*halo(v.y,.21);
      vec3 c=vec3(.002,.006,.018)+vec3(.008,.035,.089)*halo(p.y,.17);
      c+=vec3(.018,.082,.168)*pow(vapour,3.)*(.42+.65*halo(v.y,.33));
      c+=vec3(.11,.12,.21)*halo(v.y+.44*v.x-.085,.074)*sq(vapour)*(.42+.78*f);
      c+=star(q,59.,.8)*(.52+.84*vapour)+star(q,135.,.53)*.49;
      c+=ivory*star(q,21.,.46)*2.6;
      c+=dawn*(.049+.14*vapour)*gold;
      float b=band(a+.28*travel);
      vec2 raydir=v/max(.0001,r);
      float strands=field(raydir*113.+.39*time);
      float plume=fb(raydir*11.+r*1.66+time*.18);
      float extent=.004+.044*sq(b)+.015*strands+.023*pull;
      float haze=halo(d,.056+.012*charge);
      c+=dawn*(.264*haze*sq(plume+.07)+.071*halo(d,.19)*n);
      c+=mix(dawn,ivory,.29)*halo(d,extent)*(.41+1.68*b)*strands*sq(plume+.18);
      float flare=halo(v.y+R*.88,.0027)*halo(v.x,.23);
      c+=dawn*.37*flare;
      vec3 umbra=vec3(.003,.006,.016)+.022*vec3(1.,.65,.48)*sq(n)*ramp(-.22,0.,d);
      vec2 disc=v/R;
      vec3 sphere=vec3(disc,sqrt(max(0.,1.-dot(disc,disc))));
      vec3 sun=normalize(vec3(cos(.49*travel),.45+.23*sin(.42*travel),-.58+.38*mid));
      float day=ramp(-.18,.84,dot(sphere,sun));
      sphere.xy=rot(.41)*sphere.xy;
      sphere.xz=rot(.31*travel+.126*release)*sphere.xz;
      float planet=fb(sphere.xy*6.+sphere.z*2.9);
      float veil=fb(sphere.xy*14.+.78*planet+vec2(.27*time,sphere.z*8.));
      umbra+=mix(vec3(.025,.051,.114),vec3(.54,.227,.076),planet)*(.031+.74*day)*(.21+veil*planet*1.82);
      umbra+=dawn*.034*halo(d,.023)*(.4+n);
      float eclipse=ramp(.0005,-.0015,d);
      c=mix(c,umbra,eclipse);
      c+=dawn*halo(d,.0052)*(.53+.77*plume+.43*charge);
      c+=ivory*halo(d,.00122)*(1.55+.94*b+.51*strands);
      c+=dawn*halo(d-.007,.00053)*(.37+.91*plume);
      c+=ivory*flash*(.53*halo(d,.054)+.12*gold);
      float brume=ramp(.046,-.096,p.y)*vapour;
      c=mix(c,vec3(.045,.084,.162)+vec3(.76,.286,.074)*gold,brume*.47);
      // 远景四重山脊在两侧升起，中央为云海和月光留出空间。
      for(int j=0;j<4;j++){
        float l=float(j);
        float x=p.x+cameraPosition.x*(.004+.0025*l);
        float crag=ridge(vec2(x*9.2,15.9*l+1.09));
        float h=-.039-l*.04+(.075+.31*ramp(.15,.84,abs(x)))*pow(crag,1.53);
        float cliff=ramp(h+.003,h-.001,p.y);
        vec3 stone=mix(vec3(.003,.009,.025),vec3(.018,.082,.153),.74*crag);
        stone+=vec3(.12,.23,.31)*halo(h-p.y,.008)*sq(f)*crag;
        stone+=dawn*gold*(.11+.57*halo(h-p.y,.016)*sq(n));
        c=mix(c,stone*(1.-.17*l),cliff*(.5+.16*l));
        c+=vec3(.028,.078,.13)*halo(h-p.y-.019,.024)*sq(f+.33);
      }
      float blaze=halo(d-.59*max(0.,sincePeak),.012)*ramp(.0,.096,sincePeak)*ramp(1.62,.1,sincePeak);
      c+=(ivory*.25+vec3(.21,.44,.9)*vapour)*blaze;
      vec3 reflection=c*.44+vec3(.003,.011,.031);
      reflection+=vec3(.096,.22,.29)*sq(ripple)*sq(f)*(.39+track);
      reflection+=dawn*halo(p.x-moon.x,.109)*pow(ripple,4.)*track*(.63+.81*charge);
      c=mix(c,reflection,water);
      c+=mix(vec3(.015,.027,.063),vec3(.11,.13,.186),vapour)*sq(vapour)*halo(q.y+.27,.074);
      rgba=vec4(c,1.);
    }`)

  ctx.points(8800,skyLight+glow+`
    void main(){
      float t=fract(aSeed.x+.041*pathTime*(.35+aSeed.y));
      vec3 p=vec3(-24.+48.*t,20.*(aSeed.y-.48)+.57*sin(t*11.+aSeed.w*22.),aSeed.z*27.-17.);
      float s=spark(aSeed.w);
      vec3 color=mix(ice,ivory,step(.52,aSeed.w));
      shine(p,1.43+2.4*s,color*(.04+.81*s)*sin(t*PI)*(.59+.66*charge));
    }`,{seed:624,order:14})
}
