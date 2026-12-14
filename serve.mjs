import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {readdir,stat} from 'node:fs/promises'
import {extname,resolve,relative,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const home=fileURLToPath(new URL('.',import.meta.url))
const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml',
  '.html':'text/html; charset=utf-8','.jpg':'image/jpeg'}
async function serve(port,directory,legacy=false){
  const files=new Map([['/',resolve(directory,'index.html')],['/index.html',resolve(directory,'index.html')]])
  const assets=legacy?directory:resolve(directory,'assets')
  for(const item of await readdir(assets,{recursive:!legacy,withFileTypes:true})){
    const extension=extname(item.name)
    if(!item.isFile()||!mime[extension]||(legacy&&extension!=='.html'))continue
    const path=resolve(item.parentPath,item.name)
    files.set('/'+relative(directory,path).split(sep).join('/'),path)
  }
  const server=createServer(async(req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
    const path=files.get(req.url.split('?')[0])
    if(!path){res.writeHead(404).end();return}
    const {size,mtimeMs}=await stat(path)
    const tag='"'+size+'-'+Math.floor(mtimeMs)+'"'
    if(req.headers['if-none-match']===tag){res.writeHead(304).end();return}
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Content-Length':size,
      'Cache-Control':'no-cache','ETag':tag,'X-Content-Type-Options':'nosniff'})
    if(req.method==='HEAD'){res.end();return}
    const file=createReadStream(path)
    res.on('close',()=>file.destroy())
    file.on('error',()=>res.destroy()).pipe(res)
  })
  server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
}
await serve(Number(process.env.SPECTRUM_PORT||8733),home)
if(process.argv.includes('--legacy')){
  const entries={8716:'galaxy-spectrum',8717:'infinity-spectrum/web',8718:'dragon-phoenix/web',
    8719:'taiji-spectrum/web',8721:'jian-spectrum/web',8723:'kunpeng-spectrum/web',8725:'yue-spectrum/web',
    8727:'shui-spectrum/web',8729:'siyu-spectrum/web',8731:'feitian-spectrum/web'}
  for(const [port,path] of Object.entries(entries))await serve(Number(port),resolve(home,'projects',path),true)
}
