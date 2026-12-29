// GRID LAB — bounded, validated custom-map schema; all play and proof use the real engine.
import {ACTIONS,MAX_HP,startGame,nextAction,distances} from './grid-expedition.mjs?v=20261229-grid-free-layout';
export const DRAFT_KEY='fw-grid-lab-draft-v1',BOSS_KEY='fw-grid-boss-runs-v1';
export const SYMBOLS=Object.freeze({'#':'벽','.':'바닥',S:'시작',E:'탈출구',K:'키',G:'게이트',P:'포션',T:'함정',M:'센티널',B:'순찰 보스',C:'돌진 보스',H:'수비 보스',L:'가로 레이저',V:'세로 레이저'});
export const PALETTE=Object.freeze({'#':'■','.':'·',S:'●',E:'⇥',K:'⚿',G:'▣',P:'✚',T:'⚡',M:'◆',B:'Ⓟ',C:'ⓒ',H:'ⓦ',L:'━',V:'┃'});
const boundedInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export function blankDraft(size=9){if(!boundedInt(size,7,13)||size%2===0)throw Error('7·9·11·13 크기만 지원합니다.');const rows=Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>y===0||x===0||y===size-1||x===size-1?'#':'.'));rows[1][1]='S';rows[size-2][size-2]='E';return {schema:1,rows:rows.map(r=>r.join('')),turnLimit:60,startHp:5,startPotions:1}}
export function demoDraft(){return {schema:1,rows:['#########','#S......#','#.###.#.#','#...K.#.#','###.#L#.#','#P..#C..#','#.#.#.###','#...G..E#','#########'],turnLimit:42,startHp:5,startPotions:1}}
export function cleanDraft(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.schema!==1)throw Error('지원하지 않는 GRID 맵 형식입니다.');
 const rows=raw.rows;if(!Array.isArray(rows)||!boundedInt(rows.length,7,13)||rows.length%2===0||rows.some(r=>typeof r!=='string'||r.length!==rows.length||[...r].some(c=>!Object.hasOwn(SYMBOLS,c))))throw Error('정사각형 7·9·11·13 맵과 지원 기호만 사용하세요.');
 if(!boundedInt(raw.turnLimit,10,180)||!boundedInt(raw.startHp,3,MAX_HP)||!boundedInt(raw.startPotions,0,3))throw Error('턴 10~180, 체력 3~5, 시작 포션 0~3 범위를 지켜주세요.');
 return {schema:1,rows:[...rows],turnLimit:raw.turnLimit,startHp:raw.startHp,startPotions:raw.startPotions};
}
export function importDraft(text){if(typeof text!=='string'||text.length>8192)throw Error('맵 파일은 8KB 이하여야 합니다.');let parsed;try{parsed=JSON.parse(text)}catch{throw Error('JSON 맵 파일이 올바르지 않습니다.')}return cleanDraft(parsed)}
export function exportDraft(draft){return JSON.stringify(cleanDraft(draft),null,2)}
export function readDraft(storage){try{return importDraft(storage?.getItem(DRAFT_KEY)||'')}catch{return demoDraft()}}
export function saveDraft(storage,draft){try{storage?.setItem(DRAFT_KEY,exportDraft(draft));return true}catch{return false}}
const at=(i,w)=>[i%w,Math.floor(i/w)];
function adjacent(i,w){const[x,y]=at(i,w);return Object.values(ACTIONS).map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&b>=0&&a<w&&b<w).map(([a,b])=>b*w+a)}
export function buildCustom(raw){
 const draft=cleanDraft(raw),w=draft.rows.length,h=w,source=draft.rows.join('');
 for(let i=0;i<source.length;i++){const [x,y]=at(i,w);if((x===0||y===0||x===w-1||y===h-1)&&source[i]!=='#')throw Error('외곽 칸은 벽으로 닫아 주세요.')}
 const indices=c=>[...source].map((v,i)=>v===c?i:-1).filter(i=>i>=0);
 const starts=indices('S'),exits=indices('E'),keys=indices('K'),gates=indices('G'),items=indices('P'),traps=indices('T');
 if(starts.length!==1||exits.length!==1)throw Error('시작과 탈출구는 각각 1개가 필요합니다.');
 if(keys.length!==gates.length||keys.length>4)throw Error('키와 게이트 수는 같아야 합니다 (각 0~4개).');
 const map=source.replace(/[^#]/g,'.'),start=starts[0],exit=exits[0],lasers=[],foes=[];
 // Laser origins produce a straight beam up to two additional floor cells each side.
 for(const [c,orientation] of [['L','h'],['V','v']])for(const i of indices(c)){
  const [x,y]=at(i,w),cells=[i],delta=c==='L'?1:w;
  for(const sign of [-1,1])for(let n=1;n<=2;n++){const j=i+sign*n*delta,[nx,ny]=at(j,w);if(j<0||j>=map.length||map[j]==='#'||Math.abs(nx-x)+Math.abs(ny-y)!==n)break;cells.push(j)}
  lasers.push({orientation,cells:cells.sort((a,b)=>a-b),period:4,offset:lasers.length%4,damage:2});
 }
 for(const c of ['M','B','C','H'])for(const spawn of indices(c)){
  const f={spawn,cadence:c==='C'?3:c==='H'?2:c==='B'?2:3,range:c==='C'?8:c==='H'?7:5,offset:0,damage:c==='M'?2:3};
  if(c==='B'){
   const step=adjacent(spawn,w).find(i=>source[i]==='.');
   if(step===undefined)throw Error('순찰 보스 옆에 빈 칸이 하나 이상 있어야 합니다.');
   f.pattern='patrol';f.route=[spawn,step];f.damage=2;
  }else if(c==='C')f.pattern='charger';else if(c==='H')f.pattern='warden';
  foes.push(f);
 }
 return {number:0,w,h,map,start,exit,keys,gates,items,traps,lasers,foes,turnLimit:draft.turnLimit,startHp:draft.startHp,startPotions:draft.startPotions};
}
export const BOSSES=Object.freeze([
 {name:'WATCHER · 순찰 수호자',description:'정해진 4칸 순환 경로를 도는 보스. 경로와 레이저를 관찰하세요.',draft:{schema:1,rows:['#########','#S.....K#','#.##....#','#...B...#','#.#L#.#.#','#...#...#','#.#.#.#.#','#P..G..E#','#########'],turnLimit:36,startHp:4,startPotions:0}},
 {name:'CHARGER · 돌진 추격자',description:'3턴마다 두 칸을 추격하며 접근하는 보스. 좁은 길은 위험합니다.',draft:{schema:1,rows:['###########','#S...#...K#','#.##.#.##.#','#....C....#','#.##.#.#..#','#T...L.#..#','#.##.#...##','#....#P...#','#.##.#.##.#','#....G...E#','###########'],turnLimit:52,startHp:4,startPotions:1}},
 {name:'WARDEN · 교대 방어자',description:'추격과 본거지 복귀를 번갈아 하는 보스. 2개의 게이트를 열어야 합니다.',draft:{schema:1,rows:['###########','#S......K.#','#.###.###.#','#...H.....#','#.#.#.##..#','#...V..L..#','##.#.###..#','#P...C..T.#','#.###.###.#','#K..G..G.E#','###########'],turnLimit:68,startHp:4,startPotions:1}}
].map((b,i)=>{const stage=buildCustom(b.draft);if(i===0){const f=stage.foes[0],s=f.spawn;f.route=[s,s-stage.w,s-stage.w+1,s+1];}return Object.freeze({...b,stage})}));
export function bossName(f){return f.pattern==='patrol'?'순찰 보스':f.pattern==='charger'?'돌진 보스':f.pattern==='warden'?'수비 보스':'센티널'}
export function bossNext(f,turn){if((turn+f.offset)%f.cadence!==0)return '대기';if(f.pattern==='patrol')return '순찰 1칸';if(f.pattern==='charger')return '추격 최대 2칸';if(f.pattern==='warden'&&Math.floor((turn+f.offset)/f.cadence)%2===1)return '본거지 복귀';return '추격 1칸'}
export function readBossRuns(storage){let runs={};try{const r=JSON.parse(storage?.getItem(BOSS_KEY)||'{}');for(const [k,v] of Object.entries(r||{}))if(/^\d+$/.test(k)&&+k<BOSSES.length&&v&&boundedInt(v.turns,1,180)&&boundedInt(v.hp,1,MAX_HP))runs[k]={turns:v.turns,hp:v.hp}}catch{}return runs}
export function recordBoss(runs,index,state,storage){if(state.outcome!=='clear'||!boundedInt(index,0,BOSSES.length-1))return false;const old=runs[index];if(old&&(old.turns<state.turn||old.turns===state.turn&&old.hp>=state.hp))return false;runs[index]={turns:state.turn,hp:state.hp};try{storage?.setItem(BOSS_KEY,JSON.stringify(runs))}catch{}return true}
const stateKey=s=>[s.pos,s.turn,s.hp,s.potions,s.keyCount,s.keys,s.gates,s.items,s.traps,...s.foes].join(',');
const choices=['up','left','down','right','wait','potion'];
function replay(stage,actions){return actions.reduce((s,a)=>nextAction(stage,s,a),startGame(stage))}
class Heap{
 constructor(){this.a=[]}
 push(v){let i=this.a.push(v)-1;while(i){const p=(i-1)>>1;if(this.a[p].score<=v.score)break;this.a[i]=this.a[p];i=p}this.a[i]=v}
 pop(){const r=this.a[0],x=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let j=i*2+1;if(j+1<this.a.length&&this.a[j+1].score<this.a[j].score)j++;if(this.a[j].score>=x.score)break;this.a[i]=this.a[j];i=j}this.a[i]=x}return r}
 get length(){return this.a.length}
}
// Finite state search; distinguish a proven solution, exhausted graph, and resource limit.
export function solveStage(stage,{limit=70000,timeMs=15000}={}){
 if(!boundedInt(limit,1,150000)||!boundedInt(timeMs,1,20000))throw Error('잘못된 검증 한도');
 const deadline=Date.now()+timeMs;
 const exitDist=distances(stage.map,stage.w,stage.h,stage.exit);
 if(exitDist[stage.start]<0)return {status:'impossible',visited:0,reason:'벽으로 출구가 완전히 차단되어 있습니다.'};
 const targetDist=[...stage.keys,...stage.gates].map(i=>distances(stage.map,stage.w,stage.h,i));
 const heuristic=s=>{let best=1000,remaining=0;for(let i=0;i<stage.gates.length;i++)if(!(s.gates&(1<<i)))remaining++;if(!remaining)return exitDist[s.pos];const pool=s.keyCount?stage.gates:stage.keys,mask=s.keyCount?s.gates:s.keys,offset=s.keyCount?stage.keys.length:0;for(let i=0;i<pool.length;i++)if(!(mask&(1<<i))){const d=targetDist[i+offset][s.pos];if(d>=0)best=Math.min(best,d)}return best+remaining*3};
 const start=startGame(stage),nodes=[{state:start,parent:-1,action:null}],heap=new Heap(),seen=new Set([stateKey(start)]);
 heap.push({idx:0,score:heuristic(start)});
 let visited=0;
 while(heap.length){
  if(Date.now()>=deadline)return {status:'limited',visited,reason:'검증 시간 한도에 도달했습니다. 불가능으로 판정하지 않았습니다.'};
  const {idx}=heap.pop(),s=nodes[idx].state;
  if(s.outcome==='clear'){const actions=[];for(let n=idx;nodes[n].parent>=0;n=nodes[n].parent)actions.push(nodes[n].action);actions.reverse();const proof=replay(stage,actions);if(proof.outcome!=='clear')throw Error('검증 경로 재실행 실패');return {status:'solved',visited,actions,turns:proof.turn,hp:proof.hp}}
  if(++visited>limit||nodes.length>Math.min(limit*3,Math.floor(6000000/(24+stage.foes.length))))return {status:'limited',visited,reason:'검증 한도에 도달했습니다. 통로를 단순화하거나 턴을 줄여 다시 시도하세요.'};
  for(const action of choices){const t=nextAction(stage,s,action);if(t.outcome==='failed')continue;const key=stateKey(t);if(seen.has(key))continue;seen.add(key);const n=nodes.push({state:{...t,events:[]},parent:idx,action})-1;heap.push({idx:n,score:t.outcome==='clear'?-1:t.turn+heuristic(t)*2+(MAX_HP-t.hp)*2});}
 }
 return {status:'impossible',visited,reason:'검증 가능한 모든 상태를 확인했지만 탈출 경로가 없습니다.'};
}
