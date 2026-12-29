// GRID · SIGNAL RUN. Deterministic, turn-based expedition core. No timers/network.
export const ACTIONS=Object.freeze({up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]});
export const LEGACY_KEY='fw-grid-expedition-v1', SAVE_KEY='fw-grid-signal-run-v2', STAGE_KEY='fw-grid-selected-stage-v1';
export const MAX_HP=5, STAGE_COUNT=30;
const nkey=(x,y,w)=>y*w+x;
const xy=(i,w)=>[i%w,Math.floor(i/w)];
const dirs=Object.values(ACTIONS);
function neighbors(i,w,h){const[x,y]=xy(i,w);return dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([x,y])=>x>=0&&y>=0&&x<w&&y<h).map(([x,y])=>nkey(x,y,w))}
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function shuffle(a,rand){for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function distances(map,w,h,start,blocked=new Set()){const d=new Int16Array(map.length).fill(-1);d[start]=0;const q=[start];for(let k=0;k<q.length;k++){for(const j of neighbors(q[k],w,h)){if(d[j]<0&&map[j]!=='#'&&!blocked.has(j)){d[j]=d[q[k]]+1;q.push(j)}}}return d}
function pathTo(map,w,h,a,b){const d=distances(map,w,h,b);if(d[a]<0)return[];const path=[a];while(path.at(-1)!==b){const cur=path.at(-1);path.push(neighbors(cur,w,h).find(j=>map[j]!=='#'&&d[j]===d[cur]-1))}return path}
function buildMaze(n,seed){
 const rand=rng(seed),w=n<10?9:n<20?11:13,h=w,map=Array(w*h).fill('#'),start=w+1,exit=(h-2)*w+w-2;
 const stack=[start];map[start]='.';
 while(stack.length){const i=stack.at(-1),[x,y]=xy(i,w);const choices=shuffle(dirs.map(([dx,dy])=>[x+2*dx,y+2*dy,dx,dy]).filter(([x,y])=>x>0&&x<w-1&&y>0&&y<h-1&&map[nkey(x,y,w)]==='#'),rand);
 if(!choices.length){stack.pop();continue}
 const[nx,ny,dx,dy]=choices[0];map[nkey(x+dx,y+dy,w)]='.';map[nkey(nx,ny,w)]='.';stack.push(nkey(nx,ny,w));}
 // Loops create alternate approaches and evasive paths; no disconnected cells.
 const breaks=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=nkey(x,y,w);if(map[i]==='#'&&((map[i-1]==='.'&&map[i+1]==='.')||(map[i-w]==='.'&&map[i+w]==='.')))breaks.push(i)}
 for(const i of shuffle(breaks,rand).slice(0,n<10?4:n<20?8:13))map[i]='.';
 return {rand,w,h,map,start,exit};
}
export function generateStage(n,seed=7919+n*811){
 const {rand,w,h,map,start,exit}=buildMaze(n,seed),direct=pathTo(map,w,h,start,exit),d0=distances(map,w,h,start),de=distances(map,w,h,exit);
 const floors=map.map((c,i)=>c==='.'?i:-1).filter(i=>i>=0),used=new Set([start,exit]),keys=[],gates=[],items=[],traps=[];
 // Key detours; gate placement is explicitly part of the escape objective, even if a loop bypasses it.
 const keyCount=n<10?1:2;
 const keyCandidates=shuffle(floors.filter(i=>d0[i]>=4&&de[i]>=3&&!direct.includes(i)),rand);
 for(let k=0;k<keyCount;k++){
 const i=keyCandidates.find(i=>!used.has(i)&&(keys.length===0||distances(map,w,h,keys[0])[i]>=4))??floors.find(i=>!used.has(i)&&d0[i]>=3&&de[i]>=3);
 keys.push(i);used.add(i);
 }
 for(let k=0;k<keyCount;k++){const i=direct.slice(Math.max(2,direct.length-7),-1).reverse().find(i=>!used.has(i))??floors.find(i=>!used.has(i)&&de[i]>=1&&de[i]<=4);gates.push(i);used.add(i)}
 const take=(condition)=>shuffle(floors.filter(i=>!used.has(i)&&condition(i)),rand)[0];
 for(let k=0;k<(n<10?1:2);k++){const i=take(i=>d0[i]>=3&&de[i]>=2);if(i!==undefined){items.push(i);used.add(i)}}
 for(let k=0;k<(n<10?1:n<20?2:3);k++){const i=take(i=>d0[i]>=3&&de[i]>=2);if(i!==undefined){traps.push(i);used.add(i)}}
 // Lasers are corridor cuts. They telegraph the exact next-turn hit tiles.
 const lasers=[];
 for(let k=0;k<(n<5?1:n<10?2:n<20?3:4);k++){
 const candidates=shuffle(floors.filter(i=>!used.has(i)&&d0[i]>=3&&de[i]>=2&&!lasers.some(l=>l.cells.includes(i))),rand);
 let selected;
 for(const i of candidates){
 const [x,y]=xy(i,w),orientation=rand()<.5?'h':'v',delta=orientation==='h'?1:w;
 const cells=[i];for(const sign of [-1,1]){for(let a=1;a<=2;a++){const j=i+delta*sign*a,[jx,jy]=xy(j,w);if(j<0||j>=map.length||map[j]==='#'||used.has(j)||Math.abs(jx-x)+Math.abs(jy-y)!==a)break;cells.push(j)}}
 if(cells.length>=2){selected={cells:cells.sort((a,b)=>a-b),orientation,period:n<10?5:4,offset:(n+k*2)% (n<10?5:4)};break}
 }
 if(selected)lasers.push(selected)
 }
 const foes=[];
 for(let k=0;k<(n<10?1:n<20?2:3);k++){
 const i=take(i=>d0[i]>=4&&de[i]>=3&&!lasers.some(l=>l.cells.includes(i))&&foes.every(f=>distances(map,w,h,f.spawn)[i]>=5));
 if(i!==undefined){foes.push({spawn:i,cadence:n<4?4:n<15?3:2,range:n<10?4:n<20?5:6,offset:k,damage:n<20?2:3});used.add(i)}
 }
 // Difficulty ramps without changing the existing map, item, gate or enemy positions.
 const early=n<3,training=n<7,final=n>=25;
 const laserPeriod=early?8:training?6:n<10?5:final?3:4;
 for(const [i,l] of lasers.entries()){l.period=laserPeriod;l.offset=(n+i*2)%laserPeriod;l.damage=training?1:2}
 for(const f of foes){if(early){f.cadence=6;f.range=2;f.damage=1}else if(training){f.cadence=5;f.range=3;f.damage=1}else if(final){f.range=7+(n>=28?1:0)}}
 const objectives=[start,...keys,...gates,exit];let routeLen=0;for(let k=1;k<objectives.length;k++)routeLen+=distances(map,w,h,objectives[k-1])[objectives[k]];
 return {number:n+1,w,h,map:map.join(''),start,exit,keys,gates,items,traps,lasers,foes,seed,turnLimit:Math.max(45,routeLen+(early?48:training?38:final?20:Math.max(24,32-Math.floor(n/2)))),startHp:n<20?MAX_HP:MAX_HP-1,startPotions:training?2:1};
}
export function startGame(stage){return {...(stage.startDecoys?{decoys:stage.startDecoys,decoy:null}:{}),pos:stage.start,turn:0,hp:stage.startHp,potions:stage.startPotions,keyCount:0,keys:0,gates:0,items:emptyMask(stage.items),traps:emptyMask(stage.traps),foes:stage.foes.map(f=>f.spawn),outcome:'playing',events:[]}}
const bit=(i)=>1<<i;
const allMask=(items)=>(1<<items.length)-1;
// Keep numeric legacy states; custom boards may contain up to 119 distinct tiles.
const emptyMask=tiles=>tiles.length>31?0n:0;
const maskBit=(mask,i)=>typeof mask==='bigint'?1n<<BigInt(i):bit(i);
export const laserActive=(laser,turn)=>((turn+laser.offset)%laser.period)===laser.period-1;
export const laserWarning=(laser,turn)=>laserActive(laser,turn+1);
export const monsterMoves=(foe,turn)=>(turn+foe.offset)%foe.cadence===0;
export function tileAt(stage,state,i){
 if(stage.map[i]==='#')return 'wall';
 if(i===stage.exit)return 'exit';
 for(const [name,key] of [['keys','key'],['gates','gate'],['items','potion'],['traps','trap']]){
 const j=stage[name].indexOf(i);if(j>=0&&!(state[name]&maskBit(state[name],j)))return key
 }return 'floor'
}
export const DECOY_TURNS=3,DECOY_RANGE=3;
// Signals can be placed on reachable empty floor or the player’s floor, never across
// a wall/closed gate, on an enemy, or on an uncollected item. Invalid attempts are free.
export function decoyTargets(stage,state){
 if(!stage.startDecoys||!state.decoys||state.decoy||state.outcome!=='playing')return[];
 const blocked=new Set(stage.gates.filter((_,i)=>!(state.gates&bit(i))));
 const d=distances(stage.map,stage.w,stage.h,state.pos,blocked);
 return [...d].map((n,i)=>n>=0&&n<=DECOY_RANGE&&!blocked.has(i)&&tileAt(stage,state,i)==='floor'&&!state.foes.includes(i)?i:-1).filter(i=>i>=0);
}
export function nextAction(stage,state,action){
 if(state.outcome!=='playing')return state;
 const result={...state,foes:[...state.foes],events:[]};
 let destination=state.pos,tile='floor';
 if(action&&typeof action==='object'&&action.type==='decoy'){
  if(!decoyTargets(stage,state).includes(action.tile))return {...state,events:['설치할 수 없는 신호 위치입니다.']};
  result.decoys--;result.decoy={tile:action.tile,remaining:DECOY_TURNS};result.events.push('신호 미끼 설치 · 다음 3턴 동안 센티널 유인 · 설치 턴 소모 없음.');
  return result;
 }
 if(Object.hasOwn(ACTIONS,action)){
 const[x,y]=xy(state.pos,stage.w),[dx,dy]=ACTIONS[action],nx=x+dx,ny=y+dy;
 if(nx<0||nx>=stage.w||ny<0||ny>=stage.h){return {...state,events:['벽으로 막힌 길입니다.']}}
 destination=nkey(nx,ny,stage.w);tile=tileAt(stage,state,destination);
 if(tile==='wall')return {...state,events:['벽으로 막힌 길입니다.']};
 if(tile==='gate'&&state.keyCount===0)return {...state,events:['열쇠를 먼저 획득하세요.']};
 if(tile==='exit'&&state.gates!==allMask(stage.gates))return {...state,events:['모든 잠긴 게이트를 열어야 탈출할 수 있습니다.']};
 }else if(action==='potion'){
 if(!state.potions||state.hp>=MAX_HP)return {...state,events:['지금은 포션을 사용할 수 없습니다.']};
 result.potions--;const gained=Math.min(2,MAX_HP-result.hp);result.hp+=gained;result.events.push('포션으로 에너지 +'+gained+' · 턴 소모 없음.');return result;
 }else if(action!=='wait')return state;
 result.pos=destination;result.turn++;
 if(tile==='key'){result.keys|=bit(stage.keys.indexOf(destination));result.keyCount++;result.events.push('액세스 키 획득!')}
 if(tile==='gate'){result.gates|=bit(stage.gates.indexOf(destination));result.keyCount--;result.events.push('게이트 잠금 해제!')}
 if(tile==='potion'){result.items|=maskBit(result.items,stage.items.indexOf(destination));result.potions++;result.events.push('회복 포션 획득 · 포션 +1 (보관)!')}
 if(tile==='trap'){result.traps|=maskBit(result.traps,stage.traps.indexOf(destination));result.hp--;result.events.push('전기 함정: 에너지 -1.')}
 const beam=Math.max(0,...stage.lasers.filter(l=>laserActive(l,result.turn)&&l.cells.includes(destination)).map(l=>l.damage??2));
 if(beam){result.hp-=beam;result.events.push('레이저 피격: 에너지 -'+beam+'.')}
 const blocked=new Set(stage.gates.filter((_,i)=>!(result.gates&bit(i))));
 // Existing sentinels retain their exact shortest-path chase. Bosses choose deterministic
 // patrol, charge or alternating guard modes; every substep checks walls, gates and collisions.
 // Distances depend only on the target and opened gates, not enemy positions.
 // Reuse within the turn; this is important for densely populated custom boards.
 const paths=new Map(),distanceTo=target=>{if(!paths.has(target))paths.set(target,distances(stage.map,stage.w,stage.h,target,blocked));return paths.get(target)};
 for(let k=0;k<stage.foes.length;k++){
 const foe=stage.foes[k],old=result.foes[k],label=foe.pattern?'보스':'센티널';
 const hit=()=>{result.hp-=foe.damage;result.events.push(label+' 공격: 에너지 -'+foe.damage+'.');result.foes[k]=foe.spawn;};
 if(old===destination){result.hp-=foe.damage;result.events.push(label+' 충돌: 에너지 -'+foe.damage+'.');result.foes[k]=foe.spawn;continue}
 if(!monsterMoves(foe,result.turn))continue;
 const occupied=i=>result.foes.some((p,j)=>j!==k&&p===i);
 const legal=(i,from)=>neighbors(from,stage.w,stage.h).includes(i)&&stage.map[i]!=='#'&&!blocked.has(i)&&!occupied(i);
 if(foe.pattern==='patrol'){
  const idx=foe.route.indexOf(old),candidate=foe.route[(idx+1)%foe.route.length];
  if(legal(candidate,old)){if(candidate===destination)hit();else result.foes[k]=candidate}
  continue;
 }
 const retreat=foe.pattern==='warden'&&Math.floor((result.turn+foe.offset)/foe.cadence)%2===1;
 const distracted=Boolean(result.decoy?.remaining)&&!retreat, target=retreat?foe.spawn:distracted?result.decoy.tile:destination,steps=foe.pattern==='charger'&&!retreat?2:1;
 for(let step=0;step<steps;step++){
  const from=result.foes[k],d=distanceTo(target);
  if(d[from]<1||(!retreat&&!distracted&&d[from]>foe.range))break;
  const candidate=neighbors(from,stage.w,stage.h).find(i=>legal(i,from)&&d[i]===d[from]-1);
  if(candidate===destination){hit();break}
  if(candidate===undefined)break;
  result.foes[k]=candidate;
 }
 }
 if(result.decoy){
  const remaining=result.decoy.remaining-1;result.decoy=remaining>0?{...result.decoy,remaining}:null;
  if(!remaining)result.events.push('신호 종료 · 센티널이 다시 플레이어를 추적합니다.');
 }
 result.hp=Math.max(0,result.hp);
 if(!result.hp){result.outcome='failed';result.events.push('에너지 소진 · 다시 도전하세요.')}
 else if(destination===stage.exit){result.outcome='clear';result.events.push('탈출 성공!')}
 else if(result.turn>=stage.turnLimit){result.outcome='failed';result.events.push('턴 제한 초과 · 다시 도전하세요.')}
 if(!result.events.length)result.events.push(action==='wait'?'한 턴 대기.':'이동.');
 return result;
}
export function readProgress(storage){let legacy={},runs={};try{const raw=JSON.parse(storage?.getItem(LEGACY_KEY)||'{}');if(raw&&typeof raw==='object')for(const[k,v]of Object.entries(raw))if(/^\d+$/.test(k)&&+k<STAGE_COUNT&&Number.isInteger(v)&&v>0)legacy[k]=v}catch{}
 try{const raw=JSON.parse(storage?.getItem(SAVE_KEY)||'{}');if(raw&&typeof raw==='object')for(const[k,v]of Object.entries(raw))if(/^\d+$/.test(k)&&+k<STAGE_COUNT&&v&&Number.isInteger(v.turns)&&v.turns>0&&Number.isInteger(v.hp)&&v.hp>0&&v.hp<=MAX_HP)runs[k]={turns:v.turns,hp:v.hp}}catch{}
 return {legacy,runs}
}
export function unlocked(progress){let n=0;while(n<STAGE_COUNT-1&&(Object.hasOwn(progress.runs,n)||Object.hasOwn(progress.legacy,n)))n++;return n}
// Save only the selected stage: a reload restarts that same stage, never bypasses unlocks.
export function selectedStage(progress,storage){try{const raw=storage?.getItem(STAGE_KEY);if(typeof raw==='string'&&/^\d+$/.test(raw)){const n=Number(raw);if(Number.isSafeInteger(n)&&n>=0&&n<=unlocked(progress))return n}}catch{}return 0}
export function saveSelectedStage(progress,index,storage){if(!Number.isInteger(index)||index<0||index>unlocked(progress))return false;try{storage?.setItem(STAGE_KEY,String(index));return true}catch{return false}}
export function record(progress,index,state,storage){if(state.outcome!=='clear')return false;const old=progress.runs[index];if(old&&(old.turns<state.turn||old.turns===state.turn&&old.hp>=state.hp))return false;progress.runs[index]={turns:state.turn,hp:state.hp};try{storage?.setItem(SAVE_KEY,JSON.stringify(progress.runs))}catch{}return true}
// Seeds validated against the complete turn engine (key/door requirements, damage,
// item use, hazards and movement deadline). See tests/grid-expedition.test.mjs.
export const STAGE_SEEDS=Object.freeze([7919,8730,9541,10352,11163,11974,12785,13596,14407,15218,16029,16840,117654,18462,19273,20084,20895,21706,22517,23328,124142,124953,225767,26572,727404,1528239,329014,29816,130630,431450]);
export const STAGES=Object.freeze(STAGE_SEEDS.map((seed,index)=>generateStage(index,seed)));
