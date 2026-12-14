import * as T from 'three'
import {shader} from './light.js'
import {engraving} from './engraving.js'
import {circle,hexagrams,lines} from './changes.js'
import panel from './panel.vert?raw'
import shine from './panel.frag?raw'
import bar from './bar.vert?raw'
import gold from './bar.frag?raw'

export function dial(parent,U){
  const plane=new T.PlaneGeometry(2,2)
  for(const [layer,kind] of ['text','inner','outer','orbit'].entries()){
    const mat=shader(panel,shine,{...U,layer:{value:layer},ink:{value:engraving(kind)}})
    let geometry=plane
    if(layer===0){
      geometry=new T.InstancedBufferGeometry()
      geometry.setAttribute('position',plane.attributes.position)
      geometry.setIndex(plane.index)
      geometry.instanceCount=circle.length
    }
    const disk=new T.Mesh(geometry,mat)
    disk.frustumCulled=false
    parent.add(disk)
  }
  const data=[]
  for(const [s,tri] of circle.entries()){
    lines(tri.bits,3).forEach((yang,row)=>data.push(s,-1,row,Number(yang)))
  }
  for(const hex of hexagrams){
    lines(hex.bits,6).forEach((yang,row)=>data.push(hex.sector,hex.band,row,Number(yang)))
  }
  const matrix=new T.InstancedBufferGeometry()
  matrix.setAttribute('position',plane.attributes.position)
  matrix.setIndex(plane.index)
  matrix.setAttribute('aMark',new T.InstancedBufferAttribute(new Float32Array(data),4))
  matrix.instanceCount=data.length/4
  const shapes=new T.Mesh(matrix,shader(bar,gold,U))
  shapes.frustumCulled=false
  parent.add(shapes)
}
