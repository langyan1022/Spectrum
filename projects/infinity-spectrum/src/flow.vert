#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 mote;
layout(location=1) in vec4 velocity;
uniform vec4 gold, ice;
uniform vec4 orbit;      // 相位、角速度、鼓点冲量、星尾采样时间
uniform vec3 wake[36];
uniform vec2 link;       // 穿过双星占光程的比例、两颗星共同收到的能量
uniform vec2 packets[6];
uniform vec2 screen;
uniform vec4 lens;       // 焦点、比例和相机距离
uniform mat3 camera;
uniform vec4 sound;      // 低音、中音、高音和鼓点
uniform vec4 config;     // 灵气比例、双星亮度、曝光、采样密度
uniform vec4 clock;      // 时间、轨道相位、棱晶亮度、高音起音
uniform vec4 taiji;      // 显现程度、自转角、流动时间、起音强度
uniform mat3 tide;
uniform vec2 surges[6];
vec3 body(float u,vec2 section,float time,float beat);
uniform sampler2D spectrum;
uniform int layer;
uniform int steps;
out vec3 radiance;
out float type;
const float TAU=6.28318530718;

uint mixBits(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  return x ^ (x >> 16);
}
float hash(uint x) {return float(mixBits(x)) * (1./4294967296.);}
vec3 noise3(uint x) {return vec3(hash(x),hash(x+671991u),hash(x+87337u));}
float square(float x) {return x*x;}
vec3 plasma(float side,float hue,float heat,float aura) {
  vec3 red = mix(vec3(1.,.003,.08),vec3(1.,.052,.014),hue);
  vec3 blue = mix(vec3(.023,.056,1.),vec3(.009,.555,1.),hue);
  vec3 fire = mix(vec3(1.,.067,.005),vec3(1.,.63,.08),hue);
  vec3 water = mix(vec3(.008,.063,.49),vec3(.009,1.,.56),hue);
  vec3 low = mix(mix(red,blue,side),mix(fire,water,side),aura);
  vec3 hi = mix(mix(vec3(1.,.47,.34),vec3(.36,.92,1.),side),
                mix(vec3(1.,.91,.51),vec3(.61,1.,.97),side),aura);
  return mix(low,hi,heat*heat);
}

// 同一对引力源同时影响光纤、云幕和亮点，越靠近星面，轨迹的弯曲越明显。
vec3 gravitate(vec3 p, float scale) {
  vec3 da=gold.xyz-p, db=ice.xyz-p;
  float wa=1.14/(.36+dot(da,da));
  float wb=1./(.36+dot(db,db));
  vec3 force=da*wa*wa+db*wb*wb;
  vec3 axis=vec3(.223,-.613,.758);
  return p+scale*(force+.54*cross(axis,force))/(1.+.53*length(force));
}
vec3 starTail(float side,float life) {
  float index=max(0.,life*34.-orbit.w);
  int i=min(34,int(index));
  vec3 samplePos=mix(wake[i],wake[i+1],fract(index));
  samplePos=mix(gold.xyz,samplePos,smoothstep(0.,max(.001,orbit.w),life*34.));
  return samplePos*mix(1.,-1.14,side);
}

// 外圈和星间的光流使用同一个切线。入射方向追随星尾，出射方向随公转向前转动。
vec3 launch(float side,float pole,vec3 lateral) {
  float arm=side*2.-1.;
  vec3 dir=vec3(.76*arm,pole,.29*pole*arm);
  return normalize(dir-pole*arm*lateral*(.46+.18*orbit.z));
}

struct Route {
  vec3 center;
  float width;
  float dye;
  float neck;
  float bow;
};
Route route(float progress, float x, float y, vec3 path, float strand, float ribbon) {
  vec3 axis=normalize(ice.xyz-gold.xyz);
  vec3 lateral=normalize(cross(vec3(.223,-.613,.758),axis));
  vec3 normal=cross(axis,lateral);
  float extent=4.6*3.14159265*cos(.25*TAU*link.x);
  if (progress<link.x) {
    // 两条方向相反的三次 Hermite 曲线连接同一对星面。
    float side=step(0.,y);
    float arm=side*2.-1.;
    float t=progress/link.x;
    vec3 a=mix(gold.xyz,ice.xyz,side);
    vec3 b=mix(ice.xyz,gold.xyz,side);
    vec3 inDir=-launch(side,1.,lateral);
    vec3 outDir=launch(1.-side,-1.,lateral);
    float arch=t*(1.-t);
    vec3 center=mix(a,b,t*t*(3.-2.*t))+arch*extent*link.x*mix(inDir,-outDir,t);
    float coil=16.*arch*arch;
    float angle=(.5-t)*arm*5.15+.51*sin(2.*orbit.x)+.39*sin(clock.y*1.15);
    angle+=ribbon*(.54+.26*orbit.z);
    vec3 curl=lateral*cos(angle)+normal*sin(angle);
    float radius=.285+.085*orbit.z+.082*ribbon+.023*sin(strand+clock.y);
    center+=arm*curl*(coil*radius);
    float dye=mix(side,1.-side,smoothstep(.53,.995,t));
    return Route(center,4.*arch*(.14+.07*orbit.z),dye,1.,coil);
  }
  float side=step(0.,x);
  float arm=side*2.-1.;
  float pole=sign(x*y);
  float dist=min(progress-link.x,1.-progress);
  float blend=smoothstep(0.,.274,dist);
  vec3 host=mix(gold.xyz,ice.xyz,side);
  vec3 origin=starTail(side,.94*dist);
  vec3 lead=host+launch(side,pole,lateral)*(extent*dist);
  // 越靠外的光丝越晚响应星核的位移，弧度沿着两条悬臂传播。
  float give=smoothstep(.0,.135,dist);
  vec3 center=mix(lead,path,blend);
  center+=give*(.125*origin+(origin-host)*(.65-.54*blend));
  float neck=1.-smoothstep(0.,.238,dist);
  float coil=sin(dist*17.+clock.y*1.28+ribbon*1.32);
  center+=arm*normal*coil*(.12+.06*orbit.z)*ribbon*give;
  float width=smoothstep(0.,.167,dist)*.75+.25*smoothstep(0.,.045,dist);
  float dye=mix(side,1.-side,.21*give*neck);
  return Route(center,width,dye,neck,0.);
}

// 相隔半圈的两组粒子读取同一批起音。波峰束紧光丝，尾部将光丝解开。
vec2 disturbance(float progress) {
  vec2 value=vec2(0.);
  for (int i=0;i<6;i++) {
    float age=packets[i].x-progress;
    float strength=packets[i].y;
    value.x+=strength*(1.-smoothstep(.0,.026,abs(age)));
    value.y+=strength*(1.-smoothstep(.0,.085,abs(age-.054)));
  }
  return min(vec2(1.),value);
}

void main() {
  int index = gl_VertexID;
  uint uid = uint(index) + uint(layer)*459901u;
  vec3 rnd = noise3(uid);
  float key = hash(uid+887391u);
  float aura = config.x;
  float binary = config.y;
  float time = clock.x;
  float travel = clock.y;
  float bass = sound.x, mid = sound.y, air = sound.z, kick = sound.w;
  vec3 p = vec3(0.);
  vec3 color = vec3(1.);
  float alpha = 1., size = 1.5;
  type = 0.;
  if (layer == 0) {
    // 远景和前景悬浮尘粒共用镜头，保留透视差。
    float theta = rnd.x*TAU+time*.008;
    float r = 1.2+pow(rnd.y,.8)*10.5;
    p = vec3(cos(theta)*r, sin(theta)*r*.66, (rnd.z-.64)*12.4);
    p.y += .115*sin(time*.27+key*22.);
    float power = hash(uid+77u);
    float side = smoothstep(-1.,1.,p.x);
    color = mix(plasma(side,.72,.12,aura),vec3(.65,.8,.95),.26+key*.63);
    alpha = (.064+.46*power*power)*(.49+.51*square(sin(11.*key+time*.42)));
    size = .52+pow(key,3.)*1.48;
    if (key>.992) { size = 9.+16.*power; type=2.; alpha*=1.76; }
    if(binary>.001 && dot(p,p)<12.) {
      float influence=binary*(1.-smoothstep(1.6,3.45,length(p)));
      p=gravitate(p,influence*(.46+.28*orbit.z));
      alpha*=1.+influence*1.8;
    }
  } else if (layer <= 5) {
    bool filament = layer==1;
    bool veil = layer==2;
    bool ember = layer==3;
    bool tracer = layer==4;
    bool node = layer==5;
    int lane = index/steps;
    bool opposite=tracer && lane>=38;
    if (opposite) lane-=38;
    bool packet=node && index>=6;
    float energy=0.;
    float strand = float(lane);
    float along = (float(index%steps)+.5)/float(steps);
    vec3 family = noise3(uint(lane+11));
    float u;
    float tail = 0.;
    if (filament) {
      u = TAU*along+.1*family.y;
    } else if (tracer) {
      tail = along;
      u = TAU*fract(family.x+travel*(.085+.074*family.z)) - tail*(.075+.34*family.y);
      if (opposite) u+=.5*TAU;
    } else if (packet && taiji.x>binary) {
      vec2 signal=surges[(index-6)/2];
      u=.5*TAU*(.435+signal.x+float(index%2));
      energy=signal.y*smoothstep(.0,.033,signal.x)*(1.-smoothstep(.971,1.,signal.x));
    } else if (packet) {
      vec2 wave=packets[(index-6)/2];
      float position=min(1.,wave.x);
      u=TAU*(.75-.25*link.x+.5*position+.5*float(index%2));
      energy=wave.y*smoothstep(.0,.035,position)*(1.-smoothstep(.975,1.,position));
    } else if (node) {
      u = TAU*float(index)/6.+.50+travel*.145;
    } else {
      u = TAU*fract(rnd.x + travel*(.033+.048*family.y+.004*rnd.y));
    }
    float x = cos(u), y = sin(u);
    float sin2 = 2.*x*y, cos2 = x*x-y*y;
    float side = smoothstep(-.28,.28,x);
    float flight = fract((u + .25*TAU)/3.14159265);
    vec4 past = texture(spectrum,vec2(.036+.93*flight,.75));
    past *= smoothstep(0.,.097,min(flight,1.-flight));
    float pos = mix(.05+.46*family.x,.51+.47*family.x,side);
    vec2 band = texture(spectrum,vec2(pos,.25)).rg;
    float shock = past.r;
    float bend = past.g;
    float high = past.b;
    float pulse = .24*past.a+.55*shock+.21*band.r;
    // 原 ∞ 曲线的切线、横向和副法线组成三维标架。
    vec3 path = vec3(4.6*x,1.95*sin2,1.8*sin2*x);
    path.z += y*exp(-.77*path.x*path.x)*.29;
    vec3 tangent = normalize(vec3(-4.6*y,3.9*cos2,1.8*(2.*cos2*x-sin2*y)));
    vec3 n = normalize(vec3(-tangent.y,tangent.x,0.));
    vec3 b = cross(tangent,n);
    float twist = .97*sin(2.*u+time*.24)+.42*sin(3.*u-time*.16)
      +.51*sin(5.*u+travel*.35)+.75*bend+.82*shock;
    float swell = 1.+.027*bass+(.066-.029*binary)*shock;
    path *= vec3(swell,1.+.051*bass+(.089-.025*binary)*bend,1.+.08*mid);
    path += n*(.035*sin(5.*u-time*.77)+.06*sin(7.*u+travel*.58)*bend+
      .08*past.a*sin(3.*u-time)+.115*shock*cos(4.*u));
    float wide = (.38+.086*sin(3.*u+time*.41)+.05*cos(8.*u-.7*time))*(1.+.52*pulse+.26*bend);
    float hue = clamp(family.y*.58+.21+.18*sin(3.*u+.7*strand),0.,1.);
    float heat = 0.;
    vec2 off;
    if (filament || tracer) {
      float group = mod(strand,22.);
      float across = (group-10.5)/10.5;
      float strandPhase = TAU*family.z;
      float angle = twist+across*.72+.37*sin(3.*u+strandPhase*.38+travel*.24);
      float loosen = float(lane>=22);
      float radius = across * wide * .85;
      radius += loosen*sign(across)*(.21+.5*family.x)*(.57+.43*cos(2.*u+family.y*3.+travel*.26));
      radius += .022*sin(12.*u+strandPhase+travel*.6)+.065*band.r*sin(u*7.+strandPhase);
      off = vec2(cos(angle),sin(angle))*radius
        +vec2(.045*sin(u*5.+strandPhase+time),.14*sin(3.*u+strandPhase+time*.36));
      off += aura*vec2(.14*cos(5.*u+travel*.3+strand),.08*sin(8.*u+strand));
      if (filament) {
        float tick = fract(family.x+travel*(.076+.069*family.y)-u/TAU);
        float head = exp(-tick*128.)+.49*exp(-tick*16.);
        heat = clamp(.04+.34*family.x+.77*head+.29*shock,0.,1.);
        alpha = (.57+.25*family.y+.47*head+.39*pulse+.53*band.r)*mix(1.,.23,loosen);
        alpha *= mix(1.,.043,aura) * (.74+.26*sin(4.*u+strand*.45+travel*.56));
        alpha *= 2900./float(steps);
        size = 2.05+.27*band.r+.45*head;
      } else {
        heat = .28+.69*exp(-tail*4.);
        alpha = (.78+4.*exp(-tail*10.))*square(1.-tail)*(1.+1.22*band.r+.99*high);
        alpha *= mix(1.,.09,aura)*(.52+.48*family.y);
        size = 1.55+1.2*exp(-tail*4.);
        if (index%steps==0) {size=17.+28.*family.y; type=2.; alpha*=1.42;}
        if (opposite) alpha*=binary;
        else if (lane>=19) alpha*=1.-binary;
      }
    } else if (node) {
      off=vec2(0.);
      heat = .96;
      alpha = 2.46+2.2*shock+1.4*band.r;
      type = 2.;
      size = 45.+30.*band.r+19.*kick;
      if (packet) {
        size=42.+37.*energy;
        alpha=5.1*energy*max(binary,taiji.x);
      } else alpha*=1.-.48*binary;
    } else {
      // 同一批粒子可以从束状流线展开为不断翻卷的多层薄幕。
      float life = fract(key*5.91+travel*(.105+.092*family.x));
      float phi = mix(TAU*family.x,TAU*mod(strand,7.)/7.,aura);
      float a = twist + phi + .79*sin(3.*u+phi+time*.24) + .27*sin(9.*u+phi*2.-travel*.45);
      vec2 arm = vec2(cos(a),sin(a));
      vec2 normal = vec2(-arm.y,arm.x);
      float dist = rnd.y*2.-1.;
      float envelope = sin(3.*u+family.x*TAU+time*.38)*.5+.5;
      float spread = pow(rnd.z,3.)*sign(dist);
      float taper = .65+.35*envelope;
      float r = wide*(.48+.86*family.z)*dist;
      float jitter = (.022+.068*family.y)*spread;
      vec2 thread = vec2(cos(twist+.54*dist),sin(twist+.54*dist))*r;
      thread += (.11+.22*family.y)*vec2(sin(phi+u*4.+travel*.27),cos(phi+u*3.-time*.52));
      thread += normal*(.064+.21*high+.054*pulse)*spread;
      float fold = sin(4.*u-time*.27+phi)+.4*sin(7.*u+travel*.32+phi*2.);
      float d = dist*(.12+.88*abs(dist));
      float pressure = .29+.24*fold+.17*cos(3.*u+phi*2.-time*.28)+.17*bend;
      float sway = .12*sin(9.*u+3.*d+time*.52+phi);
      float curl = 1.22*d+.25*fold+.21*sin(11.*u-time*.64+phi*2.);
      float width = .39+.19*envelope+.18*bend+.16*shock;
      vec2 silk = arm*(pressure+sway+.71*width*sin(curl*2.)+jitter*.47)
        +normal*(.14*fold+width*d*cos(curl*1.85)+.04*spread+.14*sin(5.*u+phi-time*.53));
      silk += .068*vec2(sin(13.*u+5.*d+phi-time),cos(10.*u+7.*d+phi+time))*(.57+.66*bend);
      off = mix(thread,silk,aura);
      float twistLight = .48+.52*square(cos(5.*u-.86*travel+phi));
      heat = clamp(.06+.32*key+.23*family.z+.26*shock+.12*band.r,0.,1.);
      hue = mix(hue,.52+.44*sin(phi+u*2.+time*.36),aura);
      if (veil) {
        size = .76+1.25*square(key)+.33*high;
        alpha = (.082+.36*pow(rnd.z,3.)+.11*family.y)*twistLight*taper;
        alpha *= (1.+.43*band.r+.55*pulse+1.32*high+.46*band.g)*mix(.81,2.45,aura);
        float crest = pow(1.-abs(dist),5.);
        alpha *= 1.+aura*.88*crest;
        heat = min(1.,heat+aura*.42*crest);
        if (key>.989) {
          alpha *= 2.1;
          size *= 1.29;
        }
        if (key>.998) {
          type=2.; size=6.+19.*rnd.z; alpha*=1.9;
        } else if (rnd.z<.022) {
          size = (6.+10.*family.z)*(1.+.43*air);
          alpha *= .076;
          type=1.;
        }
      } else {
        float rise = life*life;
        float scatter = (.81+1.86*family.y) * (1.+.72*high+.38*air+.14*shock);
        off += arm*(rise*scatter)*(.6+.4*rnd.z);
        off += normal*(sin(3.8*life+phi+.6*time)*.38*life);
        path.y += rise*(.42+aura*.95)*(.55+.78*rnd.z);
        path.z += .94*rise*dist;
        float fade = smoothstep(0.,.13,life)*(1.-smoothstep(.38,1.,life));
        size = .74+1.25*key+.62*high;
        alpha = (.21+.8*key)*fade*(.85+1.27*high+.6*band.g);
        if (key>.963) {
          size=5.+11.*rnd.x; type=2.; alpha*=1.68;
        }
      }
    }
    p = path+n*off.x+b*off.y;
    color = plasma(side, hue, heat, aura);
    if (node) color=mix(color,vec3(.93,.96,1.),.59);
    float journey=fract(flight+.065);
    float flare=0.;
    if (taiji.x>.001) {
      for(int j=0;j<6;j++) {
        float lag=surges[j].x-journey;
        flare+=surges[j].y*(1.-smoothstep(.0,.046,abs(lag-.014)));
      }
      flare=min(1.35,flare)*taiji.x;
      p=mix(p,path,.29*min(flare,1.));
      color=mix(color,plasma(side,.86,.97,aura),.36*flare);
      alpha*=1.+.87*flare;
      size*=1.+.14*flare;
    }
    if (taiji.x>.001 && abs(path.x)<3.38) {
      // 沿鱼尾的切线汇入圆周。两条外环的流向分别对应上方入口和下方出口。
      float d=abs(path.x);
      float pole=sign(x*y);
      float reach=taiji.x*(1.-smoothstep(.92,2.64,d));
      float turn=square(1.-min(1.,d/2.48));
      float theta=step(x,0.)*.5*TAU+sign(y)*.42;
      theta+=turn*(1.03+.16*taiji.w+.33*family.y)-taiji.y;
      theta+=turn*.2*sin(2.*theta);
      float ribbon=2.*family.y-1.;
      float swirl=.035*sin(taiji.z*1.7+2.*theta+ribbon);
      float radius=.966+swirl+.082*d*d+.052*ribbon;
      vec3 inlet=tide*vec3(radius*vec2(cos(theta),sin(theta)),.09*ribbon+.062*pole);
      float fan=ember ? .85 : veil ? .46 : .21;
      vec3 stream=inlet+fan*(p-path);
      p=mix(p,stream,reach);
      float tip=pow(abs(sin(theta)),10.);
      vec3 tint=plasma(.5-.5*cos(theta),.84,.46+.26*tip,aura);
      color=mix(color,tint,reach*turn);
      float fade=smoothstep(.065,1.21,d);
      float weight=filament ? .61 : veil ? .53 : 1.;
      float power=mix(1.,fade*weight*(1.+.47*tip+.4*taiji.w),reach);
      // 一部分光丝从外环进入鱼眼，再沿真实的鱼身截面游到尾尖并接入另一翼。
      bool bridge=node || tracer || (filament && lane%4==1) || (veil && lane%5==2);
      float transit=fract(journey+.07);
      if(bridge && transit<.27) {
        float t=clamp((transit-.07)/.13,0.,1.);
        float handoff=smoothstep(0.,.07,transit)*(1.-smoothstep(.2,.27,transit));
        float orient=sign(y);
        float a=sin(t*3.14159)*(.64*ribbon+.36*sin(t*8.+taiji.z+family.x));
        float normal=sign((camera*tide[2]).z);
        vec3 backbone=body((1.+2.*t)/3.,vec2(sin(a),cos(a)*normal),taiji.z,taiji.w);
        backbone.z*=smoothstep(.0,.23,t);
        backbone.xy*=orient;
        vec3 anchor=tide*backbone;
        vec3 axis=normalize(tide[2]);
        vec3 curl=cross(axis,anchor-p);
        float sweep=handoff*(1.-handoff);
        vec3 transfer=mix(p,anchor,handoff)+curl*(sweep*(1.87+.34*ribbon));
        // 出射段沿圆周外侧绕行，避免抄近路穿过另一条鱼的腹部。
        if(transit>.20) {
          vec3 radial=transfer-axis*dot(axis,transfer);
          float r=length(radial);
          transfer+=radial*max(0.,length(tide[0])*.987-r)/max(r,.01)*smoothstep(0.,.083,sweep);
        }
        p=mix(p,transfer,taiji.x);
        float dye=mix(step(0.,y),step(y,0.),smoothstep(.0,.81,t));
        vec3 light=plasma(dye,.8,.46+min(.49,flare*.43),aura);
        color=mix(color,light,taiji.x*handoff*(node ? .42 : .9));
        float gain=node ? 1.29 : tracer ? .34 : filament ? mix(.26,1.83,aura) : .126;
        power=mix(power,gain,taiji.x*handoff);
        if (!node) power*=1.-2.38*sweep*taiji.x;
      }
      alpha*=power;
    }
    if (clock.z>.001 && abs(path.x)<2.68) {
      float d=abs(path.x);
      float near=clock.z*(1.-smoothstep(.46,2.65,d));
      float focus=near*(1.-smoothstep(.58,1.42,d));
      float exitBeam=1.-smoothstep(-.54,.0,path.x*y);
      float wavelength=family.x*2.-1.;
      // 从上方进入的光流集中到晶面，出射的光流沿不同角度展开。
      float fan=exitBeam*smoothstep(.19,1.3,d)*near;
      float spread=filament || node || tracer ? .13 : veil ? .34 : .77;
      vec3 inside=vec3(path.x,.61*path.x*y,.4*path.z)+(p-path)*spread;
      p=mix(p,inside,near);
      p.y+=wavelength*fan*(.4+.18*air+.09*sin(travel*.83));
      p.z+=wavelength*fan*.46;
      vec3 spectrumColor=.53+.47*cos(vec3(0.,-2.09,-4.19)+family.x*5.17+.41);
      color=mix(color,spectrumColor,fan*(filament || tracer ? .94 : .66));
      float flash=exp(-square((d-.53)*7.))*focus;
      color=mix(color,vec3(1.),flash*(.22+.18*kick));
      float flux=filament ? mix(.50,2.47,aura) : veil ? .49 : 1.;
      alpha*=mix(1.,flux,focus)*(1.+.65*flash+fan*.71);
    }
    if(binary>.001) {
      float progress=fract(flight+.5*link.x);
      vec2 wave=disturbance(progress);
      float ribbon=node ? 0. : 2.*family.y-1.;
      Route beam=route(progress,x,y,path,strand,ribbon);
      float neck=beam.neck;
      float bow=beam.bow;
      bool wire=filament || tracer || node;
      float spread=beam.width*(1.-.12*wave.x+.155*wave.y);
      vec3 bound=beam.center+(p-path)*spread;
      // 让一股纤维带着上一颗恒星的颜色穿过另一侧，在外圈缠回主束。
      bool carry=(filament || tracer) && mod(strand,22.)<4.;
      if(carry) {
        float source=progress<link.x ? step(0.,y) : step(x,0.);
        beam.dye=mix(source,1.-source,smoothstep(.37,.82,progress));
        float spiral=TAU*(1.62*progress-.061*travel)+.16*ribbon;
        vec3 thread=cos(spiral)*n+sin(spiral)*b;
        float w=.34+.031*mod(strand,4.)+.054*wave.y;
        bound=beam.center+(w*thread+.2*(p-path))*beam.width;
      }
      if (!wire) {
        vec3 bent=gravitate(p,neck*(.48+.19*orbit.z));
        float freedom=veil ? mix(.14,.73,aura) : .88;
        bound=mix(bound,bent,freedom*neck*(.48+.52*family.z));
      }
      p=mix(p,bound,binary);
      float radius=min(length(p-gold.xyz),length(p-ice.xyz));
      float edge=smoothstep(.04,.38,radius);
      float envelope=neck*(1.-edge);
      float heatWave=mix(.32,.18,aura)*wave.x+.064*wave.y;
      float tint=clamp(heat+.054*neck+.06*bow+heatWave,0.,.96);
      if(filament) tint*=1.-.33*neck;
      vec3 hot=plasma(beam.dye,hue,tint,aura);
      if(node) hot=mix(hot,vec3(1.),packet ? .61 : .36);
      color=mix(color,hot,binary);
      float gain=1.+.64*wave.x+.2*wave.y;
      if(filament) {
        gain*=mix(1.,mix(.76,2.18,aura),neck)*(1.-.935*envelope);
        gain*=.93-.36*bow+.16*orbit.z*neck;
        if(carry) gain*=.70;
      } else if (tracer) {
        gain*=(1.-.83*envelope)*(1.-.42*neck);
      } else if (!node) {
        gain*=1.-neck*mix(.75,.815,aura);
        gain*=1.-.77*envelope;
      }
      alpha*=mix(1.,gain,binary);
      size*=1.+binary*(.072*wave.x-.044*neck);
    }
  } else if (layer==9) {
    // 亮点的速度决定星迹长度，颜色记录最近一次经过的星核。
    float lag=float(index)/9.;
    float brightness=hash(uint(gl_InstanceID)+193u);
    vec3 speed=velocity.xyz;
    p=mote.xyz-speed*lag*(.017+.023*brightness);
    float heat=min(1.,.14+.072*length(speed)+.155*orbit.z);
    color=plasma(velocity.w,.78,heat,aura);
    size=1.14+brightness*.87;
    alpha=binary*mote.w*pow(1.-lag,1.65)*(.085+1.11*pow(brightness,4.));
    if(index==0 && brightness>.946) {
      size=7.+11.*key;
      type=2.;
      alpha*=2.4;
    }
  } else {
    float side = float(index/steps);
    float signX = side*2.-1.;
    float band = texture(spectrum,vec2(.16+.59*side,.25)).r;
    float life = layer==7 ? pow(rnd.x,1.1) : 0.;
    vec4 star=mix(gold,ice,side);
    p=star.xyz;
    float partner=mix(ice.w,gold.w,side);
    float charge=star.w+.56*partner+.38*orbit.z+.54*link.y;
    color=plasma(side,.65,.36,aura);
    if (layer==6) {
      type=4.;
      size=(157.-13.*side)*(1.+.034*band+.112*charge);
      alpha=1.04+.36*band+.64*charge;
    } else if(layer==7) {
      p=starTail(side,life);
      float strand=float(index%7);
      float angle = strand*2.39+life*12.+.86*sin(time*1.25+strand);
      float width = (.019+.21*life+.073*life*mid)*(.65+.52*rnd.y);
      p += (cos(angle)*p+sin(angle)*vec3(.223,-.613,.758))*width;
      p += width*(noise3(uid+771u)-.5)*(.25+.61*life);
      color=plasma(side,.77,.16+.52*exp(-life*8.),aura);
      size=.87+1.1*key;
      alpha=(.105+.21*rnd.z)*pow(1.-life,1.11)*(.5+.53*band+.37*min(orbit.y,5.));
    } else {
      float r = .106+.314*pow(rnd.z,1.55);
      float a = rnd.y*TAU+travel*.52/(r+.05)+2.*orbit.x;
      float spiral = .56+.44*cos(2.*a+23.*r-3.*orbit.x);
      r+=.036*spiral+.041*charge;
      vec3 disc = vec3(cos(a),sin(a)*.57,sin(a)*.82)*r;
      float lean = .65*signX+.47*cos(orbit.x);
      p+=vec3(cos(lean)*disc.x+sin(lean)*disc.y,-sin(lean)*disc.x+cos(lean)*disc.y,disc.z);
      p+=vec3(.03,.13,.059)*(noise3(uid+155u)-.5)*(.47+air);
      size=.69+1.25*key;
      alpha=(.10+.46*spiral)*(.71+.4*band+.38*charge)*(1.-rnd.z);
    }
    alpha*=binary;
  }
  vec3 view = camera*p;
  float z = lens.w-view.z;
  float persp = lens.w/max(.2,z);
  vec2 pt = vec2(view.x,view.y*.89)*persp;
  vec2 pos = lens.xy+pt*lens.z;
  gl_Position = vec4(2.*pos/screen-1.,0.,1.);
  float pixel = clamp(lens.z/110.,.41,2.85)*clamp(persp,.5,2.35);
  float sz = size*pixel;
  float diameter = clamp(sz,1.64,type==4.?480.:92.);
  gl_PointSize = diameter;
  float coverage = min(1.24,sz/diameter);
  if (layer==0) coverage=max(.68,coverage);
  if (layer==1) coverage=max(coverage,.66);
  float attenuation = smoothstep(.12,1.7,z)*clamp(.98+.105*view.z,.33,1.35);
  radiance = color*(alpha * coverage*coverage * config.z * attenuation);
  if (layer==2 || layer==3 || layer>=7) radiance /= config.w;
  if (alpha<.0001 || z<=.1) gl_Position=vec4(3.,3.,0.,1.);
}
