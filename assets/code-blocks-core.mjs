// Dependency-free, bounded block interpreter. User projects are data; never eval.
export const LIMITS=Object.freeze({blocks:250,depth:8,text:240,steps:10000,wait:30000,runtime:180000});
const field=(label,value,options)=>({label,value,options});
export const BLOCKS=Object.freeze({
 print:{category:'출력',label:'출력하기',fields:{value:field('값','안녕하세요!')}},
 say:{category:'무대',label:'말하기',fields:{value:field('말','안녕!')}},
 move:{category:'무대',label:'이동하기',fields:{value:field('거리','40')}},
 turn:{category:'무대',label:'회전하기',fields:{value:field('각도','90')}},
 position:{category:'무대',label:'위치 정하기',fields:{x:field('X','0'),y:field('Y','0')}},
 show:{category:'무대',label:'오브젝트 보이기',fields:{}},
 hide:{category:'무대',label:'오브젝트 숨기기',fields:{}},
 color:{category:'무대',label:'색 바꾸기',fields:{value:field('색','#16a085',['#16a085','#4f70d8','#de8843','#c85079','#7950c4','#525c6b'])}},
 set:{category:'변수',label:'변수 정하기',fields:{name:field('변수','점수'),value:field('값','0')}},
 change:{category:'변수',label:'변수 계산하기',fields:{name:field('변수','점수'),op:field('연산','+',['+','-','×','÷','%']),value:field('값','1')}},
 random:{category:'변수',label:'무작위 정수 저장',fields:{name:field('변수','랜덤'),min:field('최소','1'),max:field('최대','10')}},
 timer:{category:'시간',label:'초시계 초기화',fields:{}},
 elapsed:{category:'시간',label:'지금까지의 시간(ms) 저장',fields:{name:field('변수','기록')}},
 wait:{category:'시간',label:'기다리기(ms)',fields:{value:field('시간','500')}},
 repeat:{category:'제어',label:'반복하기',fields:{value:field('횟수','3')},branches:['body']},
 if:{category:'제어',label:'만약 / 아니면',fields:{left:field('왼쪽','@점수'),op:field('조건','==',['==','!=','>','>=','<','<=']),right:field('오른쪽','3')},branches:['body','otherwise']},
 until:{category:'제어',label:'조건이 참일 때까지 기다리기',fields:{left:field('왼쪽','@클릭'),op:field('조건','==',['==','!=','>','>=','<','<=']),right:field('오른쪽','1')}}
});
let serial=0;
export function newBlock(type,fields={},branches={}){
 const spec=BLOCKS[type];if(!spec)throw Error('지원하지 않는 블록');
 const b={id:'b-'+Date.now().toString(36)+'-'+(++serial).toString(36),type,fields:{}};
 for(const [name,f] of Object.entries(spec.fields))b.fields[name]=String(fields[name]??f.value);
 for(const branch of spec.branches||[])b[branch]=branches[branch]||[];
 return b;
}
export function blank(){return {version:1,start:[],click:[]}}
const simpleId=/^[a-zA-Z0-9_-]{1,80}$/;
export function validateProject(input){
 if(!input||input.version!==1||!Array.isArray(input.start)||!Array.isArray(input.click))throw Error('프로젝트 형식이 올바르지 않습니다.');
 const ids=new Set();let count=0;
 function list(a,depth){if(!Array.isArray(a)||depth>LIMITS.depth||a.length>LIMITS.blocks)throw Error('블록 구조가 너무 깊거나 큽니다.');
 return a.map(b=>{
 const spec=b&&Object.hasOwn(BLOCKS,b.type)&&BLOCKS[b.type];if(!spec||!simpleId.test(b.id)||ids.has(b.id)||++count>LIMITS.blocks)throw Error('유효하지 않은 블록입니다. 최대 '+LIMITS.blocks+'개까지 가능해요.');
 ids.add(b.id);const out={id:b.id,type:b.type,fields:{}};
 for(const [name,f] of Object.entries(spec.fields)){const v=b.fields?.[name];if(typeof v!=='string'||v.length>LIMITS.text||f.options&&!f.options.includes(v))throw Error('블록 입력값이 올바르지 않습니다.');out.fields[name]=v;}
 for(const branch of spec.branches||[])out[branch]=list(b[branch],depth+1);return out;
 });}
 return {version:1,start:list(input.start,0),click:list(input.click,0)};
}
export function findBlock(project,id){
 function walk(a,stack,parent=null,branch=null){for(let i=0;i<a.length;i++){const b=a[i];if(b.id===id)return{block:b,list:a,index:i,stack,parent,branch};for(const k of BLOCKS[b.type].branches||[]){const r=walk(b[k],stack,b.id,k);if(r)return r;}}return null;}
 return walk(project.start,'start')||walk(project.click,'click');
}
export function targetList(project,target){
 if(!target||!['start','click'].includes(target.stack))throw Error('대상 스크립트 오류');
 if(!target.parent)return project[target.stack];
 const p=findBlock(project,target.parent);if(!p||p.stack!==target.stack||!BLOCKS[p.block.type].branches?.includes(target.branch))throw Error('대상 블록 오류');
 return p.block[target.branch];
}
// Copy-on-write edits protect original if drag targets itself or import exceeds limits.
export function insertBlock(project,target,block,moveId=null){
 const copy=validateProject(project);let moving=block;
 const dest=targetList(copy,target);let index=Math.max(0,Math.min(dest.length,Number.isInteger(target.index)?target.index:dest.length));
 if(moveId){const old=findBlock(copy,moveId);if(!old)throw Error('블록을 찾을 수 없습니다.');
 if(target.parent){const visit=(b)=>b.id===target.parent||(BLOCKS[b.type].branches||[]).some(k=>b[k].some(visit));if(visit(old.block))throw Error('자기 자신 안으로 이동할 수 없어요.');}
 if(old.list===dest&&old.index<index)index--;moving=old.list.splice(old.index,1)[0];}
 dest.splice(index,0,moving);return validateProject(copy);
}
export function deleteBlock(project,id){const copy=validateProject(project),r=findBlock(copy,id);if(r)r.list.splice(r.index,1);return copy;}
export function patchBlock(project,id,name,value){const copy=validateProject(project),r=findBlock(copy,id);if(!r||!Object.hasOwn(BLOCKS[r.block.type].fields,name))throw Error('블록 값 오류');r.block.fields[name]=String(value).slice(0,LIMITS.text);return validateProject(copy);}
export function example(name){
 const b=newBlock;
 if(name==='reflex')return {version:1,start:[
 b('hide'),b('set',{name:'총합',value:'0'}),b('set',{name:'최고',value:'999999'}),
 b('repeat',{value:'5'},{body:[
 b('set',{name:'클릭',value:'0'}),b('random',{name:'대기',min:'1000',max:'3500'}),b('wait',{value:'@대기'}),b('timer'),b('show'),b('until',{left:'@클릭',op:'==',right:'1'}),b('hide'),b('print',{value:'@기록'}),b('change',{name:'총합',op:'+',value:'@기록'}),b('if',{left:'@기록',op:'<',right:'@최고'},{body:[b('set',{name:'최고',value:'@기록'})],otherwise:[]}),b('wait',{value:'500'})
 ]}),b('set',{name:'평균',value:'@총합'}),b('change',{name:'평균',op:'÷',value:'5'}),b('print',{value:'평균(ms)'}),b('print',{value:'@평균'}),b('print',{value:'최고(ms)'}),b('print',{value:'@최고'})
 ],click:[b('elapsed',{name:'기록'}),b('set',{name:'클릭',value:'1'}),b('hide')]};
 if(name==='move')return {version:1,start:[b('position'),b('repeat',{value:'4'},{body:[b('move',{value:'80'}),b('wait',{value:'200'}),b('turn',{value:'90'})]}),b('say',{value:'사각형 완성!'})],click:[]};
 if(name==='count')return{version:1,start:[b('set',{name:'점수',value:'0'}),b('say',{value:'클릭해 보세요!'})],click:[b('change',{name:'점수',value:'1'}),b('say',{value:'@점수'}),b('print',{value:'@점수'})]};
 return {version:1,start:[b('say',{value:'안녕하세요!'}),b('repeat',{value:'3'},{body:[b('print',{value:'Hello, Formwheel!'}),b('wait',{value:'250'})]})],click:[]};
}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const toNumber=v=>{const n=Number(v);if(!Number.isFinite(n))throw Error('숫자 입력값을 확인하세요.');return n;};
const defaultDelay=(ms,signal)=>new Promise((resolve,reject)=>{if(signal.aborted)return reject(Error('STOP'));const end=()=>{clearTimeout(t);signal.removeEventListener('abort',end);reject(Error('STOP'))};const t=setTimeout(()=>{signal.removeEventListener('abort',end);resolve()},ms);signal.addEventListener('abort',end,{once:true});});
export function createRuntime({clock=()=>performance.now(),delay=defaultDelay,random=Math.random,onUpdate=()=>{},onLog=()=>{},onStatus=()=>{}}={}){
 let controller=null,project=null,busyClick=false,vars=new Map(),stage={},timer=0,started=0,steps=0,runToken=0,active=false;
 const state=()=>({active,stage:{...stage},variables:Object.fromEntries(vars)});
 const update=()=>onUpdate(state());
 const guard=(token)=>{if(token!==runToken||controller?.signal.aborted)throw Error('STOP');if(++steps>LIMITS.steps||clock()-started>LIMITS.runtime)throw Error('실행 한도에 도달했어요.');};
 const value=(v)=>v.startsWith('@')?(vars.has(v.slice(1))?vars.get(v.slice(1)):0):v.startsWith('\\@')?v.slice(1):v.trim()!==''&&Number.isFinite(Number(v))?Number(v):v;
 function name(v){v=v.trim();if(!v||v.length>40||v.startsWith('@'))throw Error('변수 이름을 확인하세요.');return v;}
 const condition=(f)=>{const a=value(f.left),b=value(f.right),na=Number(a),nb=Number(b),numeric=a!==''&&b!==''&&Number.isFinite(na)&&Number.isFinite(nb);const x=numeric?na:String(a),y=numeric?nb:String(b);switch(f.op){case '==':return x===y;case '!=':return x!==y;case '>':return x>y;case '>=':return x>=y;case '<':return x<y;case '<=':return x<=y;}};
 async function pause(ms,token){await delay(clamp(Math.round(toNumber(ms)),0,LIMITS.wait),controller.signal);guard(token);}
 async function execute(list,token){
 for(const b of list){guard(token);onStatus('실행 중 · '+BLOCKS[b.type].label,b.id);const f=b.fields;
 switch(b.type){
 case 'print':onLog(String(value(f.value)));break;
 case 'say':stage.speech=String(value(f.value)).slice(0,240);break;
 case 'move':{const d=toNumber(value(f.value)),a=stage.angle*Math.PI/180;stage.x=clamp(stage.x+d*Math.cos(a),-180,180);stage.y=clamp(stage.y+d*Math.sin(a),-120,120);break;}
 case 'turn':stage.angle=((stage.angle+toNumber(value(f.value)))%360+360)%360;break;
 case 'position':stage.x=clamp(toNumber(value(f.x)),-180,180);stage.y=clamp(toNumber(value(f.y)),-120,120);break;
 case 'show':stage.visible=true;break;case 'hide':stage.visible=false;break;
 case 'color':stage.color=f.value;break;
 case 'set':vars.set(name(f.name),value(f.value));break;
 case 'change':{const n=name(f.name),a=toNumber(vars.get(n)??0),c=toNumber(value(f.value));if((f.op==='÷'||f.op==='%')&&c===0)throw Error('0으로 나눌 수 없어요.');const v=({'+':()=>a+c,'-':()=>a-c,'×':()=>a*c,'÷':()=>a/c,'%':()=>a%c})[f.op]();if(!Number.isFinite(v))throw Error('계산 범위를 벗어났어요.');vars.set(n,v);break;}
 case 'random':{const min=Math.ceil(toNumber(value(f.min))),max=Math.floor(toNumber(value(f.max)));if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||max<min||max-min>100000000)throw Error('무작위 범위를 확인하세요.');vars.set(name(f.name),min+Math.floor(random()*(max-min+1)));break;}
 case 'timer':timer=clock();break;
 case 'elapsed':vars.set(name(f.name),Math.max(0,Math.round(clock()-timer)));break;
 case 'wait':await pause(value(f.value),token);break;
 case 'repeat':{const n=Math.floor(toNumber(value(f.value)));if(n<0||n>1000)throw Error('반복 횟수는 0~1000이어야 해요.');for(let i=0;i<n;i++){guard(token);await execute(b.body,token);if(i%20===19)await pause(0,token);}break;}
 case 'if':await execute(condition(f)?b.body:b.otherwise,token);break;
 case 'until':while(!condition(f)){if(clock()-started>LIMITS.runtime)throw Error('기다리기 시간 한도에 도달했어요.');await delay(25,controller.signal);if(token!==runToken||controller.signal.aborted)throw Error('STOP');}break;
 }
 update();
 }}
 function stop(message='실행 정지'){controller?.abort();runToken++;active=false;busyClick=false;update();onStatus(message,null);}
 function failure(e,token){if(token!==runToken||e.message==='STOP')return;stop('오류: '+e.message);}
 async function start(raw){if(active)stop();project=validateProject(raw);controller=new AbortController();const token=++runToken;active=true;busyClick=false;vars=new Map();stage={x:0,y:0,angle:0,color:'#16a085',speech:'',visible:true};timer=started=clock();steps=0;update();onStatus('실행 시작',null);
 try{await execute(project.start,token);if(token!==runToken)return;if(project.click.length&&active&&stage.visible)onStatus('실행 중 · 오브젝트 클릭 대기',null);else stop('실행 완료');}catch(e){failure(e,token);}}
 async function click(){if(!active||busyClick||!project?.click.length||!stage.visible)return false;const token=runToken;busyClick=true;try{await execute(project.click,token);if(token===runToken&&active)onStatus('실행 중 · 오브젝트 클릭 대기',null);return true;}catch(e){failure(e,token);return false;}finally{if(token===runToken)busyClick=false;}}
 return{start,stop,click,state};
}
// Readable JavaScript learning view, not evaluated by this program.
export function javaScriptView(project){
 const p=validateProject(project),q=JSON.stringify;
 const v=x=>x.startsWith('@')?'vars['+q(x.slice(1))+']':x.startsWith('\\@')?q(x.slice(1)):x.trim()!==''&&Number.isFinite(Number(x))?String(Number(x)):q(x);
 const n=x=>'vars['+q(x.trim())+']';
 function test(f){return v(f.left)+' '+({'==':'===','!=':'!==' }[f.op]||f.op)+' '+v(f.right);}
 function lines(list,depth){const space='  '.repeat(depth),out=[];
 for(const b of list){const f=b.fields;let s='';switch(b.type){
 case 'print':s='console.log('+v(f.value)+');';break;case 'say':s='stage.say('+v(f.value)+');';break;case 'move':s='stage.move('+v(f.value)+');';break;case 'turn':s='stage.turn('+v(f.value)+');';break;case 'position':s='stage.position('+v(f.x)+', '+v(f.y)+');';break;case 'show':case 'hide':s='stage.'+b.type+'();';break;case 'color':s='stage.color('+q(f.value)+');';break;
 case 'set':s=n(f.name)+' = '+v(f.value)+';';break;case 'change':s=n(f.name)+' = Number('+n(f.name)+' ?? 0) '+({'×':'*','÷':'/'}[f.op]||f.op)+' Number('+v(f.value)+');';break;case 'random':s=n(f.name)+' = randomInt('+v(f.min)+', '+v(f.max)+');';break;case 'timer':s='timer = performance.now();';break;case 'elapsed':s=n(f.name)+' = Math.round(performance.now() - timer);';break;case 'wait':s='await wait('+v(f.value)+');';break;
 case 'repeat':out.push(space+'for (let i = 0; i < '+v(f.value)+'; i++) {',...lines(b.body,depth+1),space+'}');continue;
 case 'if':out.push(space+'if ('+test(f)+') {',...lines(b.body,depth+1),space+'} else {',...lines(b.otherwise,depth+1),space+'}');continue;
 case 'until':s='while (!('+test(f)+')) await wait(25);';break;
 }out.push(space+s);}return out;}
 return ['// 학습용 JavaScript 표현 (stage, wait, randomInt 보조 기능 필요)','const vars = Object.create(null);','let timer = performance.now();','async function whenStart() {',...lines(p.start,1),'}','async function whenClicked() {',...lines(p.click,1),'}'].join('\n');
}
