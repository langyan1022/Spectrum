import * as T from 'three'
import {backdrop,grid,surface,points,stardust} from './engine.js'
import petal from './petal.vert?raw'
import enamel from './enamel.frag?raw'
import silk from './silk.vert?raw'
import ribbon from './ribbon.glsl?raw'
import cloth from './silk.frag?raw'
import ceiling from './mural.frag?raw'

export function dunhuang({scene,mount,u}){
  backdrop(scene,u,ceiling)
  surface(mount,grid(64,20,32),u,petal,enamel)
  const veil={depthTest:true,blending:T.AdditiveBlending}
  surface(mount,grid(6,216,10),u,ribbon+silk,cloth,veil,1)
  surface(mount,grid(1024,3,5),u,`
    in vec3 aGrid;
    out vec3 petal;
    void main(){
      float id=aGrid.z,k=floor(id/64.),i=mod(id,64.);
      float phase=i*TAU/64.+k*.24+pathTime*(.42-.017*k);
      float h=hash(id+2.8);
      float t=sat((age-.77-.129*k-.75*h)/3.27);
      float life=smoothstep(0.,.28,t)*(1.-smoothstep(.49,1.,t));
      float v=aGrid.y,x=aGrid.x*2.-1.;
      float factor=sin(PI*t*.84);
      vec3 p=vec3(.118*x*sin(v*PI),v*.28-.14,0.);
      p.xy=rot(h*6.+t*8.)*p.xy;
      p.yz=rot(k*3.+t*6.)*p.yz;
      p*=.066+.41*pow(h,2.);
      p.z+=.18+.022*k+factor*(.39+2.11*hash(id+.36));
      p.y+=.066+.12*sin(phase*6.)+1.19*factor*(h-.41)+.42*sin(PI*t*1.95);
      p.xz=rot(phase+t*(1.36+h))*p.xz;
      gl_Position=clip(p);
      if(life<.001)gl_Position=vec4(2,2,2,1);
      petal=vec3(x,h,life*(.49+.75*level(i)));
    }`,`
    in vec3 petal;
    out vec4 rgba;
    void main(){
      vec3 c=mix(vec3(1.,.24,.071),vec3(.04,.78,.75),smoothstep(.5,.76,petal.y));
      rgba=vec4(mix(c,ivory,pow(abs(petal.x),3.))*petal.z*(.14+.53*pow(abs(petal.x),3.)),1.);
    }`,veil,2)
  surface(mount,new T.SphereGeometry(.143,52,26),u,`
    in vec3 position, normal;
    out vec3 N;
    void main(){
      gl_Position=clip(position*vec3(1.,1.13,1.)+vec3(0.,-.038,0.));
      N=normalize(mat3(modelViewMatrix)*normal);
    }`,`
    in vec3 N;
    out vec4 rgba;
    void main(){
      float rim=power2(1.-abs(N.z));
      rgba=vec4((amber*(.24+.23*mid)+ivory*rim*.86),1.);
    }`)
  points(mount,2460,u,`
    void main(){
      float a=aSeed.x*TAU+.46*pathTime;
      float r=.044+.151*sqrt(aSeed.y);
      vec3 p=vec3(cos(a)*r,.23+.126*aSeed.z-.069*aSeed.y,sin(a)*r);
      p.y+=aSeed.w*level(aSeed.x*64.)*.059+surge*.078;
      emit(p,1.1+aSeed.w*4.,ivory*(.45+aSeed.z+kick));
    }`)
  points(mount,5310,u,ribbon+`
    void main(){
      float layer=floor(aSeed.y*6.);
      float t=aSeed.x;
      vec3 p=ribbon(t,layer,aSeed.z-.5);
      p+=(vec3(aSeed.w,aSeed.y,aSeed.z)-.5)*(.02+.049*aSeed.w);
      emit(p,(1.1+aSeed.w*3.8),mix(amber,ivory,aSeed.z)*(.19+.72*pow(aSeed.w,5.)+.21*air));
    }`)
  points(mount,6800,u,`
    void main(){
      float id=floor(aSeed.x*64.);
      float t=fract(aSeed.y+pathTime*.129);
      float r=(.08+.87*pow(t,1.21))*(.62+aSeed.z*.48);
      float a=id*2.4+t*3.8+pathTime*.72;
      vec3 p=vec3(r*sin(a),t*(.84+surge*.94)*aSeed.z+.17-.69*t*t,r*cos(a));
      float f=sin(t*PI)*(.084+level(id)*.23+.29*surge);
      emit(p,1.+3.61*aSeed.w,mix(vec3(.1,.79,.83),ivory,step(.38,aSeed.w))*f);
    }`)
  stardust(mount,u,.08)
  return {fit:1.015,frame(t,travel,view,e,a){
    mount.position.y=.012+.072*e.surge
    mount.scale.setScalar(1.-.10*e.surge)
    mount.rotation.x+=.564+.069*Math.sin(travel*.21)+.431*e.surge+.027*a.bass
    mount.rotation.y+=travel*.141+.69*e.surge
    mount.rotation.z+=.071*Math.sin(t*.34)
  }}
}
