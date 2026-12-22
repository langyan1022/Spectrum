import { build } from './projects/yue-spectrum/node_modules/vite/dist/node/index.js'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { copyFile, cp, mkdir, readFile } from 'node:fs/promises'
import { wonders as worlds,spirits,expedition } from './projects/wonders-spectrum/src/catalog.js'

const root=fileURLToPath(new URL('.',import.meta.url))
const pages=process.argv[2]==='--pages'
const site=resolve(root,'dist/Spectrum')
const outDir=pages?resolve(site,'assets'):resolve(root,process.env.SPECTRUM_PREVIEW==='1'?'.review/lab/assets':'assets')
const requested=process.argv.slice(pages?3:2)
if(pages){
  if(requested.length)throw Error('在线发布需要构建全部主题')
  await mkdir(outDir,{recursive:true})
  for(const file of ['index.html','LICENSE']){
    await copyFile(resolve(root,file),resolve(site,file))
  }
  for(const file of ['studio.css','frame.css','orbit.svg','covers']){
    await cp(resolve(root,'assets',file),resolve(outDir,file),{recursive:true})
  }
}
const selected=id=>!requested.length||requested.includes(id)
const projects=['infinity','dragon','taiji','jian','kunpeng','siyu','feitian','yue','shui','lingwu']
const wonders=[...worlds,...spirits].map(world=>world.id)
const space=expedition.map(theme=>theme.id)
for(const id of requested) if(!['player','galaxy','tides','expedition',...space,...projects,...wonders].includes(id)) throw Error(id)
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
const withPlayer=selected('player')||requested.includes('lingwu')||spirits.some(({id})=>requested.includes(id))
const embedded=pages?{__SPIRIT_COVERS__:'{}',__SPIRIT_BASE64__:'""'}:{}

// 在线版的音乐、舞姿、原画和模型按场景加载。同一素材在多个场景中复用一个地址。
// 星团潮汐的星点表仍由场景直接读取内嵌数据。
function bundle(id,entry,name){
  if(!pages||id==='tides')return {lib:{entry,name,formats:['iife'],fileName:()=>id+'.js'}}
  return {
    assetsInlineLimit:0,
    rollupOptions:{
      input:entry,preserveEntrySignatures:'strict',
      output:{
        format:'iife',name,inlineDynamicImports:true,entryFileNames:id+'.js',
        assetFileNames:asset=>asset.names[0]?.endsWith('.gz')?'motion/[hash].bin':'media/[hash][extname]'
      }
    }
  }
}
for(const id of [...projects,'lingwu-score','tides',...worlds.map(w=>w.id),'expedition','spirits','player']){
  const included=id==='lingwu-score'?selected('lingwu'):id==='spirits'||id==='player'?withPlayer:
    id==='expedition'?selected(id)||requested.some(id=>space.includes(id)):selected(id)
  if(!included)continue
  const folder=id==='dragon'?'dragon-phoenix':id+'-spectrum'
  const source={tides:'src/seeds.js',player:'src/player.js','lingwu-score':'projects/lingwu-spectrum/src/score.js'}
  const world=wonders.includes(id)||id==='spirits'||id==='expedition'
  const entry=resolve(root,world?'projects/wonders-spectrum/src/scene.js':source[id]||'projects/'+folder+'/src/scene.js')
  const name={tides:'starSeeds',player:'Studio','lingwu-score':'LingwuScore'}[id]||'SpectrumScene'
  const alias={}
  if(world)alias['@world']=resolve(root,'projects/wonders-spectrum/src/'+id+'.js')
  if(pages||world)alias.three=resolve(root,'projects',pages?'yue-spectrum':'siyu-spectrum','node_modules/three')
  const output=await build({
    root,configFile:false,publicDir:false,logLevel:'error',
    base:pages?'./':'/',
    define:id==='player'?embedded:{},
    resolve:{alias},
    build:{outDir,write:pages||id!=='spirits',emptyOutDir:false,target:'es2020',minify:'esbuild',reportCompressedSize:false,
      ...bundle(id,entry,name)}
  })
  if(id==='spirits'&&!pages){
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
