import {pole,glow} from './spirit.js'
import {passage} from './heaven-flight.js'

// 金印松开时，灵气沿两片门扇卷出。穿门时光丝从镜头两侧掠过。
export function passageWind(ctx){
  pole(ctx,2680,28,passage+glow+`
    void main(){
      float j=float(gl_InstanceID/2),s=gl_InstanceID%2==0?-1.:1.;
      float f=level(j*4.4+1.+s),q=aSeed.w;
      float t=aSeed.x,a=TAU*hash(j+1.);
      float front=crestLight(.14,.81);
      float activeGate=ramp(.01,.47,prelude)+front;
      vec3 joint=hinge(vec3(s*.094,-.77,.34),s);
      float turn=t*5.4+a+pathTime*.58;
      vec3 p=mix(joint,vec3(s*(2.7+3.51*hash(j)),1.16*cos(a)-.68,-.33),t);
      float radius=sin(PI*t)*(.31+.86*prelude+.72*f);
      p.xy+=vec2(s*.56*sin(turn),cos(turn))*radius;
      p.z+=sin(t*PI)*(2.6+.71*sin(turn)+3.61*front);
      p.xy+=vec2(aSeed.y-.5,aSeed.z-.5)*(.027+.65*pow(q,5.))*radius;
      float k=spark(q),w=pow(.5+.5*cos(t*9.5+pathTime*4.9+.73*j),5.);
      float fade=sin(t*PI)*activeGate*ramp(1.5,.51,journey);
      vec3 c=mix(vec3(.029,.74,.94),vec3(1.63,.74,.128),hash(j+27.));
      shine(p,1.23+.74*k,c*(.066+.28*w+.19*k)*fade*(.48+.52*f));
    }`)
  pole(ctx,1450,38,passage+glow+`
    void main(){
      float i=float(gl_InstanceID),q=aSeed.w,a=i*2.4;
      float t=fract(aSeed.x+pathTime*.42);
      float k=spark(q),f=level(i*1.61);
      float z=mix(-17.,9.,t);
      float b=1.1+.58*hash(i)+.47*sq(t);
      float r=a+.73*t+.91*pathTime;
      vec3 p=vec3(1.38*b*cos(r),b*sin(r)-1.02,z);
      p.xy+=(aSeed.yz-.5)*(.041+.43*pow(q,4.));
      float flare=pow(.5+.5*sin(t*17.-8.*pathTime+i),5.);
      float pass=ramp(-.38,.62,journey)*ramp(2.5,1.27,journey);
      vec3 c=mix(vec3(.08,.84,.95),ivory,hash(i+2.));
      shine(p,1.18+1.19*k,c*pass*sin(PI*t)*(.039+.31*flare+.22*k)*(.42+f));
    }`)
}

// 以最高处的殿脊为中心，星轨和金色尘埃穿行在远处的山峰之间。
export function starArc(ctx){
  pole(ctx,6130,9,passage+glow+`
    void main(){
      float i=float(gl_InstanceID),k=spark(aSeed.w);
      float t=fract(aSeed.x+.025*pathTime*(1.+.06*i));
      float a=TAU*t;
      float f=level(t*64.);
      float r=17.1+2.16*i+.76*sin(a*3.+time*.36)+sq(aSeed.y)*(.29+1.73*f);
      float tilt=.42+.14*i;
      vec3 p=vec3(r*cos(a),25.+r*sin(a)*sin(tilt),-142.+r*sin(a)*cos(tilt));
      p.y+=.78*(aSeed.z-.5)*sq(aSeed.w);
      float flow=pow(.5+.5*cos(6.*a-1.73*pathTime+8.*i),9.);
      float lit=ramp(2.17+.094*i,3.48+.15*i,journey);
      vec3 c=mix(vec3(.16,.74,1.),vec3(1.53,.73,.212),hash(i+.59));
      gl_Position=project(p);
      gl_PointSize=pixels*(1.12+1.55*k);
      tint=c*lit*(.12+.37*k+.25*flow)*(.36+.83*f)*ramp(3.,16.,p.y);
    }`)
  // 琉璃屋顶的亮光逐层向上流动，檐角升起的微光沿风向飘散。
  pole(ctx,826,38,passage+glow+`
    void main(){
      float i=float(gl_InstanceID/2),s=gl_InstanceID%2==0?-1.:1.;
      float q=aSeed.w,k=spark(q),f=level(mod(i*3.4+s+1.,64.));
      vec3 tip=i<5.?vec3(34.3+7.73*(1.-i*.094),9.19+i*3.44,-82.78-i*.67):
        i<8.?vec3(24.4+7.16*(1.-(i-5.)*.157),9.21+(i-5.)*3.84,-104.24):
        i<11.?vec3(17.63+5.62*(1.-(i-8.)*.156),5.55+(i-8.)*3.64,-63.75):
        i<15.?vec3(13.76*(1.-(i-11.)*.117),18.76+(i-11.)*4.81,-117.74):
        i<17.?vec3(19.8*(1.-(i-15.)*.235),13.52+(i-15.)*5.52,-102.3):
        vec3(15.6+5.,9.04,-95.5);
      tip.x*=s;
      float t=fract(aSeed.x+.36*pathTime);
      float pulse=crestLight(2.53+.091*tip.y,.49);
      float a=TAU*aSeed.y+3.65*t+time;
      vec3 p=tip+vec3(t*t*3.21+cos(a)*t,t*(1.89+6.1*f+5.*pulse),t*sin(a));
      p+=vec3(aSeed.zyw-.5)*(.36+t*2.);
      vec3 c=mix(amber,ivory,k);
      gl_Position=project(p);
      gl_PointSize=clamp(pixels*(1.24+1.51*k)*53./max(gl_Position.w,.1),.83,4.);
      tint=c*sunrise*ramp(1.,8.,gl_Position.w)*sq(1.-t)*(.27+.46*k+.36*f+.69*pulse);
    }`)
}

// 展翼、折腕、主飞羽拖曳分开计算。两列仙鹤先从云中升起，再绕开主殿。
export function cranes(ctx){
  pole(ctx,4780,8,passage+glow+`
    void main(){
      float i=float(gl_InstanceID/2),side=gl_InstanceID%2==0?-1.:1.;
      float id=float(gl_InstanceID),q=aSeed.w;
      float lead=hash(id+7.);
      float t=journey-.16*i-.19*step(0.,side);
      float a=t*(5.1+.23*lead)+id*1.18;
      float soar=ramp(1.74,4.93,t);
      float yaw=side*(.38+.29*sin(t*.97+i*.6));
      float span=.86+.46*lead;
      float x=side*(2.67+3.41*i+1.46*sin(t*1.24-.62*i)+t*t*.374);
      float y=1.2+3.04*i+soar*12.97+1.69*sin(t*2.+id)+.18*sin(a-.4)+ramp(4.,7.4,t)*10.1;
      float z=2.57-12.41*t-5.37*i-1.1*lead;
      vec3 center=vec3(x,y,z);
      float u=aSeed.x,v=aSeed.y-.5,f=spark(q);
      float d=sign(v);
      vec3 p;
      vec3 c=mix(ivory,vec3(.66,.89,1.27),lead);
      if(aSeed.z<.68){
        float w=abs(v)*2.,feather=floor(w*22.)/22.;
        float joint=ramp(.42,.88,w);
        float glide=.5+.5*sin(1.67*t+id);
        float flap=sin(a-.91*w)*(.94-.61*glide);
        float extension=1.58*w*(1.-.17*sq(flap))+.07;
        float chord=.34+.123*sin(w*PI)-.189*joint;
        float edge=sin(fract(w*22.)*PI)*.065;
        float hz=-.22-.09*sin(w*PI)+.57*w*w+u*(chord*2.+edge);
        float hy=w*(.24+flap)+.12*sin(w*PI)+.18*joint*sin(a-1.39)-.126*u;
        p=vec3(d*extension,hy,hz);
        c=mix(c,vec3(.116,.46,.83),ramp(.51,.93,feather)*u);
        c+=amber*.61*pow(1.-u,5.);
      }else if(aSeed.z<.848){
        float radius=.147*sqrt(max(.0,1.-sq(2.*u-1.)));
        p=vec3(radius*cos(v*TAU),.87*radius*sin(v*TAU),u*1.04-.42);
      }else if(aSeed.z<.952){
        float r=.027+.048*bell((u-.77)/.088);
        p=vec3(r*cos(v*TAU),.192*u+r*sin(v*TAU),-.26-.98*u);
        if(u>.83)c=amber;
        else if(u>.72)c=vec3(1.85,.15,.009);
      }else{
        p=vec3(d*(.054+.079*u),-.062-.1*u,.32+.94*u);
        c*=vec3(.31,.55,.63);
      }
      p.xy=rot(.19*sin(1.81*t+i)*side)*p.xy;
      p.xz=rot(yaw)*p.xz;
      p=p*span+center+vec3(q-.5,aSeed.z-.5,v)*.041;
      float fade=ramp(1.88,2.68,t)*ramp(7.35,5.85,t);
      shine(p,1.08+.39*f,c*fade*(.19+.22*f+.14*level(id*5.))*ramp(2.,9.,distance(cameraPosition,p)));
    }`,{order:16})
}
