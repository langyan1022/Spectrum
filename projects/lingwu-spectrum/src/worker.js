import {score} from './music.mjs'

self.onmessage=({data})=>self.postMessage(score(data))
