import { Matrix4,Vector3 } from 'three';
import meshVertex from './sculpt.vert?raw';
import occlusion from './occlusion.frag?raw';
import depthFragment from './depth.frag?raw';
import cloudVertex from './nebula.vert?raw';
import {seeds} from './seeds.js';
import streamVertex from './filament.vert?raw';
import flutter from './flutter.glsl?raw';


export const vector=(x,y,z)=>new Vector3(x,y,z);
export const limit=x=>Math.min(1,Math.max(0,x));
export const smooth=x=>{x=limit(x);return x*x*(3-2*x)};
export const mix=(a,b,t)=>a+(b-a)*t;
export const material={
  scales:0,gold:1,ivory:2,inside:3,eye:4,black:5,hair:6,tongue:7,fire:8,
  chest:9,red:10,sun:11,flight:12,plume:13,mantle:14,copper:15,quill:16
};
export function randomSequence(state){
  return ()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
}

// 沿中线插值截面，宽和厚各自独立。每圈共用一条接缝，封闭两端。
function sample(path,t){
  const p=t*(path.length-1);
  const i=Math.min(path.length-2,Math.floor(p)),f=p-i;
  const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
  return b.map((v,k)=>v+.5*f*((c[k]-a[k])+f*((2*a[k]-5*v+4*c[k]-d[k])+f*(3*(v-c[k])+d[k]-a[k]))));
}
const tau=Math.PI*2;
export function sculpture(seed=421){
  const vertices=[],indices=[],random=randomSequence(seed);
  const frames=[],streams=[],forms=[],draw=randomSequence(seed+8311);
  const stride=13;
  function tube(input,kind,options={}){
    const {sides=10,steps=Math.max(7,(input.length-1)*4),bone=0,axis=[0,1,0],curve,shape}=options;
    const path=input.map(([x,y,z,a,b=a])=>[x,y,z,a,b]);
    const start=vertices.length/stride,tag=options.seed??random();
    const pt=vector(0,0,0),dir=pt.clone(),basis=vector(...axis).normalize(),side=pt.clone();
    const center=Array.from({length:steps+1},(_,j)=>sample(path,j/steps));
    const offset=frames.length/12;
    let length=0,radius=0;
    const warp=vector(0,0,0);
    for(let j=0;j<=steps;j++){
      const t=j/steps,[x,y,z,width,height]=center[j];
      const a=center[Math.max(j-1,0)],b=center[Math.min(j+1,steps)];
      dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      if(Math.abs(basis.dot(dir))>.999)basis.set(0,0,1);
      if(Math.abs(basis.dot(dir))>.999)basis.set(1,0,0);
      side.crossVectors(dir,basis).normalize();
      basis.crossVectors(side,dir).normalize();
      const weights=typeof bone==='function'?bone(t,x,y,z):[bone,bone,0];
      // 每个截面记录中心和两个半轴。光丝直接沿这些带有关节权重的椭圆游动。
      frames.push(x,y,z,weights[0],basis.x*width,basis.y*width,basis.z*width,weights[1],
        side.x*height,side.y*height,side.z*height,weights[2]);
      length+=Math.hypot(x-a[0],y-a[1],z-a[2]);
      radius=Math.max(radius,width,height);
      for(let k=0;k<=sides;k++){
        const angle=tau*k/sides,cos=Math.cos(angle),sin=Math.sin(angle);
        const r=shape?shape(t,angle):1;
        const s=Math.max(.0001,width)*cos*r;
        const l=Math.max(.0001,height)*sin*r+(curve?curve(t,cos,sin):0);
        pt.set(x,y,z).addScaledVector(basis,s).addScaledVector(side,l);
        vertices.push(pt.x,pt.y,pt.z,0,0,0,t,k/sides,kind,tag,weights[0],weights[1],weights[2]);
      }
    }
    const special=kind===material.inside||kind===material.black||kind===material.tongue||kind===material.eye;
    forms.push({offset,steps,kind,tag});
    const count=Math.min(62,Math.floor(1+radius*44+length*1.43));
    if(!special&&length>.112){
      for(let j=0;j<count;j++){
        streams.push(offset,steps,kind,tag,draw(),(j+draw())/count,length,radius);
      }
    }
    function index(j,k){return start+j*(sides+1)+k}
    function xyz(j,k,v){return v.fromArray(vertices,index(j,k)*stride)}
    const along=vector(0,0,0),around=along.clone();
    for(let j=0;j<=steps;j++){
      for(let k=0;k<=sides;k++){
        along.subVectors(xyz(Math.min(steps,j+1),k,pt),xyz(Math.max(0,j-1),k,warp));
        around.subVectors(xyz(j,(k+1)%sides,pt),xyz(j,(k+sides-1)%sides,warp));
        const i=index(j,k);
        pt.crossVectors(around,along).normalize().toArray(vertices,i*stride+3);
        if(j<steps&&k<sides){
          const next=i+sides+1;
          indices.push(i,i+1,next,i+1,next+1,next);
        }
      }
    }
    for(let k=1;k<sides-1;k++){
      indices.push(index(0,0),index(0,k+1),index(0,k),index(steps,0),index(steps,k),index(steps,k+1));
    }
  }
  function oval(at,width,kind,options={}){
    const [x,y,z]=at,[a,b,c]=width;
    const angle=options.angle||0;
    const path=Array.from({length:13},(_,i)=>{
      const phi=i*Math.PI/12;
      const d=-Math.cos(phi)*a;
      return [x+d*Math.cos(angle),y+d*Math.sin(angle),z,b*Math.sin(phi),c*Math.sin(phi)];
    });
    tube(path,kind,{steps:14,sides:18,...options});
  }
  function data(){
    const rows=Math.ceil(frames.length/(384*4));
    const atlas=new Float32Array(rows*384*4);
    atlas.set(frames);
    return {vertices:new Float32Array(vertices),indices:new Uint32Array(indices),atlas,rows,streams:new Float32Array(streams),forms};
  }
  return {tube,oval,data,random};
}

// 每根骨骼储存从静止姿态到世界坐标的矩阵，跨关节的顶点连续插值。
export function palette(count){
  const transforms=new Float32Array(count*16);
  const bones=Array.from({length:count},()=>new Matrix4());
  const turn=new Matrix4(),offset=new Vector3();
  function joint(id,parent,pivot,rx,ry,rz){
    const bone=bones[id];
    bone.makeRotationX(rx).multiply(turn.makeRotationY(ry)).multiply(turn.makeRotationZ(rz));
    offset.copy(pivot).applyMatrix4(bone).negate().add(pivot);
    return bone.setPosition(offset).premultiply(bones[parent]);
  }
  function pack(){
    for(let i=0;i<bones.length;i++)bones[i].toArray(transforms,i*16);
    return transforms;
  }
  return {joint,bones,pack};
}

export function createSculptRenderer(gl,program){
  const skin=meshVertex.replace('#include <flutter>',flutter);
  const filament=streamVertex.replace('#include <flutter>',flutter);
  const surface=program(gl,skin,occlusion);
  const motes=program(gl,cloudVertex.replace('#include <flutter>',flutter),depthFragment);
  const sparks=program(gl,filament,depthFragment);
  const silk=program(gl,filament.replace('#define RAY 0','#define RAY 1'),depthFragment.replace('#define RAY 0','#define RAY 1'));
  function particles(data){
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);
      gl.vertexAttribDivisor(i,1);
    }
    return vao;
  }
  function upload(model,bird=false){
    const {vertices,indices,atlas,rows,streams,forms}=model.data();
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for(const [i,offset] of [0,3,6,10].entries()){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,52,offset*4);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    const paths=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,paths);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,384,rows,0,gl.RGBA,gl.FLOAT,atlas);
    const filaments=particles(streams);
    const {data,size,count}=seeds(forms,atlas,bird);
    const cloud=particles(data);
    gl.bindVertexArray(null);
    return {vao,count:indices.length,paths,filaments,amount:streams.length/8,cloud,packets:count,size};
  }
  function draw(mesh,palette,configure,bird,glowing=false){
    gl.bindVertexArray(mesh.vao);
    const matrices=palette.pack();
    function setup(use){
      const u=configure(use());
      gl.uniformMatrix4fv(u.joints,false,matrices);
      gl.uniform1f(u.bird,bird);
      if(u.sections)gl.uniform1i(u.sections,6);
    }
    if(!glowing){
      setup(surface);
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0);
      return;
    }
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D,mesh.paths);
    gl.bindVertexArray(mesh.cloud);
    setup(motes);
    gl.drawArraysInstanced(gl.POINTS,0,mesh.size,mesh.packets);
    gl.bindVertexArray(mesh.filaments);
    setup(silk);
    gl.drawArraysInstanced(gl.LINE_STRIP,0,49,mesh.amount);
    setup(sparks);
    gl.drawArraysInstanced(gl.POINTS,0,74,mesh.amount);
  }
  return {upload,draw};
}
