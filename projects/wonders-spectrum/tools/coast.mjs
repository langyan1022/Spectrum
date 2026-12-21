// node projects/wonders-spectrum/tools/coast.mjs ne_50m_land.geojson
// https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/
// Natural Earth，公有领域。经纬度量化后用差分编码，浏览器直接解码为路径，不请求外部地图。
import {readFile,writeFile} from 'node:fs/promises'
const map=JSON.parse(await readFile(process.argv[2],'utf8'))
const bytes=[]
function store(i){
  let n=(i<<1)^(i>>31)
  while(n>127){bytes.push((n&127)|128);n>>>=7}
  bytes.push(n)
}
function polygon(rings){
  for(const ring of rings){
    const points=[]
    for(const [lon,lat] of ring){
      const x=Math.round((lon+180)*32),y=Math.round((90-lat)*32)
      if(!points.length||x!==points.at(-1)[0]||y!==points.at(-1)[1])points.push([x,y])
    }
    if(points.length<4)continue
    store(points.length)
    let i=0,j=0
    for(const [x,y] of points){
      store(x-i);store(y-j)
      i=x;j=y
    }
  }
}
for(const {geometry:g} of map.features){
  if(g.type==='Polygon')polygon(g.coordinates)
  else if(g.type==='MultiPolygon')g.coordinates.forEach(polygon)
}
await writeFile(new URL('../src/expedition/coast.txt',import.meta.url),Buffer.from(bytes).toString('base64'),'ascii')
