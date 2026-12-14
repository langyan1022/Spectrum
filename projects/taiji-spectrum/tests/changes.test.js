import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trigrams,circle,hexagrams,lines,numberText} from '../src/changes.js'

test('先天方位与阴阳相对',()=>{
  assert.equal(circle.map(x=>x.name).join(''),'乾巽坎艮坤震离兑')
  circle.slice(0,4).forEach((t,i)=>assert.equal(t.bits^circle[i+4].bits,7))
  assert.deepEqual(lines(trigrams[3].bits,3),[true,false,false])
})
test('每个频段对应一个重卦，卦序与卦形无重复',()=>{
  for(const key of ['band','order','bits','name'])assert.equal(new Set(hexagrams.map(h=>h[key])).size,64)
  for(const [i,h] of hexagrams.entries()){
    assert.equal(i,h.band)
    assert.equal(h.bits&7,circle[Math.floor(i/8)].bits)
    assert.ok(h.order>0 && h.order<=64)
  }
  const known=[[1,'乾为天',63],[2,'坤为地',0],[3,'水雷屯',17],[11,'地天泰',7],[12,'天地否',56],
    [24,'地雷复',1],[44,'天风姤',62],[63,'水火既济',21],[64,'火水未济',42]]
  for(const [order,full,bits] of known){
    const item=hexagrams.find(x=>x.order===order)
    assert.equal(item.full,full)
    assert.equal(item.bits,bits)
  }
  assert.deepEqual([1,10,11,30,64].map(numberText),['一','十','十一','三十','六十四'])
})
