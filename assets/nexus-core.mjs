export const categories = [
 {id:'rhythm',name:'리듬',icon:'♫',color:'#b9a2ff',projects:[['Polyrhythm','./polyrhythm.html','polyrhythm'],['Afterbeat','./afterbeat.html','afterbeat']]},
 {id:'reaction',name:'반응',icon:'⚡',color:'#f4d67a',projects:[['Reflex','../Formwheel_Reflex/','reflex']]},
 {id:'logic',name:'지능',icon:'◇',color:'#60d7ff',projects:[['Sudoku','./sudoku.html','sudoku'],['Optical Chaos','./optical-chaos-v4.html','optical-chaos-v4']]},
 {id:'combat',name:'전투',icon:'✦',color:'#ff9f9f',projects:[['PVP','../Formwheel_PVP/','pvp']]},
 {id:'explore',name:'탐험',icon:'⌖',color:'#8bdcb9',projects:[['Escape','./escape.html','escape']]},
 {id:'production',name:'생산',icon:'⚙',color:'#ffc58c',projects:[['RULETORY','../Formwheel_Ruletory/','ruletory']]},
 {id:'tech',name:'기술',icon:'⌘',color:'#8daaff',projects:[['Code','./code.html','code']]},
 {id:'knowledge',name:'지식',icon:'✎',color:'#e5b2f5',projects:[['Edu','./edu.html','edu']]}
];
export const recipes=[['rhythm','reaction','초가속 코어'],['logic','tech','양자 코어'],['combat','explore','개척 코어'],['production','knowledge','문명 코어']];
export const KEY='fw:nexus:local:v1';
const bounded=(v,max=1000)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
const list=v=>Array.isArray(v)?v:[];
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
export function records(storage){
 const raw=k=>{try{return storage.getItem(k)}catch{return null}};
 const json=k=>{try{return JSON.parse(raw(k))}catch{return null}};
 const num=k=>bounded(Number(raw(k)),1000000);
 const reflex=list(json('fw_reflex_solo_history_v1')).filter(r=>r&&[3,5,10].includes(r.rounds)&&Number.isFinite(r.avg)&&r.avg>=1&&r.avg<=5000&&r.success===r.rounds);
 const best=reflex.length?Math.min(...reflex.map(r=>r.avg)):Infinity;
 const sudoku=object(json('formwheel-sudoku-v1'));
 const factory=object(json('ruletory-v1'));
 const code=new Set(list(json('fw-code-language-solved-v1')).filter(v=>typeof v==='string'&&/^[a-z0-9+#-]+:\d+$/i.test(v)));
 const edu=Object.values(object(json('fw-edu-math-beta-01')?.solved)).filter(v=>v===true).length;
 const escapeKeys=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(/^escape\.best\.(?:(?:op|void|classroom)\.)?\d+$/.test(k))escapeKeys.push(k)}}catch{}
 const clear=list(json('fw-optical-progress-v1')).filter(n=>Number.isInteger(n)&&n>=0&&n<1000);
 const factoryOre=bounded(factory.r?.ore,10000);
 const boards=Array.isArray(factory.cells)&&factory.cells.length===108?factory.cells:[];
 const built=boards.some(c=>c?.type==='miner')&&boards.some(c=>c?.type==='storage');
 const afterbeat=Object.values(object(json('formwheel.afterbeat.records.v2'))).filter(r=>r&&Number.isFinite(r.score)&&r.score>0&&Number.isFinite(r.accuracy)&&r.accuracy>=50&&r.accuracy<=100).length;
 return {
  rhythm:Math.min(25,Math.floor(num('fw-polyrhythm-best')/10))+Math.min(25,afterbeat),
  reaction:best===Infinity?0:1+[600,450,350,300,250,200].filter(t=>best<=t).length,
  logic:Math.min(50,new Set(clear).size)+(sudoku.finished===true&&sudoku.hintUsed===false&&Array.isArray(sudoku.values)&&Array.isArray(sudoku.solution)&&sudoku.values.length===81&&sudoku.values.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=9&&n===sudoku.solution[i])?5:0),
  combat:Math.min(4,num('formwheel-pvp-rush-tier-v1'))*5,
  explore:Math.min(40,Math.max(0,...escapeKeys.map(k=>num(k)))),
  production:built?Math.min(50,Math.floor(factoryOre/5)):0,
  tech:Math.min(100,code.size),
  knowledge:Math.min(100,Math.floor(edu/5))
 };
}
export function state(raw){
 const v=object(raw), earned={},fusion={};
 for(const c of categories) earned[c.id]=bounded(v.earned?.[c.id],100);
 for(let i=0;i<recipes.length;i++) {
  const [a,b]=recipes[i];fusion[i]=Math.min(bounded(v.fusion?.[i]),Math.floor(Math.min(earned[a],earned[b])/3));
 }
 return {earned,fusion};
}
export function sync(s,metrics){
 const next=state(s);
 for(const {id} of categories) next.earned[id]=Math.max(next.earned[id],bounded(metrics[id],100));
 return next;
}
export function balance(s,id){
 return s.earned[id]-recipes.reduce((n,r,i)=>n+(r.slice(0,2).includes(id)?3*s.fusion[i]:0),0);
}
export function fuse(s,index){
 const next=state(s),r=recipes[index];if(!r||!Number.isInteger(index)||balance(next,r[0])<3||balance(next,r[1])<3)return null;
 next.fusion[index]++;return next;
}
export function summary(s){
 const total=Object.values(s.earned).reduce((a,b)=>a+b,0),cores=Object.values(s.fusion).reduce((a,b)=>a+b,0);
 const xp=total*10+cores*20;
 return {xp,level:1+Math.floor(xp/100),total,cores,regions:categories.filter(c=>s.earned[c.id]>=3).length};
}
export function rankSignal(data,now=Date.now()){
 const day=Math.floor((now+9*3600000)/86400000);
 if(data?.schema!==2||!Number.isFinite(data.updatedAt)||data.updatedAt>now+60000||now-data.updatedAt>3600000||data.league?.day!==day||![2,3,4].includes(data.league?.model))return null;
 const rows=categories.flatMap(c=>c.projects.map(([name,href,key])=>{
  const row=data.league.projects?.[key],points=row?.points?.weekUsers;
  const decimalMax=Math.round((18+4*Math.log2(Number.MAX_SAFE_INTEGER/40))*100)/100;
  const valid=[6,10,14,18].includes(points)||(data.league.model===3&&Number.isSafeInteger(points)&&points>18&&points<=18+Math.floor(4*Math.log2(Number.MAX_SAFE_INTEGER/50)))||
   (data.league.model===4&&Number.isFinite(points)&&points>18&&points<=decimalMax&&Math.round(points*100)/100===points);
  return {name,href,key,category:c.id,qualified:row?.activityQualified===true,weekPoints:valid?points:null};
 }));
 return {rows,progress:categories.filter(c=>rows.some(r=>r.category===c.id&&r.qualified)).length,updatedAt:data.updatedAt};
}
