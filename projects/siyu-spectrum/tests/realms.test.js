import test from 'node:test'
import assert from 'node:assert/strict'
import {stat} from 'node:fs/promises'
import {grow} from '../src/tree.js'
import {rayTable,maxImpact} from '../src/lens.js'
import {realmIndex,realms} from '../src/catalog.js'

test('独立页面和地址中的主题名称使用同一份目录',()=>{
  const names=new Set()
  for(const [i,{id,title}] of realms.entries()){
    assert.equal(realmIndex(new URL('file:///web/'+id+'.html')),i)
    assert.equal(realmIndex(new URL('http://127.0.0.1:8729/#'+id)),i)
    names.add(title)
  }
  assert.equal(names.size,realms.length)
  assert.equal(realmIndex(new URL('http://127.0.0.1:8729/')),0)
})

test('金色枝叶、星蝶和垂枝都能读取全部 64 个频段',()=>{
  const {leaves,catkins,wings}=grow()
  for(const [array,offset,stride] of [[leaves,0,4],[catkins,3,4],[wings,3,7]]){
    const bands=new Set(array.filter((v,i)=>i%stride===offset))
    assert.deepEqual([...bands].sort((a,b)=>a-b),Array.from({length:64},(_,i)=>i))
  }
})

test('树身三角面引用有效顶点及朝向',()=>{
  const {wood,bark,normal,surface}=grow()
  assert.equal(wood.length,normal.length)
  assert.equal(wood.length/3,bark.length/4)
  assert.equal(surface.length%3,0)
  assert.ok(surface.every(n=>Number.isInteger(n)&&n>=0&&n<wood.length/3))
  assert.ok([...wood,...normal,...bark].every(Number.isFinite))
  for(let i=0;i<normal.length;i+=3)assert.ok(Math.abs(Math.hypot(...normal.slice(i,i+3))-1)<.00002)
})

test('光线进入临界圆内会靠近中心，外侧光线返回远方',()=>{
  const w=2048,h=192
  const table=rayTable(w,h)
  assert.ok(table.every(v=>v>=0&&Number.isFinite(v)))
  for(let c=0;c<w;c++){
    const impact=(c+.5)*maxImpact/w
    const final=table[(h-1)*w+c]
    if(impact<.988)assert.ok(final>1)
    if(impact>1.012)assert.ok(final<.001)
  }
  const column=Math.floor(w*1.005/maxImpact)
  assert.ok(table[95*w+column]>.5)
})

test('四个默认曲目均有独立的本地音频文件',async()=>{
  const files=new Set()
  for(const file of ['dawn','horizon','silk','orbit']){
    const {size,ino}=await stat(new URL('../music/'+file+'.mp3',import.meta.url))
    assert.ok(size>100000)
    files.add(ino)
  }
  assert.equal(files.size,realms.length)
})
