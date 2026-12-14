export function randomSource(salt){
  return ()=>{salt=Math.imul(1664525,salt)+1013904223|0;return (salt>>>0)/4294967296}
}
