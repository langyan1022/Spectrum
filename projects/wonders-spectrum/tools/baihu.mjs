// node projects/wonders-spectrum/tools/baihu.mjs running-tiger.glb <ffmpeg>
// 输入为 Amil 的 Running Tiger (CC BY 4.0)，出处、变更见 CREDITS.md。
// 离线读取中立体态，剔除动画、材料，只留下采样三角面和两比特虎纹强度。
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs';
import * as T from '../../siyu-spectrum/node_modules/three/build/three.module.js';
import {GLTFLoader} from '../../siyu-spectrum/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
const data=readFileSync(process.argv[2])
const size=data.readUInt32LE(12),json=JSON.parse(data.toString('utf8',20,20+size))
let img=json.bufferViews[json.images[0].bufferView]

delete json.materials
for(const m of json.meshes)for(const t of m.primitives)delete t.material
json.buffers[0].uri='data:application/octet-stream;base64,'+data.subarray(28+size).toString('base64')
globalThis.ProgressEvent=class{}
const {scene}=await new GLTFLoader().parseAsync(JSON.stringify(json),'')
let m
scene.traverse(n=>{if(n.isSkinnedMesh)m=n})

scene.updateMatrixWorld(true)
const points=m.geometry.attributes,tri=m.geometry.index.array
const joints=m.skeleton.bones.map(b=>b.getWorldPosition(new T.Vector3()))
const image=data.subarray(28+size+img.byteOffset,28+size+img.byteOffset+img.byteLength)
const mask=execFileSync(process.argv[3]||'ffmpeg',['-loglevel','error','-i','pipe:0','-vf','scale=512:512','-f','rawvideo','-pix_fmt','rgba','-'],{input:image,maxBuffer:2<<20})
const n=points.position.count
const out=Buffer.alloc(8+12*joints.length+18*n+2*tri.length+65536)
out.writeUInt16LE(n,0)
out.writeUInt16LE(joints.length,2)
out.writeUInt32LE(tri.length,4)
let offset=8
for(const p of joints)for(const x of p.toArray()){out.writeFloatLE(x,offset);offset+=4}
const pt=new T.Vector3()
for(let i=0;i<n;i++){
  m.getVertexPosition(i,pt).applyMatrix4(m.matrixWorld)
  for(const x of pt.toArray()){out.writeInt16LE(Math.round(x*128),offset);offset+=2}
  for(let j=0;j<4;j++)out[offset++]=points.skinIndex.array[4*i+j]
  for(let j=0;j<4;j++)out[offset++]=Math.round(255*points.skinWeight.array[4*i+j])
  for(let j=0;j<2;j++){
    out.writeUInt16LE(Math.round(65535*T.MathUtils.clamp(points.uv.array[2*i+j],0,1)),offset)
    offset+=2
  }
}
for(const id of tri){out.writeUInt16LE(id,offset);offset+=2}
for(let i=0;i<512*512;i++){
  const value=mask[4*i+3]<122?0:.78*mask[4*i]+.22*mask[4*i+1]
  const tag=value<35?0:value<54?1:value<75?2:3
  out[offset+(i>>2)]|=tag<<(2*(i%4))
}
writeFileSync(fileURLToPath(new URL('../src/guardians/feline.txt',import.meta.url)),out.toString('base64'),'utf8')
console.log(n,joints.length,tri.length,out.length)
