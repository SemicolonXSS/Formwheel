// Local, opt-in ecosystem handoffs. Never used as achievements or ranking input.
import {KEY as NEXUS_KEY,state,summary} from '../assets/nexus-core.mjs';

export const KEY='fw:interlink:session:v1';
export const groups=['EDU','CREATE','PLAY','CONNECT','LAB','SYSTEM'];
export const projects=Object.freeze({
 edu:{group:'EDU',name:'EDU',path:'edu.html'},
 loop:{group:'CREATE',name:'LOOP',path:'loop.html'},
 poly:{group:'PLAY',name:'Polyrhythm',path:'polyrhythm.html'},
 sudoku:{group:'PLAY',name:'Sudoku',path:'sudoku.html'},
 pixel:{group:'CONNECT',name:'PIXEL WAR',path:'pixel-war.html'},
 lab:{group:'LAB',name:'SECOL LAB',path:'secol-lab.html'},
 nexus:{group:'SYSTEM',name:'NEXUS',path:'nexus.html'}
});
// Each pair has a concrete activity in each direction, not an automatic score conversion.
const pair=(id,title,a,taskA,b,taskB)=>({id,title,steps:[{project:a,task:taskA},{project:b,task:taskB}]});
export const routes=[
 pair('edu-create','박자와 패턴','edu','분수와 비율을 복습하고 반복 규칙을 기록하세요.','loop','기본 LOOP 16스텝에 반복 규칙을 배치하고 저장하세요.'),
 pair('edu-play','논리 실전','edu','논리·문제 풀이 개념을 복습하고 생각한 풀이를 기록하세요.','sudoku','후보 숫자를 좁히는 규칙을 적용해 퍼즐을 연습하세요.'),
 pair('edu-connect','좌표로 공동 창작','edu','좌표와 규칙을 복습하고 만들 도형을 계획하세요.','pixel','좌표를 활용해 공동 캔버스에 도형을 표현하세요.'),
 pair('edu-lab','실험 결과 분석','edu','평균·비율·경우의 수를 복습하고 비교 방법을 정하세요.','lab','랜덤 실험의 발견 횟수를 확인하고 관찰을 기록하세요.'),
 pair('edu-system','학습에서 성장으로','edu','문제를 풀고 학습 기록을 저장하세요.','nexus','기록 새로고침으로 기존 학습 에너지를 확인하세요.'),
 pair('create-play','만든 리듬으로 연습','loop','기본 LOOP에서 짧은 리듬을 만들고 저장하세요. BPM과 스텝 수를 전달할 수 있어요.','poly','만든 리듬의 반복감을 떠올리며 플레이하고 차이를 기록하세요.'),
 pair('create-connect','소리와 색의 패턴','loop','반복 리듬을 만들고 어떤 색 패턴으로 표현할지 적어 보세요.','pixel','반복되는 색이나 도형을 공동 캔버스에 배치하세요.'),
 pair('create-lab','창작 아이디어 실험','loop','편곡을 만들고 새로 실험할 아이디어를 기록하세요.','lab','새로운 현상을 발견하고 다음 창작 아이디어를 생각하세요.'),
 pair('create-system','창작 세션 정리','loop','기본 LOOP를 저장하고 의도한 BPM과 작업 내용을 기록하세요.','nexus','전달된 창작 기록을 확인하고 다음 활동을 선택하세요.'),
 pair('play-connect','개인 퍼즐에서 공동 패턴으로','sudoku','퍼즐에서 사용한 배열 규칙을 기록하세요.','pixel','배열 규칙을 색 패턴으로 표현하고 다른 작품을 관찰하세요.'),
 pair('play-lab','플레이와 관찰','poly','리듬을 플레이하고 최고 기록과 관찰을 확인하세요.','lab','새로운 실험을 진행하고 플레이와 실험의 차이를 기록하세요.'),
 pair('play-system','플레이에서 성장으로','poly','리듬 게임에 도전하고 최고 기록을 확인하세요.','nexus','기록 새로고침으로 리듬 에너지를 확인하세요.'),
 pair('connect-lab','공동 창작에서 실험으로','pixel','공동 캔버스에서 발견한 색 패턴을 기록하세요.','lab','랜덤 실험의 현상을 관찰하고 다른 표현 아이디어를 생각하세요.'),
 pair('connect-system','협력 활동 돌아보기','pixel','공동 캔버스에서 진행한 작업을 간단히 기록하세요.','nexus','전달받은 활동 메모를 확인하고 다음 목표를 정하세요.'),
 pair('lab-system','실험 기록 정리','lab','새로운 현상을 실험하고 발견 횟수를 확인하세요.','nexus','전달된 실험 기록을 확인하고 다음 탐험을 계획하세요.')
];
const byId=new Map(routes.map(r=>[r.id,r]));
export const getRoute=id=>byId.get(id)||null;
export function steps(route,reverse=false){return reverse?[...route.steps].reverse():route.steps}
export function routesFor(group){return routes.filter(r=>r.steps.some(s=>projects[s.project].group===group))}
const fields={
 edu:{solved:['정답 처리된 문제 수',100000]},
 loop:{bpm:['저장한 기본 LOOP BPM',240],steps:['활성 기본 스텝 수',16]},
 poly:{best:['최고 점수',1000000]},
 sudoku:{finished:['저장 퍼즐 완료',1]},
 pixel:{},
 lab:{runs:['실험 횟수',1000000],seen:['발견한 현상 수',7]},
 nexus:{total:['누적 NEXUS 에너지',800],level:['NEXUS 레벨',1000]}
};
const validInt=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function cleanMetrics(project,input){
 const out={};for(const [k,[,max]] of Object.entries(fields[project]))if(validInt(input?.[k],max))out[k]=input[k];return out;
}
export function metricsFor(project,storage){
 const raw=k=>{try{return storage.getItem(k)}catch{return null}};
 const json=k=>{try{return JSON.parse(raw(k))}catch{return null}};
 let result={};
 switch(project){
  case 'edu':{const s=json('fw-edu-math-beta-01')?.solved;if(s&&typeof s==='object'&&!Array.isArray(s))result.solved=Object.values(s).filter(v=>v===true).length;break}
  case 'loop':{const s=json('formwheel-loop-v2');if(Array.isArray(s?.enabled)&&s.enabled.length===16&&s.enabled.every(v=>typeof v==='boolean')){result.steps=s.enabled.filter(Boolean).length;if(Number.isInteger(s.bpm)&&s.bpm>=40)result.bpm=s.bpm}break}
  case 'poly':{const value=raw('fw-polyrhythm-best');if(value!==null&&/^\d+$/.test(value))result.best=Number(value);break}
  case 'sudoku':{const s=json('formwheel-sudoku-v1');if(typeof s?.finished==='boolean'&&Array.isArray(s.values)&&s.values.length===81)result.finished=Number(s.finished&&Array.isArray(s.solution)&&s.solution.length===81&&s.values.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=9&&v===s.solution[i]));break}
  case 'lab':{const s=json('fw-secol-lab-v1');if(s&&Array.isArray(s.seen)){result.runs=s.runs;result.seen=new Set(s.seen.filter(v=>Number.isInteger(v)&&v>=0&&v<7)).size}break}
  case 'nexus':{const s=json(NEXUS_KEY);if(s&&typeof s.earned==='object'){const t=summary(state(s));result={total:t.total,level:t.level}}break}
 }
 return own(fields,project)?cleanMetrics(project,result):{};
}
export function metricLabels(project,metrics){
 if(!own(fields,project))return [];
 return Object.entries(cleanMetrics(project,metrics)).map(([k,v])=>fields[project][k][0]+': '+(k==='finished'?(v?'예':'아니요'):v));
}
export function decode(data){
 if(!data||data.version!==1||typeof data.reverse!=='boolean'||!validInt(data.step,2)||!Array.isArray(data.entries)||data.entries.length!==data.step)return null;
 const route=getRoute(data.route);if(!route)return null;
 const ordered=steps(route,data.reverse);
 const entries=[];
 for(let i=0;i<data.step;i++){
  const e=data.entries[i],project=ordered[i].project;
  if(!e||e.project!==project||typeof e.note!=='string'||e.note.length>280)return null;
  entries.push({project,note:e.note,metrics:cleanMetrics(project,e.metrics)});
 }
 return {version:1,route:route.id,reverse:data.reverse,step:data.step,entries};
}
export function begin(routeId,group){
 const r=getRoute(routeId);if(!r||!r.steps.some(s=>projects[s.project].group===group))return null;
 return {version:1,route:r.id,reverse:projects[r.steps[1].project].group===group,step:0,entries:[]};
}
export function advance(data,project,note,storage){
 const s=decode(data);
 if(!s||s.step===2||steps(getRoute(s.route),s.reverse)[s.step].project!==project||typeof note!=='string'||note.length>280)return null;
 return {...s,step:s.step+1,entries:[...s.entries,{project,note:note.trim(),metrics:metricsFor(project,storage)}]};
}
export function read(storage){try{return decode(JSON.parse(storage.getItem(KEY)))}catch{return null}}
export function write(storage,data){
 try{if(data===null)storage.removeItem(KEY);else{const safe=decode(data);if(!safe)return false;storage.setItem(KEY,JSON.stringify(safe))}return true}catch{return false}
}
