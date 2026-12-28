import {sanitizeNickname} from './code-blocks-account.mjs?v=3';
// Dependency-free, bounded block interpreter. User projects are data; never eval.
export const LIMITS=Object.freeze({blocks:250,depth:8,text:240,steps:10000,wait:30000,runtime:180000,data:64,listItems:500,totalItems:3000,resultText:2000});
const field=(label,value,options)=>({label,value,options});
const vn=(d='점수')=>field('변수',d),ln=(d='목록')=>field('리스트',d),num=(label,d='0')=>field(label,d);
const comparison={left:field('왼쪽','@점수'),op:field('조건','==',['==','!=','>','>=','<','<=']),right:field('오른쪽','1')};
export const KEYS=Object.freeze(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',...'abcdefghijklmnopqrstuvwxyz0123456789']);
export const BLOCKS=Object.freeze({
 sendSignal:{category:'이벤트',label:'신호 보내기',fields:{value:field('신호','시작')}},
 switchScene:{category:'이벤트',label:'장면 전환하기',fields:{value:field('장면 이름','장면 2')}},
 print:{category:'출력',label:'출력하기',fields:{value:field('값','안녕하세요!')}},
 clearLog:{category:'출력',label:'출력 모두 지우기',fields:{}},
 ask:{category:'입력',label:'질문하고 답 저장하기',fields:{name:vn('답'),value:field('질문','이름이 무엇인가요?')}},
 say:{category:'모양',label:'말하기',fields:{value:field('말','안녕!')}},
 clearSpeech:{category:'모양',label:'말풍선 지우기',fields:{}},
 show:{category:'모양',label:'오브젝트 보이기',fields:{}},
 hide:{category:'모양',label:'오브젝트 숨기기',fields:{}},
 color:{category:'모양',label:'색 바꾸기',fields:{value:field('색','#16a085',['#16a085','#4f70d8','#de8843','#c85079','#7950c4','#525c6b'])}},
 size:{category:'모양',label:'크기 정하기(%)',fields:{value:num('크기','100')}},
 move:{category:'움직임',label:'이동하기',fields:{value:num('거리','40')}},
 turn:{category:'움직임',label:'회전하기',fields:{value:num('각도','90')}},
 point:{category:'움직임',label:'방향 정하기',fields:{value:num('각도','0')}},
 position:{category:'움직임',label:'위치 정하기',fields:{x:num('X'),y:num('Y')}},
 shift:{category:'움직임',label:'좌표 변화시키기',fields:{x:num('X','20'),y:num('Y','0')}},
 positionGet:{category:'움직임',label:'좌표·방향 저장',fields:{name:vn('위치'),axis:field('항목','x',['x','y','angle'])}},
 center:{category:'움직임',label:'중앙으로 이동',fields:{}},
 set:{category:'변수',label:'변수 정하기',fields:{name:vn(),value:field('값','0')}},
 change:{category:'변수',label:'변수 계산하기',fields:{name:vn(),op:field('연산','+',['+','-','×','÷','%']),value:field('값','1')}},
 resetVar:{category:'변수',label:'변수 초기값으로 되돌리기',fields:{name:vn()}},
 listAdd:{category:'리스트',label:'리스트에 항목 추가',fields:{list:ln(),value:field('항목','새 항목')}},
 listInsert:{category:'리스트',label:'리스트에 항목 삽입',fields:{list:ln(),index:num('번째','1'),value:field('항목','새 항목')}},
 listReplace:{category:'리스트',label:'리스트 항목 바꾸기',fields:{list:ln(),index:num('번째','1'),value:field('새 값','바뀐 항목')}},
 listDelete:{category:'리스트',label:'리스트 항목 삭제',fields:{list:ln(),index:num('번째','1')}},
 listClear:{category:'리스트',label:'리스트 비우기',fields:{list:ln()}},
 listGet:{category:'리스트',label:'리스트 항목을 변수에 저장',fields:{list:ln(),index:num('번째','1'),name:vn('항목')}},
 listLength:{category:'리스트',label:'리스트 길이 저장',fields:{list:ln(),name:vn('길이')}},
 listContains:{category:'리스트',label:'리스트에 항목이 있는지 저장',fields:{list:ln(),value:field('찾을 항목','새 항목'),name:vn('포함')}},
 listJoin:{category:'리스트',label:'리스트 항목들을 글자로 연결',fields:{list:ln(),separator:field('구분',' '),name:vn('결과')}},
 listSort:{category:'리스트',label:'리스트 정렬하기',fields:{list:ln(),mode:field('정렬','오름차순',['오름차순','내림차순'])}},
 listReverse:{category:'리스트',label:'리스트 순서 뒤집기',fields:{list:ln()}},
 random:{category:'연산',label:'무작위 정수 저장',fields:{name:vn('랜덤'),min:num('최소','1'),max:num('최대','10')}},
 calculate:{category:'연산',label:'두 값 계산해서 저장',fields:{name:vn('결과'),left:num('왼쪽','2'),op:field('연산','+',['+','-','×','÷','%','^']),right:num('오른쪽','3')}},
 math:{category:'연산',label:'수학 함수 결과 저장',fields:{name:vn('결과'),op:field('함수','반올림',['반올림','내림','올림','절댓값','제곱근','sin','cos','tan']),value:num('값','3.5')}},
 compare:{category:'판단',label:'비교 결과 저장(1/0)',fields:{...comparison,name:vn('참거짓')}},
 logic:{category:'판단',label:'그리고 / 또는 결과 저장',fields:{name:vn('참거짓'),left:num('왼쪽','1'),op:field('조건','그리고',['그리고','또는']),right:num('오른쪽','0')}},
 not:{category:'판단',label:'참/거짓 반대로 저장',fields:{name:vn('참거짓'),value:num('값','1')}},
 textJoin:{category:'글자',label:'두 글자 이어 붙이기',fields:{name:vn('글자'),left:field('앞','Form'),right:field('뒤','wheel')}},
 textLength:{category:'글자',label:'글자 수 저장',fields:{name:vn('길이'),value:field('글자','Formwheel')}},
 textGet:{category:'글자',label:'몇 번째 글자 저장',fields:{name:vn('글자'),value:field('글자','Formwheel'),index:num('번째','1')}},
 textContains:{category:'글자',label:'글자 포함 여부 저장',fields:{name:vn('포함'),value:field('글자','Formwheel'),search:field('찾을 글자','Form')}},
 timer:{category:'시간',label:'초시계 초기화',fields:{}},
 elapsed:{category:'시간',label:'지금까지의 시간(ms) 저장',fields:{name:vn('기록')}},
 wait:{category:'시간',label:'기다리기(ms)',fields:{value:num('시간','500')}},
 repeat:{category:'제어',label:'반복하기',fields:{value:num('횟수','3')},branches:['body']},
 if:{category:'제어',label:'만약 / 아니면',fields:{...comparison,right:field('오른쪽','3')},branches:['body','otherwise']},
 until:{category:'제어',label:'조건이 참일 때까지 기다리기',fields:{...comparison,left:field('왼쪽','@클릭')}},
 while:{category:'제어',label:'조건이 참인 동안 반복',fields:{...comparison},branches:['body']},
 forever:{category:'제어',label:'계속 반복하기',fields:{},branches:['body']},
 stopAll:{category:'제어',label:'모든 실행 정지',fields:{}},
 ifLoggedIn:{category:'계정',label:'만일 로그인되어 있다면 / 아니면',fields:{},branches:['body','otherwise']},
 loginStatus:{category:'계정',label:'로그인 여부를 변수에 저장(1/0)',fields:{name:vn('로그인')}},
 myNickname:{category:'계정',label:'내 닉네임을 변수에 저장',fields:{name:vn('닉네임')}}
});
let serial=0;
export function newBlock(type,fields={},branches={}){
 const spec=BLOCKS[type];if(!Object.hasOwn(BLOCKS,type))throw Error('지원하지 않는 블록');
 const b={id:'b-'+Date.now().toString(36)+'-'+(++serial).toString(36),type,fields:{}};
 for(const [name,f] of Object.entries(spec.fields))b.fields[name]=String(fields[name]??f.value);
 for(const branch of spec.branches||[])b[branch]=branches[branch]||[];
 return b;
}
export function blank(){return {version:1,start:[],click:[],key:[],keyCode:'Space',variables:[],lists:[]}}
const simpleId=/^[a-zA-Z0-9_-]{1,80}$/;
const dataName=n=>typeof n==='string'&&n.trim()===n&&n.length>0&&n.length<=40&&!n.startsWith('@')&&!/[\u0000-\u001f]/.test(n);
const literal=v=>v.trim()!==''&&Number.isFinite(Number(v))?Number(v):v;
const valueText=v=>typeof v==='string'&&v.length<=LIMITS.text;
function validateData(input){
 const variables=input.variables??[],lists=input.lists??[];
 if(!Array.isArray(variables)||!Array.isArray(lists)||variables.length>LIMITS.data||lists.length>LIMITS.data)throw Error('변수·리스트는 각각 최대 64개까지 만들 수 있어요.');
 const names=new Set(),data=variables.map(v=>{if(!v||!dataName(v.name)||!valueText(v.initial)||names.has(v.name))throw Error('변수 이름/초기값이 올바르지 않거나 중복됩니다.');names.add(v.name);return{name:v.name,initial:v.initial}});
 names.clear();let total=0;
 const collections=lists.map(l=>{if(!l||!dataName(l.name)||names.has(l.name)||!Array.isArray(l.items)||l.items.length>LIMITS.listItems||l.items.some(v=>!valueText(v))||(total+=l.items.length)>LIMITS.totalItems)throw Error('리스트 이름 또는 항목을 확인하세요.');names.add(l.name);return{name:l.name,items:[...l.items]}});
 return {variables:data,lists:collections};
}
function walkBlocks(project,visit){const walk=a=>a.forEach(b=>{visit(b);for(const k of BLOCKS[b.type].branches||[])walk(b[k]);});for(const k of ['start','click','key','signal'])walk(project[k]||[]);}
export function references(project){const variables=new Set((project.variables||[]).map(v=>v.name)),lists=new Set((project.lists||[]).map(l=>l.name));walkBlocks(project,b=>{for(const [k,v] of Object.entries(b.fields)){if(k==='name'&&dataName(v.trim()))variables.add(v.trim());else if(k==='list'&&dataName(v.trim()))lists.add(v.trim());else if(v.startsWith('@')&&dataName(v.slice(1)))variables.add(v.slice(1));}});return {variables:[...variables],lists:[...lists]};}
export function editData(project,kind,oldName,entry){
 const copy=validateProject(project);if(!['variables','lists'].includes(kind))throw Error('데이터 종류 오류');
 const arr=copy[kind];const idx=oldName===null?-1:arr.findIndex(v=>v.name===oldName);
 if(oldName!==null&&idx<0)throw Error('데이터를 찾을 수 없어요.');
 let used=false;if(oldName!==null)walkBlocks(copy,b=>{for(const [k,v] of Object.entries(b.fields)){const ref=kind==='lists'?k==='list'&&v.trim()===oldName:k==='name'&&v.trim()===oldName||k!=='list'&&v==='@'+oldName;if(ref){used=true;if(entry&&entry.name!==oldName)b.fields[k]=k==='name'||k==='list'?entry.name:'@'+entry.name;}}});
 if(!entry){if(used)throw Error('이 데이터가 블록에 사용 중입니다. 사용 블록을 먼저 삭제하세요.');arr.splice(idx,1);}else if(idx<0)arr.push(entry);else arr[idx]=entry;
 return validateProject(copy);
}
export function updateKey(project,keyCode){const p=validateProject(project);return validateProject({...p,keyCode});}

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
 const keyCode=input.keyCode??'Space';if(!KEYS.includes(keyCode))throw Error('키 이벤트 설정이 올바르지 않아요.');const out={version:1,start:list(input.start,0),click:list(input.click,0),key:list(input.key??[],0),keyCode,...validateData(input)};if(input.signal!==undefined||input.signalName!==undefined){if(!dataName(input.signalName??'시작'))throw Error('신호 이름을 확인하세요.');out.signal=list(input.signal??[],0);out.signalName=input.signalName??'시작';}return out;
}
export function findBlock(project,id){
 function walk(a,stack,parent=null,branch=null){for(let i=0;i<a.length;i++){const b=a[i];if(b.id===id)return{block:b,list:a,index:i,stack,parent,branch};for(const k of BLOCKS[b.type].branches||[]){const r=walk(b[k],stack,b.id,k);if(r)return r;}}return null;}
 return walk(project.start,'start')||walk(project.click,'click')||walk(project.key||[],'key')||walk(project.signal||[],'signal');
}
export function targetList(project,target){
 if(!target||!['start','click','key','signal'].includes(target.stack))throw Error('대상 스크립트 오류');
 if(!target.parent){if(target.stack==='signal'){project.signal??=[];project.signalName??='시작';}return project[target.stack];}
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
export function example(name){return validateProject(exampleRaw(name));}
function exampleRaw(name){
 const b=newBlock;
 if(name==='account')return {version:1,start:[b('ifLoggedIn',{}, {body:[b('myNickname',{name:'닉네임'}),b('textJoin',{name:'인사',left:'안녕하세요, ',right:'@닉네임'}),b('say',{value:'@인사'}),b('print',{value:'@인사'})],otherwise:[b('say',{value:'안녕하세요, 게스트!'}),b('print',{value:'아직 로그인이 되어 있지 않아요.'})]})],click:[]};
 if(name==='shopping')return {version:1,variables:[{name:'장바구니 수',initial:'0'},{name:'첫 번째',initial:''}],lists:[{name:'장바구니',items:['사과','우유']}],start:[b('listAdd',{list:'장바구니',value:'빵'}),b('listLength',{list:'장바구니',name:'장바구니 수'}),b('listGet',{list:'장바구니',index:'1',name:'첫 번째'}),b('print',{value:'@장바구니 수'}),b('print',{value:'@첫 번째'})],click:[]};
 if(name==='keyboard')return {version:1,keyCode:'Space',start:[b('say',{value:'스페이스 키를 눌러 보세요!'})],click:[],key:[b('move',{value:'20'}),b('turn',{value:'30'})]};
 if(name==='ask')return {version:1,variables:[{name:'답',initial:''}],start:[b('ask',{name:'답',value:'좋아하는 색은?'}),b('say',{value:'@답'}),b('print',{value:'@답'})],click:[]};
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
export function createRuntime({clock=()=>performance.now(),delay=defaultDelay,random=Math.random,onUpdate=()=>{},onLog=()=>{},onClear=()=>{},onStatus=()=>{},requestInput=async()=>{throw Error('입력 기능을 사용할 수 없어요.');},onSignal=()=>{},onScene=()=>{},keepAlive=false,initialStage={},readAccount=async()=>({state:'unavailable',nickname:'',nicknameState:'unavailable'})}={}){
 let controller=null,project=null,busyClick=false,busyKey=false,vars=new Map(),lists=new Map(),stage={},timer=0,started=0,steps=0,runToken=0,active=false,accountUsed=false;
 const state=()=>({active,stage:{...stage},variables:Object.fromEntries(vars),lists:Object.fromEntries([...lists].map(([k,v])=>[k,[...v]]))});
 const update=()=>onUpdate(state());
 const guard=(token)=>{if(token!==runToken||controller?.signal.aborted)throw Error('STOP');if(++steps>LIMITS.steps||clock()-started>LIMITS.runtime)throw Error('실행 한도에 도달했어요.');};
 const value=(v)=>v.startsWith('@')?(vars.has(v.slice(1))?vars.get(v.slice(1)):0):v.startsWith('\\@')?v.slice(1):v.trim()!==''&&Number.isFinite(Number(v))?Number(v):v;
 function name(v){v=v.trim();if(!dataName(v))throw Error('변수 이름을 확인하세요.');return v;}
 const store=(n,v)=>{if(typeof v==='number'&&!Number.isFinite(v))throw Error('계산 범위를 벗어났어요.');if(!vars.has(n)&&vars.size>=LIMITS.blocks+LIMITS.data)throw Error('변수 한도에 도달했어요.');vars.set(n,typeof v==='string'?v.slice(0,LIMITS.resultText):v);};
 const getList=n=>{n=name(n);if(!lists.has(n))throw Error('먼저 리스트 만들기에서 '+n+' 리스트를 만들어 주세요.');return lists.get(n);};
 const index=(v,a,insert=false)=>{const n=toNumber(value(v));if(!Number.isInteger(n)||n<1||n>a.length+(insert?1:0))throw Error('리스트 번호는 1부터 현재 항목 수까지예요.');return n-1;};
 const append=(a,v,i=a.length)=>{if(a.length>=LIMITS.listItems||[...lists.values()].reduce((n,l)=>n+l.length,0)>=LIMITS.totalItems)throw Error('리스트 항목 한도에 도달했어요.');a.splice(i,0,typeof v==='string'?v.slice(0,LIMITS.resultText):v);};
 const truth=v=>!(v===0||v===false||v===''||v==='0'||v==='false');
 const compute=(a,op,c)=>{a=toNumber(a);c=toNumber(c);if((op==='÷'||op==='%')&&c===0)throw Error('0으로 나눌 수 없어요.');return ({'+':()=>a+c,'-':()=>a-c,'×':()=>a*c,'÷':()=>a/c,'%':()=>a%c,'^':()=>a**c})[op]();};
 const condition=(f)=>{const a=value(f.left),b=value(f.right),na=Number(a),nb=Number(b),numeric=a!==''&&b!==''&&Number.isFinite(na)&&Number.isFinite(nb);const x=numeric?na:String(a),y=numeric?nb:String(b);switch(f.op){case '==':return x===y;case '!=':return x!==y;case '>':return x>y;case '>=':return x>=y;case '<':return x<y;case '<=':return x<=y;}};
 async function account(nickname,token){accountUsed=true;const data=await readAccount({nickname,signal:controller.signal});guard(token);if(data?.state!=='member'&&data?.state!=='guest')throw Error('로그인 상태를 확인할 수 없어요. 인터넷 연결을 확인해 주세요.');return data;}
 async function pause(ms,token){await delay(clamp(Math.round(toNumber(ms)),0,LIMITS.wait),controller.signal);guard(token);}
 async function execute(list,token){
 for(const b of list){guard(token);onStatus('실행 중 · '+BLOCKS[b.type].label,b.id);const f=b.fields;
 switch(b.type){
 case 'ifLoggedIn':{const a=await account(false,token);await execute(a.state==='member'?b.body:b.otherwise,token);break;}
 case 'loginStatus':{const a=await account(false,token);store(name(f.name),Number(a.state==='member'));break;}
 case 'myNickname':{const a=await account(true,token);if(a.state==='member'&&a.nicknameState==='unavailable')throw Error('내 닉네임을 불러오지 못했어요. 연결을 확인해 주세요.');store(name(f.name),a.state==='guest'?'게스트':sanitizeNickname(a.nickname)||'회원');break;}
 case 'sendSignal':onSignal(String(value(f.value)).slice(0,40));break;
 case 'switchScene':onScene(String(value(f.value)).slice(0,40));break;
 case 'print':onLog(String(value(f.value)).slice(0,LIMITS.resultText));break;
 case 'clearLog':onClear();break;
 case 'ask':{const answer=await requestInput(String(value(f.value)).slice(0,LIMITS.text),controller.signal);guard(token);store(name(f.name),String(answer??''));break;}
 case 'say':stage.speech=String(value(f.value)).slice(0,240);break;case 'clearSpeech':stage.speech='';break;
 case 'move':{const d=toNumber(value(f.value)),a=stage.angle*Math.PI/180;stage.x=clamp(stage.x+d*Math.cos(a),-180,180);stage.y=clamp(stage.y+d*Math.sin(a),-120,120);break;}
 case 'point':stage.angle=((toNumber(value(f.value))%360)+360)%360;break;
 case 'shift':stage.x=clamp(stage.x+toNumber(value(f.x)),-180,180);stage.y=clamp(stage.y+toNumber(value(f.y)),-120,120);break;
 case 'positionGet':store(name(f.name),stage[f.axis]);break;case 'center':stage.x=stage.y=0;break;
 case 'size':stage.size=clamp(toNumber(value(f.value)),20,250);break;
 case 'turn':stage.angle=((stage.angle+toNumber(value(f.value)))%360+360)%360;break;
 case 'position':stage.x=clamp(toNumber(value(f.x)),-180,180);stage.y=clamp(toNumber(value(f.y)),-120,120);break;
 case 'show':stage.visible=true;break;case 'hide':stage.visible=false;break;
 case 'color':stage.color=f.value;break;
 case 'set':store(name(f.name),value(f.value));break;
 case 'resetVar':{const n=name(f.name);store(n,literal(project.variables.find(v=>v.name===n)?.initial??'0'));break;}
 case 'change':{const n=name(f.name);store(n,compute(vars.get(n)??0,f.op,value(f.value)));break;}
 case 'calculate':store(name(f.name),compute(value(f.left),f.op,value(f.right)));break;
 case 'math':{const n=toNumber(value(f.value)),rad=n*Math.PI/180;const v=({'반올림':()=>Math.round(n),'내림':()=>Math.floor(n),'올림':()=>Math.ceil(n),'절댓값':()=>Math.abs(n),'제곱근':()=>Math.sqrt(n),sin:()=>Math.sin(rad),cos:()=>Math.cos(rad),tan:()=>Math.tan(rad)})[f.op]();store(name(f.name),v);break;}
 case 'compare':store(name(f.name),Number(condition(f)));break;
 case 'logic':store(name(f.name),Number(f.op==='그리고'?truth(value(f.left))&&truth(value(f.right)):truth(value(f.left))||truth(value(f.right))));break;
 case 'not':store(name(f.name),Number(!truth(value(f.value))));break;
 case 'textJoin':store(name(f.name),String(value(f.left))+String(value(f.right)));break;
 case 'textLength':store(name(f.name),[...String(value(f.value))].length);break;
 case 'textGet':{const a=[...String(value(f.value))],i=toNumber(value(f.index));store(name(f.name),Number.isInteger(i)&&i>=1?a[i-1]??'':'');break;}
 case 'textContains':store(name(f.name),Number(String(value(f.value)).includes(String(value(f.search)))));break;
 case 'listAdd':append(getList(f.list),value(f.value));break;
 case 'listInsert':{const a=getList(f.list);append(a,value(f.value),index(f.index,a,true));break;}
 case 'listReplace':{const a=getList(f.list);a[index(f.index,a)]=value(f.value);break;}
 case 'listDelete':{const a=getList(f.list);a.splice(index(f.index,a),1);break;}
 case 'listClear':getList(f.list).length=0;break;
 case 'listGet':{const a=getList(f.list);store(name(f.name),a[index(f.index,a)]);break;}
 case 'listLength':store(name(f.name),getList(f.list).length);break;
 case 'listContains':store(name(f.name),Number(getList(f.list).some(v=>String(v)===String(value(f.value)))));break;
 case 'listJoin':store(name(f.name),getList(f.list).join(String(value(f.separator))));break;
 case 'listSort':getList(f.list).sort((a,b)=>(f.mode==='내림차순'?-1:1)*(typeof a==='number'&&typeof b==='number'?a-b:String(a).localeCompare(String(b),'ko',{numeric:true})));break;
 case 'listReverse':getList(f.list).reverse();break;
 case 'random':{const min=Math.ceil(toNumber(value(f.min))),max=Math.floor(toNumber(value(f.max)));if(!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||max<min||max-min>100000000)throw Error('무작위 범위를 확인하세요.');store(name(f.name),min+Math.floor(random()*(max-min+1)));break;}
 case 'timer':timer=clock();break;
 case 'elapsed':store(name(f.name),Math.max(0,Math.round(clock()-timer)));break;
 case 'wait':await pause(value(f.value),token);break;
 case 'repeat':{const n=Math.floor(toNumber(value(f.value)));if(n<0||n>1000)throw Error('반복 횟수는 0~1000이어야 해요.');for(let i=0;i<n;i++){guard(token);await execute(b.body,token);if(i%20===19)await pause(0,token);}break;}
 case 'if':await execute(condition(f)?b.body:b.otherwise,token);break;
 case 'while':case 'forever':while(b.type==='forever'||condition(f)){guard(token);await execute(b.body,token);await pause(0,token);}break;
 case 'stopAll':stop('실행 완료');return;
 case 'until':while(!condition(f)){if(clock()-started>LIMITS.runtime)throw Error('기다리기 시간 한도에 도달했어요.');await delay(25,controller.signal);if(token!==runToken||controller.signal.aborted)throw Error('STOP');}break;
 }
 update();
 }}
 function stop(message='실행 정지'){controller?.abort();runToken++;active=false;busyClick=busyKey=false;update();onStatus(message,null);}
 function failure(e,token){if(token!==runToken||e.message==='STOP')return;stop('오류: '+e.message);}
 async function start(raw){if(active)stop();project=validateProject(raw);controller=new AbortController();const token=++runToken;active=true;busyClick=busyKey=receiveBusy=false;accountUsed=false;vars=new Map(project.variables.map(v=>[v.name,literal(v.initial)]));lists=new Map(project.lists.map(l=>[l.name,l.items.map(literal)]));stage={x:0,y:0,angle:0,size:100,color:'#16a085',speech:'',visible:true,...initialStage};timer=started=clock();steps=0;update();onStatus('실행 시작',null);
 try{await execute(project.start,token);if(token!==runToken)return;if(active&&(keepAlive||project.signal?.length||project.key.length||project.click.length&&stage.visible))onStatus('실행 중 · 이벤트 대기',null);else stop('실행 완료');}catch(e){failure(e,token);}}
 async function click(){if(!active||busyClick||!project?.click.length||!stage.visible)return false;const token=runToken;busyClick=true;try{await execute(project.click,token);if(token===runToken&&active)onStatus('실행 중 · 오브젝트 클릭 대기',null);return true;}catch(e){failure(e,token);return false;}finally{if(token===runToken)busyClick=false;}}
 async function keyPress(key){if(!active||busyKey||!project?.key.length||key!==project.keyCode)return false;const token=runToken;busyKey=true;try{await execute(project.key,token);if(token===runToken&&active)onStatus('실행 중 · 이벤트 대기',null);return true;}catch(e){failure(e,token);return false;}finally{if(token===runToken)busyKey=false;}}
 let receiveBusy=false;async function receive(signal){if(!active||receiveBusy||!project?.signal?.length||signal!==project.signalName)return false;const token=runToken;receiveBusy=true;try{await execute(project.signal,token);return true;}catch(e){failure(e,token);return false;}finally{if(token===runToken)receiveBusy=false;}}
 function clearAccountData(){if(!accountUsed)return false;stop('계정이 변경되어 실행 기록을 지웠어요.');vars=new Map();lists=new Map();stage={x:0,y:0,angle:0,size:100,color:'#16a085',speech:'',visible:true};accountUsed=false;onClear();update();return true;}
 return{start,stop,click,keyPress,receive,state,clearAccountData};
}
// Readable JavaScript learning view, not evaluated by this program.
export function javaScriptView(project){
 const p=validateProject(project),q=JSON.stringify;
 const v=x=>x.startsWith('@')?'vars['+q(x.slice(1))+']':x.startsWith('\\@')?q(x.slice(1)):x.trim()!==''&&Number.isFinite(Number(x))?String(Number(x)):q(x);
 const n=x=>'vars['+q(x.trim())+']';
 function test(f){return v(f.left)+' '+({'==':'===','!=':'!==' }[f.op]||f.op)+' '+v(f.right);}
 function lines(list,depth){const space='  '.repeat(depth),out=[];
 for(const b of list){const f=b.fields;let s='';switch(b.type){
 case 'ifLoggedIn':out.push(space+'if (await isLoggedIn()) {',...lines(b.body,depth+1),space+'} else {',...lines(b.otherwise,depth+1),space+'}');continue;
 case 'loginStatus':s=n(f.name)+' = Number(await isLoggedIn());';break;
 case 'myNickname':s=n(f.name)+' = await getMyNickname();';break;
 case 'sendSignal':s='sendSignal('+v(f.value)+');';break;case 'switchScene':s='switchScene('+v(f.value)+');';break;
 case 'print':s='console.log('+v(f.value)+');';break;case 'clearLog':s='console.clear();';break;case 'ask':s=n(f.name)+' = await ask('+v(f.value)+');';break;case 'clearSpeech':s='stage.say(\"\");';break;case 'point':case 'size':s='stage.'+b.type+'('+v(f.value)+');';break;case 'shift':s='stage.shift('+v(f.x)+', '+v(f.y)+');';break;case 'positionGet':s=n(f.name)+' = stage.'+f.axis+';';break;case 'center':s='stage.position(0, 0);';break;case 'say':s='stage.say('+v(f.value)+');';break;case 'move':s='stage.move('+v(f.value)+');';break;case 'turn':s='stage.turn('+v(f.value)+');';break;case 'position':s='stage.position('+v(f.x)+', '+v(f.y)+');';break;case 'show':case 'hide':s='stage.'+b.type+'();';break;case 'color':s='stage.color('+q(f.value)+');';break;
 case 'set':s=n(f.name)+' = '+v(f.value)+';';break;case 'change':s=n(f.name)+' = Number('+n(f.name)+' ?? 0) '+({'×':'*','÷':'/'}[f.op]||f.op)+' Number('+v(f.value)+');';break;case 'random':s=n(f.name)+' = randomInt('+v(f.min)+', '+v(f.max)+');';break;case 'timer':s='timer = performance.now();';break;case 'elapsed':s=n(f.name)+' = Math.round(performance.now() - timer);';break;case 'wait':s='await wait('+v(f.value)+');';break;
 case 'resetVar':s=n(f.name)+' = initialVars['+q(f.name)+'] ?? 0;';break;
 case 'calculate':s=n(f.name)+' = Number('+v(f.left)+') '+({'×':'*','÷':'/','^':'**'}[f.op]||f.op)+' Number('+v(f.right)+');';break;
 case 'math':s=n(f.name)+' = math('+q(f.op)+', '+v(f.value)+');';break;
 case 'compare':s=n(f.name)+' = Number('+test(f)+');';break;
 case 'logic':s=n(f.name)+' = Number(Boolean('+v(f.left)+') '+(f.op==='그리고'?'&&':'||')+' Boolean('+v(f.right)+'));';break;
 case 'not':s=n(f.name)+' = Number(!'+v(f.value)+');';break;
 case 'textJoin':s=n(f.name)+' = String('+v(f.left)+') + String('+v(f.right)+');';break;
 case 'textLength':s=n(f.name)+' = [...String('+v(f.value)+')].length;';break;
 case 'textGet':s=n(f.name)+' = [...String('+v(f.value)+')]['+v(f.index)+' - 1] ?? "";';break;
 case 'textContains':s=n(f.name)+' = Number(String('+v(f.value)+').includes(String('+v(f.search)+')));';break;
 case 'listAdd':s='lists['+q(f.list)+'].push('+v(f.value)+');';break;
 case 'listInsert':s='lists['+q(f.list)+'].splice('+v(f.index)+' - 1, 0, '+v(f.value)+');';break;
 case 'listReplace':s='lists['+q(f.list)+']['+v(f.index)+' - 1] = '+v(f.value)+';';break;
 case 'listDelete':s='lists['+q(f.list)+'].splice('+v(f.index)+' - 1, 1);';break;
 case 'listClear':s='lists['+q(f.list)+'].length = 0;';break;
 case 'listGet':s=n(f.name)+' = lists['+q(f.list)+']['+v(f.index)+' - 1];';break;
 case 'listLength':s=n(f.name)+' = lists['+q(f.list)+'].length;';break;
 case 'listContains':s=n(f.name)+' = Number(lists['+q(f.list)+'].some(item => String(item) === String('+v(f.value)+')));';break;
 case 'listJoin':s=n(f.name)+' = lists['+q(f.list)+'].join('+v(f.separator)+');';break;
 case 'listSort':s='sortList(lists['+q(f.list)+'], '+q(f.mode)+');';break;
 case 'listReverse':s='lists['+q(f.list)+'].reverse();';break;
 case 'while':case 'forever':out.push(space+'while ('+(b.type==='forever'?'true':test(f))+') {',...lines(b.body,depth+1),space+'  await wait(0);',space+'}');continue;
 case 'stopAll':s='stopAll(); return;';break;
 case 'repeat':out.push(space+'for (let i = 0; i < '+v(f.value)+'; i++) {',...lines(b.body,depth+1),space+'}');continue;
 case 'if':out.push(space+'if ('+test(f)+') {',...lines(b.body,depth+1),space+'} else {',...lines(b.otherwise,depth+1),space+'}');continue;
 case 'until':s='while (!('+test(f)+')) await wait(25);';break;
 }out.push(space+s);}return out;}
 return ['// 학습용 JavaScript 표현 (stage, wait, randomInt, ask, math, sortList, isLoggedIn, getMyNickname 등 보조 기능 필요)','const initialVars = '+q(Object.fromEntries(p.variables.map(v=>[v.name,literal(v.initial)])))+';','const vars = Object.assign(Object.create(null), initialVars);','const lists = '+q(Object.fromEntries(p.lists.map(l=>[l.name,l.items.map(literal)])))+';','let timer = performance.now();','async function whenStart() {',...lines(p.start,1),'}','async function whenClicked() {',...lines(p.click,1),'}','// 키: '+p.keyCode,'async function whenKeyPressed() {',...lines(p.key,1),'}',...(p.signal?['// 신호: '+q(p.signalName),'async function whenSignalReceived() {',...lines(p.signal,1),'}']:[])].join('\n');
}
