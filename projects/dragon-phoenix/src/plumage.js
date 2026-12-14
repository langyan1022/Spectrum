import {sculpture,material as M,smooth,mix} from './sculpt.js';
const {sin,cos,PI,abs,min,floor}=Math;
export const tailJoints=9;
export const tailStart=-.9;
export const segment=.58;
function tailWeight(t,x){
  const f=Math.max(0,Math.min(tailJoints-.001,(tailStart-x)/segment+.52));
  const j=floor(f);
  return [j===0?0:7+j,8+j,f-j];
}
function shoulder(side){
  const shoulder=side<0?2:5;
  return (t,x,y,z)=>{
    const span=abs(z);
    if(span<.54)return [0,shoulder,smooth((span-.165)/.375)];
    if(span<1.85)return [shoulder,shoulder+1,smooth((span-.955)/.84)];
    return [shoulder+1,shoulder+2,smooth((span-1.94)/.81)];
  };
}
function head(t,x,y){
  return [0,1,smooth((-y-.132)/.414)];
}
export function sculptPhoenix(){
  const mesh=sculpture(12079),{tube,oval,random}=mesh;
  const polished={bone:1,sides:17},headFeather={bone:1,sides:8};
  tube([[-1.468,.186,0,.077,.16],[-1.039,.123,0,.202,.253],[-.488,.088,0,.349,.377],
    [.032,.031,0,.439,.417],[.349,.003,0,.413,.387],[.605,-.079,0,.311,.294],
    [.689,-.298,0,.231,.22],[.801,-.528,0,.208,.211],[1.038,-.653,0,.128,.169]],
    M.chest,{bone:head,axis:[0,0,1],sides:32});
  oval([1.073,-.648,0],[.422,.283,.269],M.red,{bone:1,sides:25,angle:-.18});
  tube([[1.19,-.657,0,.109,.206],[1.406,-.704,0,.144,.195],[1.636,-.697,0,.113,.141],
    [1.853,-.603,0,.072,.084],[1.9,-.451,0,.004]],M.gold,polished);
  tube([[1.272,-.516,0,.057,.123],[1.482,-.524,0,.077,.13],[1.727,-.57,0,.018,.044]],
    M.gold,{...polished,bone:8+tailJoints});
  for(const side of [-1,1]){
    const reflect=path=>path.map(([x,y,z,...r])=>[x,y,z*side,...r]);
    const rod=(p,m,opts=polished)=>tube(reflect(p),m,opts);
    const gem=(x,y,z,w,h,l,m)=>oval([x,y,z*side],[w,h,l],m,{bone:1,angle:.128});
    gem(1.298,-.696,.19,.139,.093,.094,M.black);
    gem(1.324,-.695,.228,.093,.06,.061,M.eye);
    gem(1.363,-.699,.267,.046,.052,.033,M.black);
    gem(1.39,-.721,.288,.014,.014,.014,M.ivory);
    gem(1.57,-.752,.136,.048,.022,.024,M.inside);
    rod([[1.498,-.694,.134,.018],[1.309,-.795,.2,.042],[1.07,-.812,.245,.064],
      [.805,-.99,.321,.046],[.481,-1.066,.407,.002]],M.gold);
    rod([[1.408,-.636,.149,.011],[1.167,-.611,.256,.028],
      [.86,-.698,.283,.056],[.418,-.853,.36,.001]],M.sun);
    for(let i=0;i<8;i++){
      const u=i/7;
      rod([[1.181,-.605+.066*u,.17,.041],[.995,-.548+.159*u,.235,.065,.03],
        [.728,-.519+.264*u,.271,.086,.043],[.424,-.569+.326*u,.337,.063,.026],
        [.15-.396*random(),-.77+.491*u,.5+.14*random(),.001]],i%3?M.red:M.sun,headFeather);
    }
    // 腿部向后收起，趾尖呈弧形。
    rod([[-.293,.133,.175,.154],[-.596,.326,.212,.147],[-.83,.34,.247,.096],
      [-1.041,.386,.32,.045]],M.chest,{bone:0});
    for(let j=0;j<3;j++)rod([[-.919,.373,.282,.041],[-1.133,.428,.213+.091*j,.035],
      [-1.314,.402,.191+.102*j,.019],[-1.389,.321,.18+.12*j,.002]],M.gold,{bone:0,sides:7});
    sculptWing(mesh,side,reflect);
  }
  // 冠羽从头顶向后扬起，在两侧分出长短不同的流苏。
  for(let i=0;i<27;i++){
    const a=(i-13)/13,l=1.01+.817*(1-abs(a))+.49*random(),rise=.41+.63*random();
    const w=.014+.061*random();
    tube([[1.29,-.762,.128*a,.031],[1.018,-.891,.232*a,w],
      [.85,-.95-rise*.24,.276*a,w*.91],[.581,-.91-rise*.51,.303*a,w*.59],
      [1.027-l*.61,-.83-rise*.57,.453*a,w*.73],[1.026-l,-.883-rise*.82,.631*a,w*.01]],
      i%4===0?M.fire:i%3===0?M.sun:M.quill,{...headFeather,steps:18});
  }
  for(let j=0;j<10;j++){
    const v=j/9;
    const r=.177+.267*sin(PI*(.155+.817*v));
    const cx=.741-1.421*v,cy=-.248+.448*v;
    for(let i=0;i<18;i++){
      const a=2*PI*(i+(j%2)*.5)/18;
      const sn=sin(a),cs=cos(a),len=.399+.249*random();
      const width=.074+.063*random();
      const path=Array.from({length:5},(_,k)=>{
        const t=k/4,radius=r*(.73+.39*sin(t*1.84));
        return [cx-t*len,cy+cs*radius+t*(.22-.29*v),sn*radius,width*[.25,.79,1,.65,.01][k],.042*(1.1-t)];
      });
      tube(path,cs>.3&&random()>.68?M.sun:M.mantle,{axis:[0,-sn,cs],bone:head,steps:8,sides:7});
    }
  }
  sculptTail(mesh);
  return mesh;
}

function sculptWing({tube,random},side,reflect){
  const bone=shoulder(side);
  const axis=[1,0,0];
  const wing=(path,kind,extra={})=>tube(reflect(path),kind,{axis,bone,...extra});
  wing([[.247,.024,.108,.371,.166],[.238,-.093,.714,.383,.148],
    [-.063,-.17,1.362,.317,.102],[.263,-.18,2.38,.276,.086],
    [.156,-.182,2.801,.194,.059],[-.31,-.344,3.552,.025,.009]],M.chest,{sides:21,steps:26});
  // 初级、次级飞羽以及两层覆羽，截面为带弧度的封闭梭形。
  function feather(base,tip,width,thick,kind,camber,steps){
    const [x,y,z]=base,[tx,ty,tz]=tip;
    const p=Array.from({length:8},(_,i)=>{
      const t=i/7,arch=sin(PI*t);
      return [mix(x,tx,t)+camber*arch,
        mix(y,ty,t)-.079*arch+.036*sin(t*6.),
        mix(z,tz,t)+arch*.114,width*[.166,.44,.711,.905,1,.829,.512,.014][i],
        thick*(.29+.71*arch)*(i===7?.04:1)];
    });
    wing(p,kind,{axis:[tz-z,0,(x-tx)*side],sides:10,steps,
      curve:(t,v)=>side*width*(.218*v*v+.18*v)*sin(PI*t),
      shape:(t,a)=>1+.048*sin(26*t+8*a)*t});
  }
  for(let i=0;i<13;i++){
    const u=i/12;
    const x=.278-.441*u,y=-.171+.144*u,z=2.669-.775*u;
    const tx=-.605-2.127*Math.pow(u,.954),tz=4.64-1.673*u+.26*sin(PI*u);
    const ty=-.629+.996*u-.139*random();
    feather([x,y,z],[tx,ty,tz],.171+.074*u,.039,i%5===0?M.sun:M.flight,.277+.088*u,24);
    if(i%2===0)wing([[x,y,z,.021],[x-.095,y-.061,z+.54,.017],
      [mix(x,tx,.75)+.19,mix(y,ty,.75),mix(z,tz,.75),.012],
      [tx-.32,ty-.07,tz+.19,.002]],M.quill,{sides:6,steps:15});
  }
  for(let i=0;i<14;i++){
    const u=i/13;
    feather([-.162+.22*u,-.092+.089*u,2.022-1.602*u],
      [-2.636+.897*u,.318+.151*sin(PI*u),2.84-2.334*u],
      .195,.049,i%4===3?M.red:M.flight,.093,19);
  }
  for(let row=0;row<3;row++){
    for(let j=0;j<21;j++){
      const u=j/20,z=.289+2.541*u,x=.4-.251*sin(PI*u),y=-.123-.126*u;
      const size=1.46-.381*row+.136*random();
      feather([x,y-row*.041,z],[x-size*(1.15-u**4),.123-.165*row-.279*u,z+size*(.23+.39*u**3)],
        .129+.038*random(),.052,(j+row)%6===0?M.sun:row===1?M.red:M.mantle,.104,13);
    }
  }
  wing([[.477,-.099,.262,.031],[.521,-.203,.689,.039],[.208,-.255,1.389,.029],
    [.517,-.269,2.372,.027],[.36,-.291,2.879,.019],[-.132,-.444,3.813,.003]],M.quill,{steps:28});
}

function sculptTail({tube,random}){
  for(let i=0;i<61;i++){
    const a=i<15?(i-7)/7:2*random()-1;
    const vane=i<15,span=a*(1.03+random()*.77);
    const len=3.261+(1-abs(a))*2.16+.428*random();
    const height=.096+.89*random()-.48*Math.cos(2.5*a);
    const w=vane?.134+.087*random():.013+.035*random();
    const phase=2*PI*random();
    const path=Array.from({length:17},(_,j)=>{
      const t=j/16,sweep=sin(PI*t);
      const y=.12+t*height+.233*sin(t*7.3+phase)*t+.235*sweep;
      const z=span*(t+.11*sweep)+.174*t*cos(t*8.+phase);
      const outline=.35+.47*Math.sin(2*PI*t+.49)+1.29*Math.exp(-((t-.847)**2)*95);
      const width=w*(vane?outline:1-.63*t)*min(1,11*(1-t));
      return [-.768-t*len,y,z,width,(vane?.041:w*.81)*(1-.77*t)];
    });
    tube(path,vane?(i%4===1?M.sun:M.plume):i%5===0?M.fire:M.quill,
      {bone:tailWeight,sides:vane?12:6,steps:vane?44:29,axis:[0,cos(phase),sin(phase)],
        curve:(t,v)=>.23*v*v*w*sin(PI*t)});
  }
}
