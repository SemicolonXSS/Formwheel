// A deliberately bounded JavaScript subset. Source is parsed as data; never eval,
// Function, imports, DOM/network calls or arbitrary expressions are executed.
import {blank,LIMITS,newBlock,validateProject} from './code-blocks-core.mjs?v=4';
const OPERATORS={'+':'+','-':'-','*':'×','/':'÷','%':'%','**':'^'};
const COMPARE={'==':'==','===':'==','!=':'!=','!==':'!=','>':'>','>=':'>=','<':'<','<=':'<='};
function tokens(src){
 if(typeof src!=='string'||src.length>250000)throw Error('JavaScript 코드 최대 크기는 250KB입니다.');
 const out=[];let i=0,line=1;while(i<src.length){
  const rest=src.slice(i),ws=/^\s+/.exec(rest);if(ws){line+=(ws[0].match(/\n/g)||[]).length;i+=ws[0].length;continue;}
  if(rest.startsWith('//')){const end=rest.indexOf('\n');i+=end<0?rest.length:end;continue;}
  const m=/^(?:"(?:[^"\\\r\n]|\\.)*"|(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+\-]?\d+)?|[A-Za-z_$][\w$]*|===|!==|\?\?|\*\*|\+\+|\-\-|[+\-*/%]=|==|!=|>=|<=|&&|\|\||[{}()[\].,;:=+\-*/%<>!])/.exec(rest);
  if(!m)throw Error(line+'줄: 지원하지 않는 JavaScript 기호입니다.');
  out.push({v:m[0],line});i+=m[0].length;if(out.length>30000)throw Error('코드가 너무 복잡합니다.');
 }out.push({v:'<EOF>',line});return out;
}
export function blocksFromJavaScript(source){
 const ts=tokens(source);let i=0,depth=0,count=0,canonical=false;const p=blank(),varNames=new Set(),listNames=new Set();
 const peek=(n=0)=>ts[i+n]?.v,fail=(msg)=>{throw Error((ts[i]?.line||1)+'줄: '+msg)},take=()=>ts[i++].v;
 const accept=v=>peek()===v?(i++,true):false,expect=v=>{if(!accept(v))fail('"'+v+'" 문법이 필요합니다. (지원하지 않는 표현일 수 있어요.)')};
 const seq=(...vs)=>vs.forEach(expect);
 function str(){if(!peek()?.startsWith('"'))fail('큰따옴표 문자열이 필요합니다.');try{return JSON.parse(take())}catch{fail('올바르지 않은 문자열입니다.');}}
 function prim(){if(peek()?.startsWith('"')){const x=str();return x;}
  let negative=accept('-');const t=peek();if(!/^\d/.test(t||''))fail('숫자 또는 문자열만 지원합니다.');const n=Number((negative?'-':'')+take());if(!Number.isFinite(n))fail('유한한 숫자가 필요합니다.');return n;
 }
 function variable(){if(accept('vars')){expect('[');const n=str();expect(']');return n;}const n=peek();if(!varNames.has(n))fail('정의된 변수 또는 vars["이름"]을 사용하세요.');return take();}
 function list(){if(accept('lists')){expect('[');const n=str();expect(']');if(!listNames.has(n))fail('초기 리스트를 먼저 선언하세요.');return n;}const n=peek();if(!listNames.has(n))fail('초기 리스트를 먼저 선언하세요.');return take();}
 const literalField=x=>{if(typeof x==='number')return String(x);if(x.startsWith('\\@'))fail('역슬래시와 @로 시작하는 문자열은 블록 값으로 표현할 수 없습니다.');if(x.trim()!==''&&Number.isFinite(Number(x)))fail('숫자 모양 문자열은 블록에서 숫자로 처리되어 안전하게 변환할 수 없어요.');return x.startsWith('@')?'\\'+x:x;};
 function atom(){return peek()==='vars'||varNames.has(peek())?'@'+variable():literalField(prim());}
 function comparison(){const left=atom(),op=COMPARE[take()];if(!op)fail('비교 연산자만 지원합니다.');return{left,op,right:atom()};}
 function block(type,fields={},branches={}){if(++count>LIMITS.blocks)fail('블록 최대 '+LIMITS.blocks+'개입니다.');return newBlock(type,fields,branches);}
 function array(){expect('[');const items=[];if(!accept(']')){do{items.push(prim());if(items.length>LIMITS.listItems)fail('리스트 항목 최대 '+LIMITS.listItems+'개입니다.');}while(accept(','));expect(']');}return items;}
 const rawName=()=>{const n=take();if(!/^[A-Za-z_$][\w$]*$/.test(n)||['vars','lists','console','stage','Number','String','Math','performance','initialVars','timer','wait','randomInt','isLoggedIn','getMyNickname','ask','math','sortList','sendSignal','switchScene','stopAll','true','false','null','undefined','constructor','__proto__','prototype'].includes(n))fail('지원하는 변수 이름을 사용하세요.');return n;};
 function define(name,val,isList){if(varNames.has(name)||listNames.has(name))fail('중복 데이터 이름: '+name);if(!canonical){const vals=isList?val:[val];for(const v of vals)if(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v)))fail('숫자 모양 문자열 초기값은 블록에서 숫자가 됩니다.');}
  (isList?listNames:varNames).add(name);
  if(isList)p.lists.push({name,items:val.map(String)});else p.variables.push({name,initial:String(val)});
 }
 function dictionary(isList){expect('{');if(!accept('}')){do{const n=str();expect(':');define(n,isList?array():prim(),isList);}while(accept(','));expect('}');}expect(';');}
 function call(name,args){expect(name);expect('(');const a=[];for(let j=0;j<args;j++){if(j)expect(',');a.push(atom());}expect(')');return a;}
 function index(){expect('[');const v=atom();seq('-','1',']');return v;}
 function body(){expect('{');if(++depth>LIMITS.depth+1)fail('블록 중첩 한도입니다.');const out=[];while(peek()!=='}'){if(peek()==='<EOF>')fail('닫는 중괄호가 필요합니다.');out.push(stmt());}expect('}');depth--;return out;}
 function stmt(){
  if(accept('if')){expect('(');if(peek()==='await'){seq('await','isLoggedIn','(',')',')');const a=body(),b=accept('else')?body():[];return block('ifLoggedIn',{}, {body:a,otherwise:b});}const f=comparison();expect(')');const a=body(),b=accept('else')?body():[];return block('if',f,{body:a,otherwise:b});}
  if(accept('for')){seq('(','let','i','=','0',';','i','<');const v=atom();seq(';','i','++',')');return block('repeat',{value:v},{body:body()});}
  if(accept('while')){expect('(');if(accept('!')){expect('(');const f=comparison();seq(')',')','await','wait','(','25',')',';');return block('until',f);}const always=accept('true'),f=always?{}:comparison();expect(')');const a=body();if(canonical){const last=a.at(-1);if(last?.type!=='wait'||last.fields.value!=='0')fail('while 블록의 자동 대기(await wait(0))가 필요합니다.');a.pop();count--;}return block(always?'forever':'while',f,{body:a});}
  if(accept('console')){expect('.');const method=take();if(method==='log'){expect('(');const value=atom();seq(')',';');return block('print',{value});}if(method==='clear'){seq('(',')',';');return block('clearLog');}fail('console.log / clear만 지원합니다.');}
  if(accept('stage')){expect('.');const method=take(),spec={say:['say','value'],move:['move','value'],turn:['turn','value'],point:['point','value'],size:['size','value'],color:['color','value'],show:['show'],hide:['hide'],position:['position','x','y'],shift:['shift','x','y']}[method];if(!spec)fail('지원하지 않는 stage 기능입니다.');expect('(');const f={};spec.slice(1).forEach((k,j)=>{if(j)expect(',');f[k]=atom();});seq(')',';');return block(spec[0],f);}
  if(accept('await')){const [value]=call('wait',1);expect(';');return block('wait',{value});}
  if(accept('timer')){seq('=','performance','.','now','(',')',';');return block('timer');}
  if(peek()==='sendSignal'||peek()==='switchScene'){const type=peek(),[value]=call(type,1);expect(';');return block(type,{value});}
  if(accept('stopAll')){seq('(',')',';','return',';');return block('stopAll');}
  if(accept('sortList')){expect('(');const n=list();expect(',');const mode=str();seq(')',';');return block('listSort',{list:n,mode});}
  if(peek()==='lists'||listNames.has(peek())){const n=list();if(peek()==='['){const v=index();expect('=');const value=atom();expect(';');return block('listReplace',{list:n,index:v,value});}
   expect('.');const m=take();if(m==='length'){seq('=','0',';');return block('listClear',{list:n});}
   expect('(');if(m==='push'){const value=atom();seq(')',';');return block('listAdd',{list:n,value});}
   if(m==='splice'){const x=atom();seq('-','1',',');if(accept('0')){expect(',');const value=atom();seq(')',';');return block('listInsert',{list:n,index:x,value});}seq('1',')',';');return block('listDelete',{list:n,index:x});}
   if(m==='reverse'){seq(')',';');return block('listReverse',{list:n});}fail('지원하지 않는 리스트 메서드입니다.');
  }
  const n=variable(),operator=take();
  if(operator!=='='){const op=OPERATORS[operator.slice(0,-1)];if(!operator.endsWith('=')||!op||op==='^')fail('지원하지 않는 대입 연산자입니다.');const value=atom();expect(';');return block('change',{name:n,op,value});}
  if(accept('await')){if(accept('getMyNickname')){seq('(',')',';');return block('myNickname',{name:n});}const [value]=call('ask',1);expect(';');return block('ask',{name:n,value});}
  if(peek()==='randomInt'){const [min,max]=call('randomInt',2);expect(';');return block('random',{name:n,min,max});}
  if(accept('math')){expect('(');const op=str();expect(',');const value=atom();seq(')',';');return block('math',{name:n,op,value});}
  if(accept('Math')){seq('.','round','(','performance','.','now','(',')','-','timer',')',';');return block('elapsed',{name:n});}
  if(accept('initialVars')){expect('[');const a=str();seq(']','??','0',';');if(a!==n)fail('초기화 변수 이름이 일치해야 합니다.');return block('resetVar',{name:n});}
  if(accept('stage')){expect('.');const axis=take();expect(';');return block('positionGet',{name:n,axis});}
  if(peek()==='lists'||listNames.has(peek())){const a=list();if(peek()==='['){const x=index();expect(';');return block('listGet',{name:n,list:a,index:x});}expect('.');const method=take();if(method==='length'){expect(';');return block('listLength',{name:n,list:a});}if(method==='join'){expect('(');const separator=atom();seq(')',';');return block('listJoin',{name:n,list:a,separator});}fail('지원하지 않는 리스트 읽기입니다.');}
  if(accept('Number')){expect('(');
   if(accept('await')){seq('isLoggedIn','(',')',')',';');return block('loginStatus',{name:n});}
   if(accept('!')){const value=atom();seq(')',';');return block('not',{name:n,value});}
   if(accept('Boolean')){expect('(');const left=atom();expect(')');const op=take();if(op!=='&&'&&op!=='||')fail('그리고/또는 연산만 지원합니다.');seq('Boolean','(');const right=atom();seq(')',')',';');return block('logic',{name:n,left,right,op:op==='&&'?'그리고':'또는'});}
   const left=atom();if(COMPARE[peek()]){const op=COMPARE[take()],right=atom();seq(')',';');return block('compare',{name:n,left,op,right});}
   const change=accept('??');if(change)expect('0');expect(')');const op=OPERATORS[take()];if(!op)fail('숫자 산술만 지원합니다.');seq('Number','(');const right=atom();seq(')',';');if(change){if(left!=='@'+n||op==='^')fail('변수 계산 좌변이 일치해야 합니다.');return block('change',{name:n,op,value:right});}return block('calculate',{name:n,left,op,right});
  }
  if(accept('String')){expect('(');const left=atom();seq(')','+','String','(');const right=atom();seq(')',';');return block('textJoin',{name:n,left,right});}
  const value=atom();expect(';');return block('set',{name:n,value});
 }
 if(peek()==='const'&&peek(1)==='initialVars'){
  canonical=true;seq('const','initialVars','=');dictionary(false);seq('const','vars','=','Object','.','assign','(','Object','.','create','(','null',')',',','initialVars',')',';','const','lists','=');dictionary(true);seq('let','timer','=','performance','.','now','(',')',';');
  for(const [fn,stack] of [['whenStart','start'],['whenClicked','click'],['whenKeyPressed','key']]){seq('async','function',fn,'(',')');p[stack]=body();}
  const keys=[...source.matchAll(/^\s*\/\/ 키: ([^\r\n]+)$/gm)];if(keys.length>1)fail('키 설정 중복');p.keyCode=keys[0]?.[1]?.trim()||'Space';
  if(peek()!=='<EOF>'){seq('async','function','whenSignalReceived','(',')');p.signal=body();const signals=[...source.matchAll(/^\s*\/\/ 신호: ("(?:[^"\\\n]|\\.)*")\s*$/gm)];if(signals.length!==1)fail('신호 이름 주석이 필요합니다.');p.signalName=JSON.parse(signals[0][1]);}
 }else{
  while(peek()==='let'||peek()==='const'){const declaration=take(),n=rawName();expect('=');const isList=peek()==='[';if(declaration==='const'&&!isList)fail('변수는 let으로 선언하세요.');define(n,isList?array():prim(),isList);expect(';');}
  while(peek()!=='<EOF>')p.start.push(stmt());
 }
 expect('<EOF>');return validateProject(p);
}
