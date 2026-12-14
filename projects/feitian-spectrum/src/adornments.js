import * as T from 'three'
import {points,geometry,grid,surface} from './engine.js'

export function adornments(group,u){
  const hands=geometry({aSeed:[[0,0,0,0,0,0,0,1],4]})
  points(group,hands,u,`
    uniform float scatter;
    void main(){
      float s=.4+.6*attack+.48*kick;
      vec3 c=aSeed.w>.5?vec3(1.,.49,.14):vec3(.32,.89,1.);
      emit(aSeed.xyz,27.+21.*s,c*(1.3+1.4*s)*(1.-scatter));
    }`,`
    in vec3 glow;
    out vec4 rgba;
    void main(){
      vec2 d=gl_PointCoord-.5;
      float a=length(d);
      float ray=bell(130.*d.y)*bell(4.3*d.x)+bell(143.*d.x)*bell(8.*d.y);
      rgba=vec4(glow*(bell(a*24.)+.27*ray+.135*bell(7.*a)),1.);
    }`)
  surface(group,new T.PlaneGeometry(2,2),u,`
    in vec3 position;
    uniform vec2 head;
    out vec2 mark;
    void main(){
      mark=position.xy;
      gl_Position=clip(vec3(head+mark*.117,-.012));
    }`,`
    uniform float scatter;
    in vec2 mark;
    out vec4 rgba;
    void main(){
      float r=length(mark),a=atan(mark.y,mark.x)/TAU+.5;
      float u=a+pathTime*.031;
      float sun=bell((r-.691)*90.)+.41*bell((r-.774)*78.);
      float v=abs(2.*fract(16.*u)-1.);
      float arc=bell((r-.718-.148*pow(1.-v,2.))*58.);
      float pearl=length(vec2((fract(u*16.)-.5)*.31,r-.867));
      float unlit=1.-smoothstep(.62,.94,r);
      float value=.098*unlit+.18*sun+.123*arc+.48*bell(pearl*45.);
      float light=.58+.42*sin(10.*TAU*u)+.27*mid+.25*air;
      rgba=vec4(mix(amber,ivory,.46)*value*light*(1.-scatter),1.);
    }`,{},1)
  return pose=>{
    for(let i=0;i<2;i++){
      const p=pose.point(i)
      hands.attributes.aSeed.setXYZW(i,p.x,p.y,p.z*.18,i)
    }
    hands.attributes.aSeed.needsUpdate=true
  }
}

export function petals(parent,u){
  surface(parent,grid(184,6,10),u,`
    in vec3 aGrid;
    out vec3 petal;
    void main(){
      float index=aGrid.z;
      float d=hash(index+.91),e=hash(index+16.);
      float s=sat((age-.13-d*1.24)/4.43);
      float t=s*6.2+d*TAU;
      float x=2.*aGrid.x-1.,y=aGrid.y;
      float alpha=smoothstep(.0,.19,s)*(1.-smoothstep(.49,1.,s));
      float width=pow(max(.0,sin(y*PI)),.78);
      vec3 p=vec3(.39*x*width,y-.5,.21*x*x*width-.34*y*y);
      p*=.009+.036*pow(e,2.);
      p.xy=rot(t+index)*p.xy;
      p.xz=rot(t*1.5+d)*p.xz;
      p.yz=rot(s*5.8+index*.91)*p.yz;
      float w=t*.52+e*6.;
      float r=.1+(1.-exp(-5.*s))*(.54+hash(index+7.)*1.44);
      p+=vec3(cos(w)*r,sin(w)*.41+.81*sin(PI*s)-1.54*s*s-.25+d*.62,sin(w)*r);
      p.y+=.11*sin(t*2.9+index);
      gl_Position=clip(p);
      if(alpha<.001)gl_Position=vec4(2,2,2,1);
      petal=vec3(x,d,alpha*(.54+.46*level(e*63.)));
    }`,`
    in vec3 petal;
    out vec4 rgba;
    void main(){
      vec3 c=mix(vec3(1.,.076,.026),amber,petal.y);
      c=mix(c,ivory,pow(abs(petal.x),2.));
      rgba=vec4(c*(.29+.59*abs(petal.x)+.19*bell(petal.x*14.))*petal.z,1.);
    }`,{},3)
}
