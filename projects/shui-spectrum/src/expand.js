// 在播放器线程以外解压舞步。将解压后的内存直接转交给渲染器。
self.onmessage=async({data:{id,url}})=>{
  try{
    const response=await fetch(url)
    if(!response.ok)throw Error('舞姿数据读取失败')
    // fetch 已处理 HTTP 传输压缩，动作文件本身还需要解压一次。
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
    const buffer=await new Response(stream).arrayBuffer()
    self.postMessage({id,buffer},[buffer])
  }catch(error){
    self.postMessage({id,message:error.message})
  }
}
