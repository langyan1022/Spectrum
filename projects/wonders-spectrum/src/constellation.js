import {random} from './stage.js'

// 在十九路棋盘上交替行棋，逐块数气，移除被围住的棋子。
const size=19
const neighbors=Array.from({length:361},(_,i)=>[i-size,i-1,i+1,i+size].filter(j=>
  j>=0&&j<361&&Math.abs(i%size-j%size)<=1))
function group(board,start){
  const stones=new Set([start]),liberties=new Set()
  for(const i of stones){
    for(const j of neighbors[i]){
      if(!board[j])liberties.add(j)
      else if(board[j]===board[i])stones.add(j)
    }
  }
  return {stones,liberties}
}
export function opening(seed){
  const rand=random(seed)
  let board=new Int8Array(361),previous=''
  const sequence=[]
  for(let turn=0;turn<213;turn++){
    const side=turn%2?1:-1
    const pool=[]
    for(let i=0;i<361;i++)if(!board[i]){
      let weight=rand()*1.89
      const edge=Math.min(i%size,18-i%size,Math.floor(i/size),18-Math.floor(i/size))
      const near=neighbors[i]
      const allies=near.filter(j=>board[j]===side).length,foes=near.filter(j=>board[j]===-side).length
      if(!edge)weight-=.86
      if(edge===3&&turn<16)weight+=.34
      if(turn>12&&allies+foes)weight+=.39
      if(foes&&allies)weight+=.31
      if(allies>=3||foes>=3)weight-=1.18
      pool.push({i,weight})
    }
    pool.sort((a,b)=>b.weight-a.weight)
    for(const {i} of pool){
      const trial=board.slice()
      trial[i]=side
      for(const j of neighbors[i])if(trial[j]===-side){
        const chain=group(trial,j)
        if(!chain.liberties.size)for(const at of chain.stones)trial[at]=0
      }
      if(group(trial,i).liberties.size===0||trial.join('')===previous)continue
      previous=board.join('')
      board=trial
      sequence.push({board,move:i})
      break
    }
  }
  return sequence
}
