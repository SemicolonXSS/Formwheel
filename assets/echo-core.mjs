export const BEATS = 16;
export const BEAT_MS = 500;
export const LOOP_MS = BEATS * BEAT_MS;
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
  const pulses=gates.filter(v=>Number.isInteger(v[2])).map(([x,y,phase])=>({pos:cell(x,y),phase}));
  const lasers=laser.map(([x,y,phase=0])=>({pos:cell(x,y),phase}));lasers.forEach(({pos})=>cells[pos]='L');
  const floors=floor.map(([x,y,phase=0])=>({pos:cell(x,y),phase}));floors.forEach(({pos})=>cells[pos]='M');
  const start=key(main[0]),exit=key(main.at(-1));cells[start]='S';cells[exit]='E';
  return {name,cols:W,rows:H,cells,plates,gates:gs,pulses,lasers,floors,start,exit,budget:Math.max(2,plates.length),hint};
}
export const STAGES=[
stage('첫 번째 메아리',[[1,4],[9,4]],[[[3,4],[3,2]]],[[6,4]],[],[],'A에 서서 되감기. 과거의 내가 스위치를 누르는 동안 출구로 가세요.'),
stage('시간차',[[1,6],[4,6],[4,3],[9,3]],[[[2,6],[2,3]]],[[7,3]],[],[],'문보다 먼저 스위치에 도달하도록 기록하세요.'),
stage('두 개의 그림자',[[1,6],[4,6],[4,3],[9,3]],[[[2,6],[2,1]],[[6,3],[6,7]]],[[8,3]],[[7,3,1]],[],'두 스위치를 먼저 기록하세요. 마지막 탈출 때 레이저의 박자까지 맞춰야 합니다.'),
stage('빛의 틈',[[1,7],[3,7],[3,4],[7,4],[7,2],[9,2]],[[[2,7],[2,5]],[[5,4],[5,1]]],[[8,2]],[[3,5,2],[6,4,1],[7,3,0]],[],'연속된 세 레이저는 서로 다른 박에 켜집니다. 길을 미리 계획하고 안전할 때 이동하세요.'),
stage('사라지는 발판',[[1,2],[4,2],[4,6],[9,6]],[[[2,2],[2,5]],[[6,6],[6,3]]],[[8,6]],[[5,6,0]],[[4,3,1],[7,6,2]],'움직이는 발판은 2박 동안 사라집니다. 제자리에 서 있어도 위험하니 좁은 통로를 한 번에 지나세요.'),
stage('세 번째 메아리',[[1,7],[4,7],[4,3],[9,3]],[[[2,7],[2,3]],[[4,5],[7,5]],[[6,3],[6,1]]],[[8,3]],[[4,4,2],[5,3,3],[7,3,1]],[[4,6,1]],'세 개의 메아리와 네 위험 구역을 돌파하세요. 먼 스위치에 도달하는 박도 계산하세요.'),
stage('늦게 온 손님',[[1,6],[3,6],[3,2],[8,2],[8,4],[9,4]],[[[2,6],[2,4]],[[3,4],[6,4]],[[6,2],[6,1]]],[[8,3,2]],[[3,5,1],[5,2,1],[7,2,0]],[[3,3,2]],'C는 멀리 있습니다. ▣ 시간의 문은 스위치를 모두 눌러도 4박 중 2박 동안만 열립니다.'),
stage('반대편',[[9,6],[7,6],[7,3],[2,3],[2,5],[1,5]],[[[8,6],[8,7]],[[7,5],[4,5]],[[4,3],[4,1]]],[[3,3,0],[2,4,3]],[[7,4,0],[5,3,1]],[[6,3,1]],'반대 방향에서 시작합니다. 서로 다른 박에 열리는 시간의 문 두 개를 연속으로 통과하세요.'),
stage('네 개의 기억',[[1,7],[3,7],[3,3],[8,3],[8,2],[9,2]],[[[2,7],[2,6]],[[3,5],[6,5]],[[5,3],[5,1]],[[7,3],[7,5]]],[[8,3,3],[8,2,1]],[[3,4,3],[6,3,3]],[[4,3,2]],'네 메아리를 모두 배치한 뒤 발판·레이저·시간의 문을 빠른 순서로 건너세요.'),
stage('교차하는 타이밍',[[1,6],[4,6],[4,2],[9,2]],[[[2,6],[2,3]],[[3,6],[3,7]],[[4,4],[7,4]],[[6,2],[6,1]]],[[7,2,3],[8,2,1]],[[4,3,0],[5,2,1]],[[4,5,2]],'좁은 통로의 위험 타이밍과 문 두 개를 맞추면서 정확한 탈출 경로를 기록하세요.'),
stage('역방향',[[9,7],[7,7],[7,3],[2,3],[2,2],[1,2]],[[[8,7],[8,8]],[[7,5],[4,5]],[[5,3],[5,1]],[[3,3],[3,4]]],[[2,3,2],[2,2,1]],[[7,4,1],[6,3,3],[4,3,3]],[[7,6,3]],'레이저 세 개와 발판, 두 시간의 문을 역방향으로 넘으세요. 시간을 낭비하면 출구에 닿기 어렵습니다.'),
stage('ECHO ZERO',[[1,7],[3,7],[3,2],[8,2],[8,4],[9,4]],[[[2,7],[2,6]],[[3,5],[6,5]],[[5,2],[5,1]],[[7,2],[7,1]]],[[8,2,0],[8,3,3]],[[3,4,1],[4,2,0],[6,2,2]],[[3,6,2],[3,3,1]],'최종 시험. 네 메아리, 다섯 위험 구역과 시간의 문을 8초 안에 모두 통과하세요.')
];
export const echoAt=(trail,tick)=>trail[Math.min(tick,trail.length-1)];
export function heldPlates(s,tick=s.tick,player=s.pos){const occupied=new Set([player,...s.echoes.map(e=>echoAt(e,tick))]);return s.level.plates.filter(p=>occupied.has(p));}
export const openGate=(s,tick=s.tick,player=s.pos)=>heldPlates(s,tick,player).length===s.level.plates.length;
export const pulseOpen=(l,pos,tick)=>!l.pulses?.some(v=>v.pos===pos&&(tick+v.phase)%4>=2);
export const gateAt=(s,pos,tick=s.tick,player=s.pos)=>openGate(s,tick,player)&&pulseOpen(s.level,pos,tick);
export const hazardAt=(l,pos,tick)=>l.lasers.some(v=>v.pos===pos&&(tick+v.phase)%4===0)?'laser':l.floors.some(v=>v.pos===pos&&(tick+v.phase)%4>=2)?'floor':null;
export function initial(level,echoes=[]){return {level,pos:level.start,tick:0,trace:[level.start],echoes,status:'playing',message:''};}
export function move(s,action){
 if(s.status!=='playing'||!(action in DIRECTIONS))return s;
 const [dx,dy]=DIRECTIONS[action],x=s.pos%s.level.cols+dx,y=Math.floor(s.pos/s.level.cols)+dy,n=y*s.level.cols+x,t=s.tick+1;
 const blocked=(message)=>({...s,message});
 if(x<0||x>=s.level.cols||y<0||y>=s.level.rows||s.level.cells[n]==='#')return blocked('벽으로는 이동할 수 없어요.');
 if(n!==s.pos&&s.level.gates.includes(n)&&!gateAt(s,n,t,s.pos))return blocked(openGate(s,t,s.pos)?'시간의 문이 닫혀 있어요. 열린 박에 이동하세요.':'모든 스위치가 동시에 눌려야 합니다.');
 const next={...s,pos:n,tick:t,trace:[...s.trace,n],message:''};
 if(hazardAt(s.level,n,t))return {...next,status:'failed',message:'위험 구역에 닿았어요. 이번 기록을 다시 시도하세요.'};
 if(n===s.level.exit&&openGate(next))return {...next,status:'cleared',message:'시간의 문을 열었습니다!'};
 return t>=BEATS?{...next,status:'expired',message:'8초가 모두 지났어요. 되감거나 이번 기록을 다시 시작하세요.'}:next;
}
// A real clock always spends a beat; blocked input becomes a stationary beat.
export function advanceBeat(s,action='wait'){
 const next=move(s,action);
 if(s.status!=='playing'||next.tick!==s.tick||action==='wait')return next;
 const waited=move(s,'wait');
 return waited.status==='playing'?{...waited,message:next.message}:waited;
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
