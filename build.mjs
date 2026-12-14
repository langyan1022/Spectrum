import { build } from './projects/yue-spectrum/node_modules/vite/dist/node/index.js'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { wonders as worlds,spirits } from './projects/wonders-spectrum/src/catalog.js'

const root=fileURLToPath(new URL('.',import.meta.url))
const outDir=resolve(root,process.env.SPECTRUM_PREVIEW==='1'?'.review/lab/assets':'assets')
const requested=process.argv.slice(2)
const selected=id=>!requested.length||requested.includes(id)
const projects=['infinity','dragon','taiji','jian','kunpeng','siyu','feitian','yue','shui']
const wonders=[...worlds,...spirits].map(world=>world.id)
for(const id of requested) if(!['player','galaxy','tides',...projects,...wonders].includes(id)) throw Error(id)
if(selected('galaxy')){
  const output=resolve(outDir,'galaxy')
  await mkdir(output,{recursive:true})
  for(const script of ['particles','dynamics','renderer','cpu','camera']){
    const name=script+'.js'
    await copyFile(resolve(root,'projects/galaxy-spectrum/.review/refactor',name),resolve(output,name))
  }
}
if(selected('tides')){
  const output=resolve(outDir,'tides')
  await mkdir(output,{recursive:true})
  for(const script of ['filament-field','ejecta','galactic-motion','sharp-render','scene-control']){
    const name=script+'.js'
    await copyFile(resolve(root,'projects/galaxy-spectrum/.review',name),resolve(output,name))
  }
}
const withPlayer=selected('player')||spirits.some(({id})=>requested.includes(id))
const embedded={}
for(const id of [...projects,'tides',...worlds.map(w=>w.id),'spirits','player']){
  const included=id==='spirits'||id==='player'?withPlayer:selected(id)
  if(!included)continue
  const folder=id==='dragon'?'dragon-phoenix':id+'-spectrum'
  const source={tides:'src/seeds.js',player:'src/player.js'}
  const world=wonders.includes(id)||id==='spirits'
  const entry=resolve(root,world?'projects/wonders-spectrum/src/scene.js':source[id]||'projects/'+folder+'/src/scene.js')
  const name={tides:'starSeeds',player:'Studio'}[id]||'SpectrumScene'
  const output=await build({
    root,configFile:false,publicDir:false,logLevel:'error',
    define:id==='player'?embedded:{},
    resolve:world?{alias:{'@world':resolve(root,'projects/wonders-spectrum/src/'+id+'.js'),
      three:resolve(root,'projects/siyu-spectrum/node_modules/three')}}:{},
    build:{outDir,write:id!=='spirits',emptyOutDir:false,target:'es2020',minify:'esbuild',reportCompressedSize:false,
      lib:{entry,name,formats:['iife'],fileName:()=>id+'.js'}}
  })
  if(id==='spirits'){
    const covers={}
    for(const theme of spirits){
      const jpg=await readFile(resolve(root,'assets/covers',theme.id+'.jpg'))
      covers[theme.id]='data:image/jpeg;base64,'+jpg.toString('base64')
    }
    const bundle=Array.isArray(output)?output[0]:output
    const entry=bundle.output.find(item=>item.type==='chunk'&&item.isEntry)
    embedded.__SPIRIT_BASE64__=JSON.stringify(Buffer.from(entry.code,'utf8').toString('base64'))
    embedded.__SPIRIT_COVERS__=JSON.stringify(covers)
  }else console.log('已生成 '+id+'.js')
}
