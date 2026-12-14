import tidal from '../projects/galaxy-spectrum/.review/track0.mp3'
import dust from '../projects/galaxy-spectrum/.review/track1.mp3'
import blue from '../projects/galaxy-spectrum/.review/track2.mp3'
import synapse from '../projects/infinity-spectrum/src/audio/track1.mp3'
import glow from '../projects/infinity-spectrum/src/audio/track2.mp3'
import thunder from '../projects/dragon-phoenix/music/thunder.mp3'
import mist from '../projects/dragon-phoenix/music/mist.mp3'
import inception from '../projects/taiji-spectrum/music/inception.mp3'
import storm from '../projects/jian-spectrum/music/storm.mp3'
import soaring from '../projects/kunpeng-spectrum/music/soaring.mp3'
import moon from '../projects/yue-spectrum/music/moonlight.mp3'
import pulse from '../projects/yue-spectrum/music/pulse.mp3'
import spring from '../projects/shui-spectrum/music/spring.mp3'
import dawn from '../projects/siyu-spectrum/music/dawn.mp3'
import horizon from '../projects/siyu-spectrum/music/horizon.mp3'
import silk from '../projects/siyu-spectrum/music/silk.mp3'
import orbit from '../projects/siyu-spectrum/music/orbit.mp3'
import {realms} from '../projects/siyu-spectrum/src/catalog.js'
import {wonders,spirits} from '../projects/wonders-spectrum/src/catalog.js'

const covers=__SPIRIT_COVERS__
export const coverFor=id=>covers[id]??'assets/covers/'+id+'.jpg'

const core={binary:'双星',taiji:'太极',flow:'交织',prism:'棱晶',classic:'大脑'}
const dances={auto:'随音乐',modern:'科目三',street:'街舞'}
const danceNames=['长袖引月','旋裳流光','交叉踏拍','摇肩律动','双扇流霞','长裙回旋','凌空踏月','科目三','侧步变向','街舞律动']
export const themes=[
  {id:'galaxy',name:'银河 · 星系漩涡',action:'穿行',track:'tidal',modes:{sun:'日冕',ice:'冰潮',violet:'绛紫'}},
  {id:'tides',name:'星团潮汐',action:'换色',track:'dust',modes:{dusk:'暮光',ice:'冰潮',ember:'余烬'}},
  ...spirits.map(theme=>({...theme,collection:'spirits'})),
  ...wonders.map(theme=>({...theme,collection:'wonders'})),
  {id:'aura',kind:'infinity',name:'正无穷 · 灵气',action:'共振',track:'glow',modes:core},
  {id:'beam',kind:'infinity',name:'正无穷 · 光束',action:'共振',track:'synapse',modes:core},
  {id:'dragon',name:'龙凤和鸣',action:'引珠',track:'thunder',modes:{duet:'龙凤和鸣',dragon:'五爪金龙',phoenix:'浴火凤凰'}},
  {id:'taiji',name:'太极玄音',action:'起卦',track:'inception'},
  {id:'jian',name:'万剑归宗',action:'齐发',track:'storm'},
  {id:'kunpeng',name:'北冥鲲鹏',action:'化形',track:'soaring'},
  ...realms.map(({id,title,action},index)=>({id,kind:'siyu',name:title,action,index,track:['dawn','horizon','silk','orbit'][index]})),
  {id:'feitian',name:'霓裳飞天',action:'换舞',track:'silk',labels:['双绸引月','旋裳流霞','凌空逐星']},
  {id:'yue',name:'月下霓裳',action:'共舞',track:'moon',modes:dances,labels:danceNames},
  {id:'shui',name:'水月之灵',action:'共舞',track:'spring',modes:dances,
    labels:['水袖回旋','旋裳逐流','交叉踏浪','摇肩律动','双扇逐波','回身漾水','凌空点水','科目三','侧步变向','街舞律动']}
]
export function tracks(){
  return [
    ['tidal','Tidal Drift','潮汐漫游',94,tidal,'galaxy'],
    ['dust','Dust Echoes','星尘回声',112,dust,'tides'],
    ['blue','Blue Meridian','蔚蓝子午线',81,blue,'galaxy'],
    ['glow','Afterglow','余辉',82,glow,'aura'],
    ['synapse','Synapse','突触',119,synapse,'beam'],
    ['thunder','万里风雷','鼓乐与筝',102,thunder,'dragon'],
    ['mist','云海清音','箫与筝',77,mist,'dragon'],
    ['inception','太初','编钟与琴',88,inception,'taiji'],
    ['storm','剑鸣云海','琴与战鼓',108,storm,'jian'],
    ['soaring','扶摇','箫与鲸歌',96,soaring,'kunpeng'],
    ['dawn','日出东溟','筝与笙',88,dawn,'fusang'],
    ['horizon','临界','低音与脉冲',126,horizon,'void'],
    ['silk','飞天引','琵琶与手鼓',108,silk,'feitian'],
    ['orbit','星汉无垠','编钟与弦乐',98,orbit,'huntian'],
    ['moon','流光引','筝与铃鼓',100,moon,'yue'],
    ['pulse','逐电','电子鼓与弦乐',134,pulse,'yue'],
    ['spring','听泉','水滴与拨弦',84,spring,'shui']
  ].map(([id,name,credit,bpm,src,theme])=>({id,name,credit,bpm,src,theme}))
}
