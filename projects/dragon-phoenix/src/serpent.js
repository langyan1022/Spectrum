import { Matrix4,Quaternion } from 'three';
import { sculptDragon } from './loong.js';
import { createSwim } from './swim.js';
import { vector as V,palette,mix } from './sculpt.js';
import bodyVS from './scales.vert?raw';
import occlusion from './occlusion.frag?raw';
import dustVS from './spine.vert?raw';
import crestVS from './mane.vert?raw';
import depthFS from './depth.frag?raw';

const {sin,cos,PI,exp}=Math;
const N=57,sides=48;

export function createDragonRig(){
  const nodes=Array.from({length:N+1},()=>V());
  const swim=createSwim(nodes);
  const rings=new Float32Array((N+1)*16);
  const basis=nodes.map(()=>new Matrix4());
  const rig=palette(12);
  const {bones,joint}=rig;
  const front=V(),stance=V(),look=V();
  const section=new Matrix4(),local=new Matrix4(),head=bones[0];
  const arm=V(),axis=V(),aim=V(),pivot=V(.724,.249,0);
  const swivel=new Quaternion();
  let wave=0;
  function pose(view,s,dt){
    const {pos}=view;
    const {phase,dir,scale,solo,motion,approach,cry,effort}=pos[0];
    wave+=dt*(1.64+.73*motion+1.14*s.bass+1.42*s.kick+.85*effort*(1-solo));
    const lengthScale=scale*mix(1,1.18,solo);
    swim.pose(view,wave,dt);
    swim.frames(basis,view,wave,dt);
    for(let j=0;j<=N;j++){
      const u=j/N;
      const shape=(1.-.24*u-.76*u**3.04)*(.87+.43*exp(-((u-.135)**2)*76)+.18*exp(-((u-.57)**2)*69));
      const pulse=exp(-((u-s.beats[0]*.96)**2)*163);
      const radius=lengthScale*(.053*shape+.0018)*(1+.071*pulse+.06*s.bass+.082*cry*(1-u));
      section.copy(basis[j]).scale(front.set(1,radius,radius*(1+.19*exp(-((u-.18)**2)*60)))).toArray(rings,j*16);
    }
    axis.setFromMatrixColumn(basis[0],0);
    aim.lerp(dir,1-exp(-dt*(14+34*approach))).normalize();
    look.copy(aim).sub(axis).clampLength(0,.49);
    front.copy(axis).addScaledVector(look,(1-solo)*.84).normalize();
    head.makeRotationFromQuaternion(swivel.setFromUnitVectors(axis,front)).multiply(basis[0]);
    const tilt=-.04+.043*sin(wave)+.031*s.kick-.113*cry;
    head.multiply(local.makeRotationZ(tilt)).multiply(local.makeRotationX(.062*sin(phase*PI*.5)+.051*sin(wave)));
    head.scale(stance.setScalar(lengthScale*.104)).setPosition(nodes[0]);
    joint(1,0,pivot,0,0,.045+.043*sin(wave*.81)+.08*s.mid+.07*s.kick+.02*approach+.29*cry);
    for(let i=0;i<4;i++){
      const hind=i>1,side=i%2?1:-1;
      const anchor=hind?36:6;
      const reach=sin(wave*.86+i*PI+(hind?.89:0));
      const size=lengthScale*(hind?.061:.091);
      const limb=bones[2+i].copy(basis[anchor]);
      if(!hind){
        axis.setFromMatrixColumn(limb,0);
        arm.copy(axis).lerp(front,.66+.21*pos[0].answer).normalize();
        limb.premultiply(local.makeRotationFromQuaternion(swivel.setFromUnitVectors(axis,arm)));
        limb.setPosition(nodes[anchor]);
      }
      limb.multiply(local.makeRotationY(side*((hind?-.97:-.275)+.217*reach)));
      limb.multiply(local.makeRotationZ((hind?.78:.117-.32*cry-.11*effort)+reach*.31-.22*s.kick));
      limb.multiply(local.makeRotationX(side*((hind?.172:-.16)+.19*reach)));
      limb.scale(stance.set(size,size,side*size));
    }
    for(const side of [-1,1]){
      const root=side<0?6:9;
      for(let j=0;j<3;j++){
        const a=wave*1.42-.95*j+side*.4;
        const at=stance.set([1.79,1.37,.053][j],0,side*[.29,.92,1.079][j]);
        joint(root+j,j?root+j-1:0,at,.071*cos(a),.109*sin(a*.71),(.094+.037*j+.057*s.air)*sin(a));
      }
    }
    return {lengthScale};
  }
  return {pose,rings,rig,nodes};
}

export function createSerpent(gl,program,renderer,actor){
  const body=program(gl,bodyVS,occlusion);
  const dust=program(gl,dustVS,depthFS);
  const fringe=program(gl,crestVS,depthFS);
  const veins=program(gl,crestVS.replace('#define RAY 0','#define RAY 1'),depthFS.replace('#define RAY 0','#define RAY 1'));
  const details=renderer.upload(sculptDragon());
  const spine=createDragonRig();
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const indices=[];
  for(let j=0;j<N;j++)for(let i=0;i<sides;i++){
    const a=j*(sides+1)+i,b=a+sides+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  let lengthScale;
  function draw(view,s,dt,t,configure){
    lengthScale=spine.pose(view,s,dt).lengthScale;
    const head=spine.rig.bones[0];
    actor.mouth.set(1.98,.185,0).applyMatrix4(head);
    actor.eye.set(1.08,-.152,head.elements[10]>0?.48:-.48).applyMatrix4(head);
    actor.tip.copy(spine.nodes[56]);
    if(view.pos[0].fade<.002)return;
    gl.bindVertexArray(vao);
    const tube=configure(body());
    gl.uniformMatrix4fv(tube.rings,false,spine.rings);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    renderer.draw(details,spine.rig,configure,0);
  }
  function sparks(configure,dpi){
    renderer.draw(details,spine.rig,configure,0,true);
    gl.bindVertexArray(null);
    const scales=configure(dust());
    gl.uniformMatrix4fv(scales.rings,false,spine.rings);
    gl.uniform1f(scales.lengthScale,lengthScale);
    gl.drawArrays(gl.POINTS,0,390000+68*18*54);
    const crest=configure(fringe());
    gl.uniformMatrix4fv(crest.rings,false,spine.rings);
    gl.uniform1f(crest.lengthScale,lengthScale);
    gl.uniform1f(crest.dpi,dpi);
    gl.drawArrays(gl.POINTS,0,183600);
    const flow=configure(veins());
    gl.uniformMatrix4fv(flow.rings,false,spine.rings);
    gl.uniform1f(flow.lengthScale,lengthScale);
    gl.drawArraysInstanced(gl.LINE_STRIP,0,144,172);
  }
  return {draw,sparks};
}
