// node tools/orbit-lines.mjs <wandering-earth-2-fui-design 目录>
// 只保存参与演出的线段和遮挡三角形。播放器和普通构建都不依赖本机技能。
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

if(!process.argv[2])throw Error('需要提供本机 FUI 技能目录')
const {models}=await import(pathToFileURL(resolve(process.argv[2],'assets/we2-wire-models.js')))
const index=[],data=[],jets=[]
const port=new Set(['anchor','towerPiers','stationService','stationTrim','towerCables',
  'launchBanks','berthDeck','ark','upperBerths'])
for(const name of ['engine','navigator','elevator','dish','lunarEngine']){
  const {parts,verts,edges,occluders,study}=models[name]()
  if(name==='engine')for(const {x,z,r} of study.nozzleLight.outlets)jets.push([x,z,r].map(v=>+v.toFixed(5)))
  for(const [i,{id}] of parts.entries()){
    if(name==='elevator'&&!port.has(id)&&!id.startsWith('cabin1'))continue
    if(name==='navigator'&&id==='antenna')continue
    if(name==='lunarEngine'&&id==='regolith')continue
    const points=[],lookup=new Map()
    function local(j){
      if(!lookup.has(j)){
        lookup.set(j,lookup.size)
        for(const n of verts[j]){
          if(!Number.isFinite(n)||Math.abs(n)>=64)throw Error('坐标溢出 '+id)
          points.push(Math.round(n*512))
        }
      }
      return lookup.get(j)
    }
    const lines=edges.filter(e=>e[2]===i).flatMap(([a,b])=>[local(a),local(b)])
    const faces=occluders.filter(e=>e[3]===i).flatMap(([a,b,c])=>[local(a),local(b),local(c)])
    if(lookup.size>65535)throw Error('索引溢出 '+id)
    index.push([name,id,points.length,lines.length,faces.length])
    data.push(Buffer.from(new Int16Array(points).buffer),Buffer.from(new Uint16Array(lines).buffer),
      Buffer.from(new Uint16Array(faces).buffer))
  }
}
const packed=JSON.stringify({index,jets})+'\n'+Buffer.concat(data).toString('base64')+'\n'
await writeFile(new URL('../src/expedition/drawings.txt',import.meta.url),packed,'utf8')
console.log(index.length,'个分件，',index.reduce((n,a)=>n+a[3]/2,0),'条棱线，',packed.length,'字节')
