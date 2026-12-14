export const realms=[
  {id:'fusang',title:'扶桑神树',seal:'生息',label:'扶桑',color:'#ffcf86',action:'万枝化蝶',song:'日出东溟',tempo:88,timbre:'筝与笙'},
  {id:'void',title:'时空奇点',seal:'黑洞',label:'奇点',color:'#ffc59f',action:'双极喷流',song:'临界',tempo:126,timbre:'低音与脉冲'},
  {id:'dunhuang',title:'九天玄乐',seal:'敦煌',label:'敦煌',color:'#ffbd77',action:'千瓣盛放',song:'飞天引',tempo:108,timbre:'琵琶与手鼓'},
  {id:'huntian',title:'浑天星斗',seal:'天机',label:'浑天',color:'#a3e7ff',action:'星宿合璧',song:'星汉无垠',tempo:98,timbre:'编钟与弦乐'}
]
export function realmIndex(url){
  const key=url.hash.slice(1)||url.pathname.split('/').pop().split('.')[0]
  return Math.max(0,realms.findIndex(r=>r.id===key))
}
