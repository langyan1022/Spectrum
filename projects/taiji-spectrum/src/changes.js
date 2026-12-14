// 从圆心向外读爻，第一位是初爻，阳爻为 1。
export const trigrams = [
  ['乾','天',7], ['兑','泽',3], ['离','火',5], ['震','雷',1],
  ['巽','风',6], ['坎','水',2], ['艮','山',4], ['坤','地',0]
].map(([name,element,bits],id)=>({id,name,element,bits,full:name+'为'+element}))

// 正南在上，自正上方顺时针排列。
export const circle = [0,4,5,6,7,3,2,1].map(i=>trigrams[i])
const table = [
  '乾 夬 大有 大壮 小畜 需 大畜 泰',
  '履 兑 睽 归妹 中孚 节 损 临',
  '同人 革 离 丰 家人 既济 贲 明夷',
  '无妄 随 噬嗑 震 益 屯 颐 复',
  '姤 大过 鼎 恒 巽 井 蛊 升',
  '讼 困 未济 解 涣 坎 蒙 师',
  '遁 咸 旅 小过 渐 蹇 艮 谦',
  '否 萃 晋 豫 观 比 剥 坤'
].map(row=>row.split(' '))
const canon = ('乾 坤 屯 蒙 需 讼 师 比 小畜 履 泰 否 同人 大有 谦 豫 随 蛊 临 观 '+
  '噬嗑 贲 剥 复 无妄 大畜 颐 大过 坎 离 咸 恒 遁 大壮 晋 明夷 家人 睽 蹇 解 '+
  '损 益 夬 姤 萃 升 困 井 革 鼎 震 艮 渐 归妹 丰 旅 巽 兑 涣 节 中孚 小过 既济 未济').split(' ')

export const hexagrams = circle.flatMap((lower,sector)=>trigrams.map(upper=>{
  const name=table[lower.id][upper.id]
  const full=lower===upper ? lower.full : upper.element+lower.element+name
  const order=canon.indexOf(name)+1
  const band=sector*8+upper.id
  return {name,full,upper,lower,order,sector,band,bits:lower.bits|(upper.bits<<3)}
}))

export function lines(bits,count){
  return Array.from({length:count},(_,i)=>Boolean(bits&(1<<i)))
}

export function numberText(n){
  const digits='一二三四五六七八九'
  return (n>=20?digits[Math.floor(n/10)-1]:'')+(n>=10?'十':'')+(digits[n%10-1]||'')
}
