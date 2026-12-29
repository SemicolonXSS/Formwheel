export const BEATS = 16;
export const DIRECTIONS = Object.freeze({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],wait:[0,0]});
const W=11,H=9;
const cell=(x,y)=>y*W+x;
const key=([x,y])=>cell(x,y);
function stage(name,main,branches,gates,laser=[],floor=[],hint=''){
  const cells=Array(W*H).fill('#');
  const draw=path=>{for(let i=1;i<path.length;i++){let [x,y]=path[i-1], [a,b]=path[i]; if(x!==a&&y!==b)throw Error('Diagonal segment');cells[cell(x,y)]='.';while(x!==a||y!==b){x+=Math.sign(a-x);y+=Math.sign(b-y);cells[cell(x,y)]='.';}}};
  draw(main);branches.forEach(draw);
  const plates=branches.map(p=>key(p.at(-1)));plates.forEach((p,i)=>cells[p]=String.fromCharCode(65+i));
  const gs=gates.map(key);gs.forEach(p=>cells[p]='G');
  const lasers=laser.map(([x,y,phase=0])=>({pos:cell(x,y),phase}));lasers.forEach(({pos})=>cells[pos]='L');
  const floors=floor.map(([x,y,phase=0])=>({pos:cell(x,y),phase}));floors.forEach(({pos})=>cells[pos]='M');
  const start=key(main[0]),exit=key(main.at(-1));cells[start]='S';cells[exit]='E';
  return {name,cols:W,rows:H,cells,plates,gates:gs,lasers,floors,start,exit,budget:plates.length,hint};
}
export const STAGES=[
stage('첫 번째 메아리',[[1,4],[9,4]],[[[3,4],[3,2]]],[[6,4]],[],[],'A에 서서 되감기. 과거의 내가 스위치를 누르는 동안 출구로 가세요.'),
stage('시간차',[[1,6],[4,6],[4,3],[9,3]],[[[2,6],[2,3]]],[[7,3]],[],[],'문보다 먼저 스위치에 도달하도록 기록하세요.'),
stage('두 개의 그림자',[[1,4],[9,4]],[[[2,4],[2,1]],[[5,4],[5,7]]],[[7,4]],[],[],'각각 다른 스위치에 메아리 하나씩 배치하세요.'),
stage('빛의 틈',[[1,5],[4,5],[4,3],[9,3]],[[[2,5],[2,2]],[[6,3],[6,6]]],[[8,3]],[[7,3,1]],[],'레이저는 4박마다 점등합니다. 대기 버튼으로 타이밍을 맞추세요.'),
stage('사라지는 발판',[[1,4],[9,4]],[[[2,4],[2,1]],[[5,4],[5,7]]],[[8,4]],[],[[7,4,0]],'발판이 내려간 박에는 올라갈 수 없습니다.'),
stage('세 번째 메아리',[[1,4],[9,4]],[[[2,4],[2,1]],[[4,4],[4,7]],[[6,4],[6,2]]],[[8,4]],[[7,4,2]],[],'세 스위치를 동시에 누른 뒤 레이저를 피해 탈출하세요.'),
stage('늦게 온 손님',[[1,6],[5,6],[5,3],[9,3]],[[[2,6],[2,3]],[[4,6],[4,7]],[[6,3],[6,1]]],[[8,3]],[],[[7,3,2]],'멀리 있는 C에 먼저 메아리를 만들어도 됩니다.'),
stage('반대편',[[1,2],[5,2],[5,5],[9,5]],[[[2,2],[2,5]],[[4,2],[4,1]],[[6,5],[6,7]]],[[8,5]],[[7,5,3]],[],'메아리의 경로는 고정됩니다. 기록 길이보다 먼저 도착하려면 대기하세요.'),
stage('네 개의 기억',[[1,4],[9,4]],[[[2,4],[2,1]],[[4,4],[4,7]],[[6,4],[6,2]],[[7,4],[7,7]]],[[8,4]],[],[[7,4,1]],'네 번째 스위치로 갈 때도 발판의 박자를 고려하세요.'),
stage('교차하는 타이밍',[[1,6],[4,6],[4,4],[9,4]],[[[2,6],[2,3]],[[3,6],[3,7]],[[5,4],[5,1]],[[7,4],[7,7]]],[[8,4]],[[6,4,1]],[[7,4,0]],'레이저와 발판을 연속으로 건널 수 있는 박을 찾으세요.'),
stage('역방향',[[9,3],[6,3],[6,5],[1,5]],[[[8,3],[8,1]],[[7,3],[7,4]],[[5,5],[5,2]],[[3,5],[3,7]]],[[2,5]],[[4,5,2]],[[3,5,1]],'이번에는 오른쪽에서 시작합니다. 출구까지 안전한 박을 계획하세요.'),
stage('ECHO ZERO',[[1,6],[5,6],[5,2],[9,2]],[[[2,6],[2,3]],[[4,6],[4,7]],[[5,4],[7,4]],[[6,2],[6,1]]],[[8,2]],[[7,2,2]],[[6,2,1]],'네 개의 기억과 제한된 16박을 모두 활용하세요.')
];
export const echoAt=(trail,tick)=>trail[Math.min(tick,trail.length-1)];
export function heldPlates(s,tick=s.tick,player=s.pos){const occupied=new Set([player,...s.echoes.map(e=>echoAt(e,tick))]);return s.level.plates.filter(p=>occupied.has(p));}
export const openGate=(s,tick=s.tick,player=s.pos)=>heldPlates(s,tick,player).length===s.level.plates.length;
export const hazardAt=(l,pos,tick)=>l.lasers.some(v=>v.pos===pos&&(tick+v.phase)%4===0)?'laser':l.floors.some(v=>v.pos===pos&&(tick+v.phase)%4>=2)?'floor':null;
export function initial(level,echoes=[]){return {level,pos:level.start,tick:0,trace:[level.start],echoes,status:'playing',message:''};}
export function move(s,action){
 if(s.status!=='playing'||!(action in DIRECTIONS))return s;
 const [dx,dy]=DIRECTIONS[action],x=s.pos%s.level.cols+dx,y=Math.floor(s.pos/s.level.cols)+dy,n=y*s.level.cols+x,t=s.tick+1;
 const blocked=(message)=>({...s,message});
 if(x<0||x>=s.level.cols||y<0||y>=s.level.rows||s.level.cells[n]==='#')return blocked('벽으로는 이동할 수 없어요.');
 if(n!==s.pos&&s.level.gates.includes(n)&&!openGate(s,t,s.pos))return blocked('모든 스위치가 동시에 눌려야 합니다.');
 const next={...s,pos:n,tick:t,trace:[...s.trace,n],message:''};
 if(hazardAt(s.level,n,t))return {...next,status:'failed',message:'위험 구역에 닿았어요. 이번 기록을 다시 시도하세요.'};
 if(n===s.level.exit&&openGate(next))return {...next,status:'cleared',message:'시간의 문을 열었습니다!'};
 return t>=BEATS?{...next,status:'expired',message:'8초가 모두 지났어요. 되감거나 이번 기록을 다시 시작하세요.'}:next;
}
export function rewind(s){if(!['playing','expired'].includes(s.status)||!s.tick||s.echoes.length>=s.level.budget)return {...s,message:'지금은 새 메아리를 만들 수 없어요.'};return initial(s.level,[...s.echoes,[...s.trace]]);}
export const retry=s=>initial(s.level,s.echoes);
export const undoEcho=s=>initial(s.level,s.echoes.slice(0,-1));
export function solveLoop(s,predicate){
 const queue=[{s,actions:[]}],seen=new Set([s.tick+':'+s.pos]);
 for(let i=0;i<queue.length;i++){const cur=queue[i];if(predicate(cur.s))return cur;for(const a of Object.keys(DIRECTIONS)){const nxt=move(cur.s,a);if(nxt.tick===cur.s.tick||nxt.status==='failed')continue;const k=nxt.tick+':'+nxt.pos;if(seen.has(k))continue;seen.add(k);queue.push({s:nxt,actions:[...cur.actions,a]});}}return null;
}
export function solveLevel(level){
 let s=initial(level);const loops=[];
 for(const p of level.plates){const found=solveLoop(s,n=>n.pos===p);if(!found)return null;loops.push(found.actions);s=rewind(found.s);}
 const finish=solveLoop(s,n=>n.status==='cleared');return finish?{loops,finish:finish.actions}:null;
}
