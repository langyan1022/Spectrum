import {T,random,attributes} from '../stage.js'

// 光丝从鬃、羽、腕和鳞片上生出。历史只保存关节，着色器沿实际走过的路径重建每一股光。
const frames=26,rate=48,pieces=12
const tone=[
  [.16,.61,1.], [.65,.843,1.], [.049,.96,.73], [1.,.263,.064]
]
export function ribbons(ctx,rig,samples,id){
  const rand=random(3419+id)
  const width=rig.bones.length*4,history=new Float32Array(frames*width*4)
  const tex=new T.DataTexture(history,width,frames,T.RGBAFormat,T.FloatType)
  const offset={value:0},phase={value:0}
  const g=new T.BufferGeometry(),verts=[],skins=[],keys=[],index=[]
  const count=[204,161,267,310][id]
  for(let j=0;j<count;j++){
    const k=Math.floor(rand()*samples.length/13)*13,bone=samples[k+10]
    const life=rand(),shade=rand(),f=rand()
    const scalp=id===1&&bone===3||id===2&&bone<2
    const age=(id===1?(scalp?.125:.36):scalp?.41:.72)*(.28+.72*life)
    for(let n=0;n<=pieces;n++){
      const i=verts.length/3
      verts.push(samples[k],samples[k+1],samples[k+2])
      skins.push(samples[k+10],samples[k+11],samples[k+12])
      keys.push(n/pieces,age,shade,f)
      if(n)index.push(i-1,i)
    }
  }
  attributes(g,{anchor:[verts,3],skin:[skins,3],seed:[keys,4]})
  g.setIndex(index)
  const mat=ctx.material(`
    uniform highp sampler2D poses;
    uniform float offset,phase,tall,release,birth;
    uniform vec3 ink;
    in vec3 anchor,skin;
    in vec4 seed;
    out vec3 light;
    vec3 at(int joint,int tick){
      int x=joint*4;
      int y=(${frames}+int(offset)-tick)%${frames};
      return texelFetch(poses,ivec2(x,y),0).xyz*anchor.x+
        texelFetch(poses,ivec2(x+1,y),0).xyz*anchor.y+
        texelFetch(poses,ivec2(x+2,y),0).xyz*anchor.z+
        texelFetch(poses,ivec2(x+3,y),0).xyz;
    }
    vec3 point(int tick){
      return mix(at(int(skin.x+.5),tick),at(int(skin.y+.5),tick),skin.z);
    }
    void main(){
      float t=seed.x,lag=t*seed.y*23.;
      float frame=lag<phase?lag/max(.00001,phase)-1.:lag-phase;
      int i=int(floor(frame));
      vec3 p=mix(point(i),point(i+1),fract(frame));
      float flutter=seed.w*42.+pathTime*2.43-5.*t;
      p+=t*t*vec3(.42*sin(flutter),.58+.33*cos(flutter),.2*sin(2.*flutter));
      gl_Position=project(p);
      float above=ramp(-5.56-.74*tall,-5.26-.74*tall,p.y);
      float streak=bell(4.*sin(2.9*t+seed.z*9.-3.38*pathTime));
      float l=level(${id*16}.+15.99*seed.w);
      float fade=sin(PI*(.07+.93*t))*(1.-t)*(.26+.69*seed.z);
      vec3 c=mix(ink,ivory,.53*sq(seed.w));
      light=c*(.21+.43*l+.48*streak+.28*release)*fade*above*ramp(-15.,4.,p.z)*ramp(3.8,5.1,birth);
    }`,`in vec3 light;out vec4 rgba;void main(){rgba=vec4(light,1.);}`,{depthTest:true},
    {poses:{value:tex},offset,phase,ink:{value:new T.Vector3(...tone[id])}})
  ctx.add(g,mat,ctx.scene,T.LineSegments,6)
  let sampleTime=-10,previous=-10
  const size=width*4
  return ()=>{
    const matrices=rig.pack(),time=ctx.u.time.value
    const elapsed=time-sampleTime
    if(elapsed>=1/rate){
      const steps=Math.min(frames,Math.floor(elapsed*rate))
      if(steps===frames){
        for(let i=0;i<frames;i++)history.set(matrices,i*size)
        sampleTime=time
      }else{
        const origin=(offset.value+1)%frames*size
        // 逆序填入空缺的时间点，最后才覆盖上一帧。
        for(let i=steps;i>0;i--){
          const a=Math.min(1,(sampleTime+i/rate-previous)/(time-previous))
          const dst=(offset.value+i)%frames*size
          for(let j=0;j<size;j++)history[dst+j]=history[origin+j]*(1-a)+matrices[j]*a
        }
        offset.value=(offset.value+steps)%frames
        sampleTime+=steps/rate
      }
    }
    // 最末一行始终是当前帧，其余按固定时间间隔采样，避免高刷新率下光丝与羽尖分离。
    history.set(matrices,(offset.value+1)%frames*size)
    tex.needsUpdate=true
    previous=time
    phase.value=(time-sampleTime)*rate
  }
}
