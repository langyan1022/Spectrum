import {buildWorld as sixiang} from './sixiang.js'
import {buildWorld as peacock} from './peacock.js'
import {buildWorld as fox} from './fox.js'
import {buildWorld as heaven} from './heaven.js'
import {buildWorld as falls} from './falls.js'
import {buildWorld as ink} from './ink.js'
import {buildWorld as bells} from './bells.js'
import {buildWorld as weiqi} from './weiqi.js'
import {buildWorld as vortex} from './vortex.js'

// 共享 Three.js，进入场景时只生成当前主题的粒子。
const worlds={sixiang,peacock,fox,heaven,falls,ink,bells,weiqi,vortex}
export const buildWorld=worlds[document.documentElement.dataset.mode]
