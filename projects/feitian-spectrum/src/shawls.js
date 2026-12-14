import * as T from 'three'
import {points,grid,surface} from './engine.js'
import brocade from './brocade.glsl?raw'
import fill from './brocade.frag?raw'

export function shawls(group,u){
  const tracked=new Float32Array(96*2*4)
  const trails=new T.DataTexture(tracked,96,2,T.RGBAFormat,T.FloatType)
  const cloth={...u,trails:{value:trails}}
  surface(group,grid(4,280,36),cloth,brocade+`
    in vec3 aGrid;
    out vec3 fabric;
    void main(){
      fabric=vec3(aGrid.x,aGrid.y*2.-1.,aGrid.z);
      gl_Position=clip(hem(fabric.x,fabric.y,fabric.z));
    }`,fill,{},1)
  points(group,22700,cloth,brocade+`
    void main(){
      float lane=floor(aSeed.w*4.);
      float s=fract(aSeed.x+.061*pathTime),r=aSeed.z;
      float x=mix(2.*aSeed.y-1.,sign(aSeed.y-.5)*.936,.94*step(.41,r));
      float l=level(s*63.);
      float t=41.*r+time*(1.+r);
      float burst=pow(aSeed.y,12.)*(.06+.14*kick+.18*l+.16*surge);
      vec3 p=hem(s,x,lane);
      p+=vec3(cos(t*1.42),sin(t),sin(t*2.6))*(.002+burst+.03*pow(r,14.));
      float glitter=pow(.5+.5*sin(t*3.9+s*27.),7.);
      vec3 tint=lane==1.||lane==2.?vec3(1.,.17,.035):jade;
      vec3 c=r>.41?mix(amber,ivory,r):tint;
      float v=(1.-smoothstep(.55,1.,s))*smoothstep(.0,.08,s);
      v*=.079+.114*l+glitter*(.46+.46*wave(s*1.31)+air);
      emit(p,1.35+r+pow(r,15.)*7.*glitter,c*v*(1.-.94*scatter));
    }`)
  return pose=>{
    for(let i=0;i<2;i++){
      for(let j=0;j<96;j++){
        const s=j/95
        const left=pose.point(0,s*.65),right=pose.point(1,s*.65)
        const p=i===0?left:right
        if(s>.07){
          const outside=i===0?Math.min(left.x,right.x):Math.max(left.x,right.x)
          p.x+=(outside-p.x)*Math.min(.83,(s-.07)*4.2)
        }
        if(j>0){
          const k=4*(i*96+j-1)
          p.x+=(tracked[k]-p.x)*.74
          p.y+=(tracked[k+1]-p.y)*.74
          p.z+=(tracked[k+2]-p.z)*.74
        }
        p.toArray(tracked,4*(i*96+j))
      }
    }
    trails.needsUpdate=true
  }
}
