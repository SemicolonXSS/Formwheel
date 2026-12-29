// GRID · SIGNAL DECOY — handcrafted maps, separate from campaign/boss/editor data.
import {MAX_HP} from './grid-expedition.mjs?v=20261229-grid-free-layout';
import {buildCustom} from './grid-lab.mjs?v=20261229-grid-free-layout';
export const DECOY_SAVE_KEY='fw-grid-decoy-runs-v1',DECOY_STAGE_KEY='fw-grid-decoy-stage-v1';
const spec=[
 ['01 · 유인 훈련','빈 통로로 신호를 보내고 반대편 길로 빠져나가세요.',1,4,0,25,[
 '#########','#S......#','#.#.###.#','#...M...#','#.#####.#','#..K....#','#.#.###.#','#....G.E#','#########']],
 ['02 · 잠긴 회랑','열쇠를 획득한 뒤 움직이는 센티널과 레이저 사이의 빈틈을 노리세요.',1,4,1,31,[
 '#########','#S.....K#','#.#.#.#.#','#..M#...#','###.L.#.#','#...#...#','#.#.###.#','#....G.E#','#########']],
 ['03 · 교차 신호','두 센티널을 동시에 다른 쪽으로 유인할 수 있습니다.',2,3,1,38,[
 '###########','#S..#.....#','#.#.#.###.#','#...M....K#','###.#.#.#.#','#...#L#...#','#.#...#.M.#','#...#.....#','#.###.#.#.#','#P....G..E#','###########']],
 ['04 · 좁은 비상구','차단된 통로와 레이저의 다음 발사 예고를 먼저 확인하세요.',2,3,1,46,[
 '###########','#S.....K..#','#.###.#.#.#','#...M#...##','###.#.##..#','#...V.....#','#.###.#.#.#','#..M..#...#','#.#.###.#.#','#...G...PE#','###########']],
 ['05 · 이중 잠금','두 열쇠와 두 게이트를 모두 처리하고 마지막 신호까지 아껴야 합니다.',2,4,0,58,[
 '###########','#S..#...K.#','#.#.#.###.#','#...M.....#','#.#.###.#.#','#...L...#.#','###.#.#.#.#','#K..#M..V.#','#.###.#.#.#','#P..G...GE#','###########']],
 ['06 · 신호 붕괴','세 센티널과 세 레이저가 있는 최종 구역. 신호가 끝나는 순간까지 계산하세요.',3,5,2,90,[
 '#############','#S........K.#','#.##.##.###.#','#...M.......#','#.#.###.#.#.#','#...L...#...#','###.#.V.#.#.#','#...#....M..#','#.#.#.#.###.#','#K....#..L..#','#.#.###.#M#.#','#P...G....GE#','#############']]
];
export const DECOY_STAGES=Object.freeze(spec.map(([name,description,startDecoys,startHp,startPotions,turnLimit,rows],i)=>{
 const stage=buildCustom({schema:1,rows,turnLimit,startHp,startPotions});
 // Faster pursuit in later puzzles, always deterministic cadence and phase.
 for(const [k,foe] of stage.foes.entries()){foe.cadence=i===5?4:i<2?2:2+(k%2);foe.range=i<2?4:7;foe.damage=i<2||i===5?2:3;foe.offset=k%foe.cadence;}
 for(const [k,l] of stage.lasers.entries()){l.period=i<3||i===5?5:4;l.offset=k%l.period;l.damage=2;}
 return Object.freeze({name,description,stage:Object.freeze({...stage,number:i+1,startDecoys})})
}));
const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function readDecoyRuns(storage){const runs={};try{const raw=JSON.parse(storage?.getItem(DECOY_SAVE_KEY)||'{}');for(const[k,v]of Object.entries(raw||{})){const n=Number(k);if(String(n)===k&&bounded(n,0,DECOY_STAGES.length-1)&&v&&bounded(v.turns,1,DECOY_STAGES[n].stage.turnLimit)&&bounded(v.hp,1,MAX_HP))runs[k]={turns:v.turns,hp:v.hp}}}catch{}return runs}
export function recordDecoy(runs,index,state,storage){
 if(state.outcome!=='clear'||!bounded(index,0,DECOY_STAGES.length-1)||!bounded(state.turn,1,DECOY_STAGES[index].stage.turnLimit)||!bounded(state.hp,1,MAX_HP))return false;
 const old=runs[index];if(old&&(old.turns<state.turn||old.turns===state.turn&&old.hp>=state.hp))return false;
 runs[index]={turns:state.turn,hp:state.hp};try{storage?.setItem(DECOY_SAVE_KEY,JSON.stringify(runs))}catch{}return true;
}
export function selectedDecoy(storage){try{const raw=storage?.getItem(DECOY_STAGE_KEY);if(typeof raw==='string'&&/^\d+$/.test(raw)&&bounded(Number(raw),0,DECOY_STAGES.length-1))return Number(raw)}catch{}return 0}
export function saveSelectedDecoy(storage,index){if(!bounded(index,0,DECOY_STAGES.length-1))return false;try{storage?.setItem(DECOY_STAGE_KEY,String(index));return true}catch{return false}}
