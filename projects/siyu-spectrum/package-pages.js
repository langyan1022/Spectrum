import {copyFile} from 'node:fs/promises'
import {realms} from './src/catalog.js'

for(const {id} of realms) await copyFile('web/index.html','web/'+id+'.html')
