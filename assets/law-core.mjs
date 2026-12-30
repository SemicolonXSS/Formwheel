export const LAWS = Object.freeze([
  { id:'gate', subject:'차단벽', active:'열린다', inactive:'닫힌다', glyph:'▥', color:'cyan', detail:'열린 차단벽만 통과할 수 있어요.' },
  { id:'water', subject:'물길', active:'굳어진다', inactive:'흐른다', glyph:'≈', color:'blue', detail:'굳어진 물길 위를 걸을 수 있어요.' },
  { id:'thrust', subject:'추진판', active:'분사한다', inactive:'멈춘다', glyph:'»', color:'peach', detail:'작동 중에는 화살표 방향으로 한 칸 더 이동해요. 빈틈을 건널 수 있어요.' },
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
  make('첫 번째 문장','시작점은 편집 단말입니다. 물길의 작동 토큰을 차단벽으로 옮겨 보세요.',[
    '#########','#S.G...X#','#########'
  ],[0,1],[1]),
  make('바뀌는 길','차단벽을 지나 편집 단말(E)에 도착하면, 다음에는 물길을 굳혀야 합니다.',[
    '##########','#S.G.E.WX#','##########'
  ],[0,1],[0]),
  make('한 칸 넘어','작동 토큰을 추진판에 넣고 화살표로 이동하세요. 빈틈은 걸어서는 건널 수 없어요.',[
    '#########','#S.>~..X#','#########'
  ],[1,2],[1]),
  make('공간 접속','막힌 복도 너머로 가려면 전이구 연결이 필요해요.',[
    '#########','#S.O#..X#','#####.###','#...O...#','#########'
  ],[0,3],[0]),
  make('세 가지 법칙','편집 단말에 멈추고 다음 장애물에 맞게 같은 토큰을 옮겨요.',[
    '################','#S.G.E.W.E.>~.X#','################'
  ],[0,1,2],[2]),
  make('회수 명령','출구에 가기 전에 위쪽 보관함의 기록 조각을 수집하세요.',[
    '###########','#.*.......#','#G#########','#S..E..W.X#','###########'
  ],[0,1],[1]),
  make('우회 기록','두 기록 조각을 모두 모으세요. 추진판으로 빈틈을 건넌 뒤, 반대 방향의 추진판을 써서 돌아올 수 있어요.',[
    '#############','#..*..G.....#','###########.#','#X.W..E....S#','#######.#####','#.*>~<......#','#############'
  ],[0,1,2],[1]),
  make('반대편 단말','전이구를 통해 들어간 공간에는 다른 법칙이 필요합니다. 편집 단말과 기록 조각의 위치를 확인하세요.',[
    '###########','#S.O#..*..#','#####.###G#','#X.W.E...O#','###########'
  ],[0,1,3],[0]),
  make('두 단어','이번에는 두 개의 작동 토큰을 사용할 수 있어요. 하나를 옮겨도 나머지는 남아요.',[
    '###############','#S.G.W.E.>~..X#','###############'
  ],[0,1,2,3],[0,2]),
  make('최종 개정','두 작동 토큰으로 네 가지 법칙을 모두 조합하세요. 전이 후에도 출구까지 걸어갈 법칙이 필요합니다.',[
    '###############',
    '#S.G.W.E.>~..O#',
    '###############',
    '#X.G.E.*.W.E.O#',
    '###############'
  ],[0,1,2,3],[0,1])
]);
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
