import {build,createServer} from '../yue-spectrum/node_modules/vite/dist/node/index.js'
import {viteSingleFile} from '../yue-spectrum/node_modules/vite-plugin-singlefile/dist/esm/index.js'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {copyFile} from 'node:fs/promises'

const here=fileURLToPath(new URL('.',import.meta.url))
const options={root:join(here,'src'),configFile:false,publicDir:false}
if(process.argv.includes('--dev')){
  const server=await createServer({...options,server:{host:'127.0.0.1',port:8746,strictPort:true,fs:{allow:[here,join(here,'../../src'),join(here,'../infinity-spectrum/src')]}}})
  await server.listen()
  server.printUrls()
}else{
  for(const id of ['fox','trio','fan'])for(const ext of ['mp4','json']){
    if(!existsSync(join(here,'media',id+'.'+ext)))throw Error('请先生成舞姿数据 '+id)
  }
  const outDir=join(here,'.review','build')
  await build({...options,plugins:[viteSingleFile()],build:{outDir,emptyOutDir:false,
    target:'es2020',reportCompressedSize:false,rollupOptions:{input:join(here,'src','流光三叠.html')}}})
  if(!process.argv.includes('--check'))await copyFile(join(outDir,'流光三叠.html'),join(here,'../../流光三叠.html'))
}
