export const LAWS = Object.freeze([
  { id:'gate', subject:'차단벽', active:'열린다', inactive:'닫힌다', glyph:'▥', color:'cyan', detail:'열린 차단벽만 통과할 수 있어요.' },
  { id:'water', subject:'물길', active:'굳어진다', inactive:'흐른다', glyph:'≈', color:'blue', detail:'굳어진 물길 위를 걸을 수 있어요.' },
  { id:'thrust', subject:'추진판', active:'켜진다', inactive:'꺼진다', glyph:'»', color:'peach', detail:'작동 중에는 화살표 방향으로 한 칸 더 이동해요. 빈틈을 건널 수 있어요.' },
  { id:'portal', subject:'전이구', active:'연결된다', inactive:'끊어진다', glyph:'◎', color:'violet', detail:'연결된 전이구에 들어가면 짝이 있는 칸으로 이동해요.' },
]);
const D = Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]});
const ARROWS = Object.freeze({'^':'up','v':'down','<':'left','>':'right'});
const make = (name,hint,rows,allowed,active) => {
  const width=rows[0].length, height=rows.length;
  if(rows.some(r=>r.length!==width))throw new Error('Invalid board: '+name);
  const tiles=rows.join('').split(''),start=tiles.indexOf('S'),exit=tiles.indexOf('X');
  const keys=tiles.map((c,i)=>c==='*'?i:-1).filter(i=>i>=0);
  const portals=tiles.map((c,i)=>c==='O'?i:-1).filter(i=>i>=0);
  if(start<0||exit<0||![0,2].includes(portals.length))throw new Error('Missing level feature: '+name);
  return Object.freeze({name,hint,width,height,tiles:Object.freeze(tiles),start,exit,keys:Object.freeze(keys),portals:Object.freeze(portals),allowed:Object.freeze(allowed),initial:active.reduce((m,n)=>m|(1<<n),0),target:(1<<keys.length)-1});
};
export const LEVELS=Object.freeze([
  make('첫 번째 문장','단어를 조립해 차단벽은 열린다, 물길은 흐른다를 완성해 보세요.',[
    '#########','#S.G...X#','#########'
  ],[0,1],[1]),
  make('바뀌는 길','차단벽을 통과한 다음 턴부터는 물길을 굳히는 문장을 만들어 보세요.',[
    '##########','#S.G.E.WX#','##########'
  ],[0,1],[0]),
  make('한 칸 넘어','추진판은 켜진다를 완성하고 화살표로 이동하세요. 빈틈은 걸어서는 건널 수 없어요.',[
    '#########','#S.>~..X#','#########'
  ],[1,2],[1]),
  make('공간 접속','막힌 복도 너머로 가려면 전이구 연결이 필요해요.',[
    '#########','#S.O#..X#','#####.###','#...O...#','#########'
  ],[0,3],[0]),
  make('세 가지 법칙','다음 장애물에 맞추어 차단벽, 물길, 추진판의 문장을 재배열해 보세요.',[
    '################','#S.G.E.W.E.>~.X#','################'
  ],[0,1,2],[2]),
  make('회수 명령','출구에 가기 전에 위쪽 보관함의 기록 조각을 수집하세요.',[
    '###########','#.*.......#','#G#########','#S..E..W.X#','###########'
  ],[0,1],[1]),
  make('우회 기록','두 기록 조각을 모두 모으세요. 추진판으로 빈틈을 건넌 뒤, 반대 방향의 추진판을 써서 돌아올 수 있어요.',[
    '#############','#..*..G.....#','###########.#','#X.W..E....S#','#######.#####','#.*>~<......#','#############'
  ],[0,1,2],[1]),
  make('반대편 단말','전이구를 통해 들어간 공간에는 다른 법칙이 필요합니다. 법칙 작성소과 기록 조각의 위치를 확인하세요.',[
    '###########','#S.O#..*..#','#####.###G#','#X.W.E...O#','###########'
  ],[0,1,3],[0]),
  make('두 단어','이번에는 켜진 법칙 두 개를 동시에 유지하세요. 추진판과 물길을 함께 켜야 빈틈 너머로 착지할 수 있어요.',[
    '###############','#S.G.W.E.>~W.X#','###############'
  ],[0,1,2,3],[0,2]),
  make('최종 개정','두 작동 토큰으로 네 가지 법칙을 모두 조합하세요. 전이 후에도 출구까지 걸어갈 법칙이 필요합니다.',[
    '###############',
    '#S.G.W.E.>~..O#',
    '###############',
    '#X.G.E.*.W.E.O#',
    '###############'
  ],[0,1,2,3],[0,1])
]);
// New block campaign retains stage identities but budgets revisions, not active laws.
export const BLOCK_LEVELS=Object.freeze(LEVELS.map((l,i)=>{
 let replacement=l;
 if(i===1)replacement=make(l.name,'굳어진 물길을 건넌 뒤에는 법칙 작성소(E)에서 물길을 다시 흐르게 해야 안전해요.',['###########','#S.G.WEH.X#','###########'],[0,1],[0]);
 if(i===4)replacement=make(l.name,'추진판으로 빈틈을 건넌 후 법칙 작성소(E)에서 추진판을 끈 뒤 과부하 구역을 지나세요.',['################','#S.G.W.>~E!...X#','################'],[0,1,2],[2]);
 if(i===8)replacement=make(l.name,'추진판과 물길을 함께 켜서 착지하고, 법칙 작성소(E)에서 물길을 끄고 냉각 구역을 지나세요.',['################','#S.G.W.>~WEH..X#','################'],[0,1,2,3],[0,2]);
 const budget=[1,2,1,1,2,1,1,1,2,1][i];
 return Object.freeze({...replacement,...(i===9?{hint:'개정 횟수는 한 번! 필요한 네 가지 법칙을 모두 한꺼번에 적용하세요.'}:{}),revisionBudget:budget});
}));
export function moveBlocks(level,state,dir){
 if(state.lost)return null;
 const next=move(level,state,dir);if(!next)return null;
 const tile=level.tiles[next.pos];
 if((tile==='H'&&isActive(state,1))||(tile==='!'&&isActive(state,2)))return {...next,lost:true,won:false};
 return next;
}
export const isActive=(state,i)=>Boolean(state.mask&(1<<i));
export const createState=level=>({pos:level.start,mask:level.initial,keys:0,moves:0,revisions:0,won:false});
export const isEditor=(level,state)=>['S','E'].includes(level.tiles[state.pos]);
const canEnter=(level,state,pos)=>{
  const ch=level.tiles[pos];
  if(ch==null||ch==='#'||ch==='~')return false;
  if(ch==='G')return isActive(state,0);
  if(ch==='W')return isActive(state,1);
  return true;
};
const nextPos=(level,pos,dir,n=1)=>{
  const [dx,dy]=D[dir], x=pos%level.width+dx*n,y=Math.floor(pos/level.width)+dy*n;
  return x<0||x>=level.width||y<0||y>=level.height?-1:y*level.width+x;
};
export function move(level,state,dir){
  if(state.won||!Object.hasOwn(D,dir))return null;
  let pos=nextPos(level,state.pos,dir);
  if(!canEnter(level,state,pos))return null;
  const ch=level.tiles[pos];
  if(ARROWS[ch]&&isActive(state,2)){
    const to=nextPos(level,pos,ARROWS[ch]);
    const landing=level.tiles[to]==='~'?nextPos(level,pos,ARROWS[ch],2):to;
    if(canEnter(level,state,landing))pos=landing;
  }
  if(level.tiles[pos]==='O'&&isActive(state,3)&&level.portals.length===2)pos=level.portals.find(i=>i!==pos);
  let keys=state.keys;
  const k=level.keys.indexOf(pos);if(k>=0)keys|=1<<k;
  return {...state,pos,keys,moves:state.moves+1,won:pos===level.exit&&keys===level.target};
}
export function revise(level,state,from,to){
  if(state.won||!isEditor(level,state)||from===to||!level.allowed.includes(from)||!level.allowed.includes(to)||!isActive(state,from)||isActive(state,to))return null;
  return {...state,mask:state.mask^(1<<from)^(1<<to),revisions:state.revisions+1};
}
export function solve(level,initial=createState(level)){
  const signature=s=>s.pos+':'+s.mask+':'+s.keys;
  const prev=new Map([[signature(initial),null]]),q=[initial]; 
  for(let at=0;at<q.length;at++){
    const s=q[at],key=signature(s); 
    if(s.won){const actions=[];let cur=key;while(prev.get(cur)){const p=prev.get(cur);actions.unshift(p.action);cur=p.prior;}return{actions,final:s,explored:q.length};}
    const emit=(next,action)=>{if(!next)return;const k=signature(next);if(prev.has(k))return;prev.set(k,{prior:key,action});q.push(next);};
    for(const dir of Object.keys(D))emit(move(level,s,dir),{dir});
    if(isEditor(level,s))for(const from of level.allowed)for(const to of level.allowed)emit(revise(level,s,from,to),{from,to});
  }
  return null;
}

// Each turn supplies physical subject tiles and a native positive/negative predicate pair.
export const BLOCK_WORDS=Object.freeze(LAWS.flatMap((law,i)=>[
  Object.freeze({id:'s'+i,type:'subject',law:i,label:law.subject+(i===3?'는':'은')}),
  Object.freeze({id:'p'+i+'a',type:'predicate',law:i,active:true,label:law.active}),
  Object.freeze({id:'p'+i+'z',type:'predicate',law:i,active:false,label:law.inactive}),
]));
const WORD_MAP=new Map(BLOCK_WORDS.map(w=>[w.id,w]));
export const word=id=>WORD_MAP.get(id)||null;
export const turnWords=level=>BLOCK_WORDS.filter(w=>level.allowed.includes(w.law));
export const makeBlockLayout=(level,state)=>level.allowed.map(i=>({subject:'s'+i,predicate:'p'+i+(isActive(state,i)?'a':'z')}));
const bitCount=mask=>mask.toString(2).replace(/0/g,'').length;
export function analyzeBlocks(level,rows){
 if(!Array.isArray(rows)||rows.length!==level.allowed.length)return {valid:false,error:'모든 주어에 법칙을 하나씩 조립하세요.'};
 const used=new Set();let mask=0;
 for(const row of rows){
  const a=word(row?.subject),b=word(row?.predicate);
  if(!a||!b||a.type!=='subject'||b.type!=='predicate'||!level.allowed.includes(a.law)||!level.allowed.includes(b.law))return {valid:false,error:'각 줄에 주어와 서술어 블록을 하나씩 넣으세요.'};
  if(used.has(a.id)||used.has(b.id))return {valid:false,error:'단어 블록 하나는 한 번만 쓸 수 있어요.'};
  used.add(a.id);used.add(b.id);
  if(a.law!==b.law)return {valid:false,error:a.label+'에 맞는 서술어 블록을 골라 주세요.'};
  if(b.active)mask|=1<<a.law;
 }
 const requested=bitCount(mask),budget=bitCount(level.initial);
 if(level.revisionBudget==null&&requested>budget)return {valid:false,error:'켜지는 법칙은 '+budget+'개까지만 가능합니다.',mask,requested,budget};
 if(level.revisionBudget==null&&requested<budget)return {valid:false,error:'켜지는 법칙을 '+budget+'개로 맞추세요.',mask,requested,budget};
 return {valid:true,mask,requested,budget};
}
// Block placement is reversible, and a tile used in a sentence swaps with its destination.
// Predicate tiles in the unused bank replace a slot, returning the old word to the bank.
export function placeWord(level,rows,id,rowIndex){
 const w=word(id);if(!w||!level.allowed.includes(w.law)||!Array.isArray(rows)||!Number.isInteger(rowIndex)||rowIndex<0||rowIndex>=rows.length)return null;
 const field=w.type,from=rows.findIndex(r=>r[field]===id);
 if(from===rowIndex)return rows.map(r=>({...r}));
 const next=rows.map(r=>({...r}));
 const old=next[rowIndex][field];next[rowIndex][field]=id;
 if(from>=0)next[from][field]=old;
 return next;
}
export function applyLawBlocks(level,state,rows){
 const parsed=analyzeBlocks(level,rows);if(state.won||state.lost||!isEditor(level,state)||!parsed.valid)return null;
 if(parsed.mask===state.mask)return {...state};
 if(level.revisionBudget!=null&&state.revisions>=level.revisionBudget)return null;
 return {...state,mask:parsed.mask,revisions:state.revisions+1};
}
export function solveBlocks(level,initial=createState(level)){
 const signature=s=>s.pos+':'+s.mask+':'+s.keys+':'+(level.revisionBudget==null?0:s.revisions);
 const prev=new Map([[signature(initial),null]]),q=[initial],masks=[];
 const allowedMask=level.allowed.reduce((m,n)=>m|(1<<n),0);
 for(let mask=0;mask<(1<<LAWS.length);mask++)if(!(mask&~allowedMask)&&(level.revisionBudget!=null||bitCount(mask)===bitCount(level.initial)))masks.push(mask);
 for(let at=0;at<q.length;at++){
  const s=q[at],key=signature(s);
  if(s.won){const actions=[];let cur=key;while(prev.get(cur)){const p=prev.get(cur);actions.unshift(p.action);cur=p.prior;}return {actions,final:s,explored:q.length};}
  const emit=(next,action)=>{if(!next||next.lost)return;const k=signature(next);if(prev.has(k))return;prev.set(k,{prior:key,action});q.push(next);};
  for(const dir of Object.keys(D))emit(moveBlocks(level,s,dir),{dir});
  if(isEditor(level,s))for(const mask of masks)if(mask!==s.mask){
   const rows=makeBlockLayout(level,{...s,mask});emit(applyLawBlocks(level,s,rows),{rows});
  }
 }
 return null;
}
