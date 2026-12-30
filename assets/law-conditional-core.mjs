// Conditional clauses are evaluated on entered tiles, not arbitrary JavaScript.
export const CONDITIONS=Object.freeze({thrust:'추진판을 밟으면',water:'물길을 밟으면',key:'기록 조각을 모으면',switch:'스위치를 밟으면',even:'짝수 번째로 이동하면',portal:'전이구를 밟으면',danger:'위험 표식을 밟으면',flow:'흐르는 물에 닿으면',leftBlocked:'왼쪽으로 갈 수 없으면',streak:'같은 방향으로 세 번 연속 이동하면',activated:'다른 법칙이 작동하였다면'});
export const EFFECTS=Object.freeze({lose:'패배한다',open:'차단벽이 열린다',close:'차단벽이 닫힌다',freeze:'물길이 굳어진다',melt:'물길이 흐른다',boost:'추진판이 켜진다',stop:'추진판이 꺼진다',connect:'전이구가 연결된다',leftStep:'왼쪽으로 한 칸 이동한다',rightStep:'오른쪽으로 한 칸 이동한다',forwardStep:'같은 방향으로 한 칸 순간이동한다',rightMax:'오른쪽으로 갈 수 있는 만큼 이동한다'});
const make=(name,hint,rows,conditions,effects,budget,mask=0)=>{
 const width=rows[0].length;if(rows.some(x=>x.length!==width))throw Error('board '+name);
 const tiles=rows.join('').split(''),keys=tiles.flatMap((x,i)=>x==='*'?[i]:[]),portals=tiles.flatMap((x,i)=>x==='O'?[i]:[]);
 return {name,hint,width,height:rows.length,tiles,start:tiles.indexOf('S'),exit:tiles.indexOf('X'),keys,portals,conditions,effects,budget,mask};
};
export const CONDITIONAL_LEVELS=[
 make('추진판을 밟으면','처음에는 추진판이 패배를 일으킵니다. 두 결과 블록을 바꿔 차단벽을 여세요.',['#########','#S.>.G.X#','#..W#####','#########'],['thrust','water'],['lose','open'],1),
 make('수집의 조건','기록 조각을 모아 물길을 굳히세요. 위험 표식은 밟지 마세요.',['#########','#S.*.W.X#','##!######','#########'],['key','danger'],['lose','freeze'],1),
 make('흐르는 길의 예외','짝수 이동으로 추진판을 켜세요. 흐르는 물에 닿으면 왼쪽으로 한 칸 이동하고, 왼쪽이 막히면 오른쪽으로 이동하도록 법칙을 조립하세요.',['#########','#S.>~.###','#A##.W###','####.####','####W.###','#####.X##','#########'],['even','switch','flow','leftBlocked'],['lose','boost','rightStep','leftStep'],1),
 make('전이 개방 · 연속 순간이동','같은 방향으로 세 번 연속 이동하면 그 방향으로 한 칸 더 순간이동하도록 조립하세요. 전이구에 닿으면 연결되어 반대편으로 이동합니다.',['###########','#S...O#..X#','########.##','#......O..#','###########'],['streak','portal','danger'],['lose','connect','forwardStep'],1),
 make('연쇄 작동 · 최대 이동','스위치로 추진판을 켜고 기록 조각으로 차단벽을 여세요. 다른 법칙이 작동하면 오른쪽으로 막힐 때까지 이동하도록 조립하세요. 연쇄는 한 턴에 한 번만 작동합니다.',['#############','#S.AE>~.*GX##','#####.!######','#############'],['switch','key','danger','activated'],['lose','boost','rightMax','open'],1),
 make('모든 결과의 역설','추진판의 힘이 필요한 빈틈을 건넌 뒤, 중간 법칙 작성소(E)에서도 재개정할 수 있어요. 두 번째 추진판에서는 꺼져야 합니다. 패배는 위험 표식과 연결하세요.',['#############','#S.AE>~.*v.X#','#########!###','#############'],['switch','key','danger'],['lose','boost','stop'],2)
];
const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},ARROWS={'>':'right','<':'left','^':'up',v:'down'};
const pos=(l,p,dir,n=1)=>{const [dx,dy]=D[dir],x=p%l.width+dx*n,y=Math.floor(p/l.width)+dy*n;return x<0||x>=l.width||y<0||y>=l.height?-1:y*l.width+x};
export const initial=l=>({pos:l.start,mask:l.mask,keys:0,moves:0,revisions:0,rules:[...l.effects],won:false,lost:false,streakDir:null,streakCount:0});
export function arrange(l,s,rules){
 if(s.won||s.lost||!['S','E'].includes(l.tiles[s.pos])||!Array.isArray(rules)||rules.length!==l.effects.length||[...rules].sort().join()!==[...l.effects].sort().join())return null;
 if(rules.join()===s.rules.join())return s;
 if(s.revisions>=l.budget)return null;
 return {...s,rules:[...rules],revisions:s.revisions+1};
}
const enter=(l,p,mask)=>l.tiles[p]&&l.tiles[p]!=='#'&&l.tiles[p]!=='~'&&(l.tiles[p]!=='G'||mask&1)&&(l.tiles[p]!=='W'||mask&2);
// Contact with flowing water can trigger a rule without actually entering
// that blocked tile. Relative movement always starts at the touched cell;
// a failed left attempt emits a second condition, once per turn.
export function advance(l,s,dir){
 if(s.won||s.lost||!Object.hasOwn(D,dir))return null;
 const target=pos(l,s.pos,dir),moves=s.moves+1;
 let p=s.pos,mask=s.mask,keys=s.keys,lost=false,redirect=null,blockedRedirect=false,extraDistance=0;
 let streakDir=s.streakDir??null,streakCount=s.streakCount??0;
 const events=new Map(),visited=new Set(),triggered=new Set();
 const signal=(kind,cell)=>{if(!events.has(kind))events.set(kind,cell);};
 const flowing=cell=>l.tiles[cell]==='W'&&!(mask&2)&&l.conditions.includes('flow');
 const contact=flowing(target);
 if(!enter(l,target,mask)&&!contact)return null;
 if(moves%2===0)signal('even',target);
 if(l.conditions.includes('streak')&&!contact){
  streakCount=streakDir===dir?streakCount+1:1;streakDir=dir;
  if(streakCount===3){signal('streak',target);streakCount=0;}
 }else if(l.conditions.includes('streak')){streakDir=null;streakCount=0;}
 function visit(cell){
  if(visited.has(cell))return;visited.add(cell);const ch=l.tiles[cell],k=l.keys.indexOf(cell);
  if(ARROWS[ch])signal('thrust',cell);if(ch==='W')signal('water',cell);if(ch==='A')signal('switch',cell);if(ch==='O')signal('portal',cell);if(ch==='!')signal('danger',cell);
  if(k>=0&&!(keys&(1<<k))){keys|=1<<k;signal('key',cell);}
 }
 function redirectStep(anchor,dir){
  if(lost)return;
  const n=pos(l,anchor,dir);
  if(!enter(l,n,mask)){
   blockedRedirect=true;
   if(dir==='left')signal('leftBlocked',anchor);
   return;
  }
  p=n;redirect=dir;blockedRedirect=false;visit(p);
 }
 function evaluate(){
  // Rules can emit new conditions. Each condition may execute only once,
  // so even a fallback linked back to another rule can never cycle.
  let changed=true;
  while(changed){changed=false;
   l.conditions.forEach((c,i)=>{
    if(!events.has(c)||triggered.has(c))return;triggered.add(c);changed=true;
    switch(s.rules[i]){
     case 'lose':lost=true;break;case 'open':mask|=1;break;case 'close':mask&=~1;break;
     case 'freeze':mask|=2;break;case 'melt':mask&=~2;break;case 'boost':mask|=4;break;
     case 'stop':mask&=~4;break;case 'connect':mask|=8;break;
     case 'leftStep':redirectStep(events.get(c),'left');break;case 'rightStep':redirectStep(events.get(c),'right');break;
     case 'forwardStep':{const n=pos(l,p,dir);if(!lost&&enter(l,n,mask)){p=n;extraDistance=1;redirect='forward';visit(p);}else blockedRedirect=true;break;}
     case 'rightMax':{let n;while(!lost&&enter(l,n=pos(l,p,'right'),mask)){p=n;extraDistance++;redirect='maxRight';visit(p);evaluate();}break;}
    }
    if(!lost&&c!=='activated'&&l.conditions.includes('activated'))signal('activated',p);
   });
  }
 }
 if(contact)signal('flow',target);else{p=target;visit(p);}
 evaluate();
 if(!lost&&visited.has(p)&&ARROWS[l.tiles[p]]&&mask&4){
   let n=pos(l,p,ARROWS[l.tiles[p]]);if(l.tiles[n]==='~')n=pos(l,p,ARROWS[l.tiles[p]],2);
   if(enter(l,n,mask)){p=n;visit(p);evaluate();}
   else if(flowing(n)){signal('flow',n);evaluate();}
 }
 if(!lost&&visited.has(p)&&l.tiles[p]==='O'&&mask&8&&l.portals.length===2){p=l.portals.find(n=>n!==p);visit(p);evaluate();}
 return {...s,pos:p,mask,keys,moves,lost,won:!lost&&p===l.exit&&keys===(1<<l.keys.length)-1,events:[...events.keys()],redirect,blockedRedirect,streakDir,streakCount,extraDistance};
}
const permutations=a=>a.length<=1?[a]:a.flatMap((x,i)=>permutations(a.filter((_,j)=>i!==j)).map(r=>[x,...r]));
export function solveConditional(l){
 const first=initial(l),q=[{s:first,actions:[]}],seen=new Set();
 for(let i=0;i<q.length;i++){const {s,actions}=q[i];if(s.won)return {s,actions};
 for(const rules of ['S','E'].includes(l.tiles[s.pos])?permutations(l.effects):[s.rules]){
 const r=rules.join()===s.rules.join()?s:arrange(l,s,rules);if(!r)continue;
 for(const dir of Object.keys(D)){const n=advance(l,r,dir);if(!n||n.lost)continue;const key=[n.pos,n.mask,n.keys,n.moves%2,n.streakDir,n.streakCount,n.revisions,n.rules.join()].join('/');
 if(seen.has(key))continue;seen.add(key);q.push({s:n,actions:[...actions,{rules,dir}]});}
 }}
 return null;
}
