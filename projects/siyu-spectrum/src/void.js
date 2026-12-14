import * as T from 'three'
import {backdrop} from './engine.js'
import {randomSource} from './random.js'
import {rayTable} from './lens.js'
import disk from './void.frag?raw'
import space from './space.glsl?raw'

export function singularity({scene,u}){
  const lut=new T.DataTexture(rayTable(),2048,192,T.RedFormat,T.FloatType)
  lut.needsUpdate=true
  const random=randomSource(10245)
  const bytes=Uint8Array.from({length:512*512},()=>Math.floor(random()*256))
  const turbulence=new T.DataTexture(bytes,512,512,T.RedFormat)
  turbulence.wrapS=turbulence.wrapT=T.RepeatWrapping
  turbulence.minFilter=turbulence.magFilter=T.LinearFilter
  turbulence.needsUpdate=true
  backdrop(scene,{...u,geodesic:{value:lut},turbulence:{value:turbulence}},space+disk)
  return {fit:1.14}
}
