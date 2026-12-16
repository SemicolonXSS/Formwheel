/* FW 0.6 runtime. Browser and Node share the same parser and execution limits. */
(function(root){
'use strict';
function run(source,{input=()=>null,trace=null,maxSteps=20000,maxOutput=1048576}={}){
 const text=String(source).replace(/\r\n?/g,'\n');
 const main=text.match(/(?:main\s*\(\s*\)\s*int|int\s+main\s*\(\s*\))\s*\{/);
 if(!main)throw Error('main() int 또는 int main() 형식이 필요합니다.');
 const start=main.index+main[0].length,tokens=[];let line=text.slice(0,start).split('\n').length,atLine=line,buf='',paren=0,literal=false;
 const push=()=>{if(buf.trim())tokens.push({text:buf.trim(),line:atLine});buf='';};
 for(let i=start;i<text.length;i++){
  const c=text[i];if(!buf.trim()&&!/\s/.test(c))atLine=line;
  if(literal){buf+=c;if(c===']')literal=false;if(c==='\n')line++;continue;}
  if(c==='['){literal=true;buf+=c;continue;}
  if(c==='/'&&text[i+1]==='/'){while(i<text.length&&text[i]!=='\n')i++;line++;buf+=' ';continue;}
  if(c==='(')paren++;if(c===')'){paren--;if(paren<0)throw Error('괄호 오류 ('+line+'행)');}
  if(!paren&&(c==='{'||c==='}')){push();tokens.push({text:c,line});continue;}
  buf+=c;if(c===';'&&!paren)push();if(c==='\n')line++;
 }
 push();if(paren||literal)throw Error('닫히지 않은 괄호 또는 출력 문자열');
 let pos=0;
 function block(){const nodes=[];while(pos<tokens.length){const t=tokens[pos++];if(t.text==='}')return nodes;if(t.text==='{')throw Error('예상하지 못한 중괄호 ('+t.line+'행)');
  let m=t.text.match(/^if\s*\(([\s\S]+)\)$/);
  if(m){const branches=[{condition:m[1],body:braced(t.line)}];while(tokens[pos]?.text.startsWith('else')){const next=tokens[pos++];const alt=next.text.match(/^else\s+if\s*\(([\s\S]+)\)$/);if(next.text!=='else'&&!alt)throw Error('else 문법 오류 ('+next.line+'행)');branches.push({condition:alt?alt[1]:null,body:braced(next.line)});if(!alt)break;}nodes.push({...t,kind:'if',branches});continue;}
  m=t.text.match(/^while\s*\(\s*int\s+([A-Za-z_]\w*)\s*=\s*([\s\S]+?)\s*,\s*(<=|>=|==|!=|<|>)\s*([\s\S]+?)\s*,\s*([A-Za-z_]\w*)\s*(\+\+|--)\s*\)$/);
  if(m){if(m[1]!==m[5])throw Error('반복 변수 불일치');nodes.push({...t,kind:'while',name:m[1],initial:m[2],condition:m[1]+m[3]+'('+m[4]+')',increment:m[6]==='++'?1:-1,body:braced(t.line)});continue;}
  if(!t.text.endsWith(';'))throw Error('문장 끝에 세미콜론(;)이 필요합니다 ('+t.line+'행)');nodes.push({...t,kind:'statement'});
 }throw Error('닫는 중괄호가 필요합니다.');}
 function braced(n){if(tokens[pos++]?.text!=='{')throw Error('중괄호가 필요합니다 ('+n+'행)');return block();}
 const program=block();if(pos!==tokens.length)throw Error('main 뒤에 예상하지 못한 문장이 있습니다.');
 const vars=Object.create(null);let printed='',steps=0;const EXIT=Symbol('exit');
 const finite=x=>{if(!Number.isFinite(x))throw Error('숫자 범위를 벗어난 계산입니다.');return x;};
 function expr(raw){const parts=raw.match(/\d+(?:\.\d+)?|[A-Za-z_]\w*|===|!==|==|!=|<=|>=|&&|\|\||[+*\/%()!<>-]/g)||[];if(parts.join('')!==raw.replace(/\s+/g,''))throw Error('지원하지 않는 표현식: '+raw);let i=0;
  function primary(on){const t=parts[i++];if(t==='('){const v=or(on);if(parts[i++]!==')')throw Error('괄호 오류');return v;}if(t==='-'||t==='+'||t==='!'){const v=primary(on);return !on?0:t==='-'?-v:t==='+'?v:Number(!v);}if(/^\d/.test(t||''))return on?finite(Number(t)):0;if(t==='true'||t==='false')return on?Number(t==='true'):0;if(/^[A-Za-z_]\w*$/.test(t||'')){if(!on)return 0;if(Object.hasOwn(vars,t))return vars[t];throw Error('정의되지 않은 변수: '+t);}throw Error('표현식 오류: '+raw);}
  function mult(on){let v=primary(on);while(['*','/','%'].includes(parts[i])){const op=parts[i++],b=primary(on);if(on){if((op==='/'||op==='%')&&b===0)throw Error('0으로 나눌 수 없습니다.');v=finite(op==='*'?v*b:op==='/'?Math.trunc(v/b):v%b);}}return v;}
  function add(on){let v=mult(on);while(['+','-'].includes(parts[i])){const op=parts[i++],b=mult(on);if(on)v=finite(op==='+'?v+b:v-b);}return v;}
  function relational(on){let v=add(on);while(['<','>','<=','>='].includes(parts[i])){const op=parts[i++],b=add(on);if(on)v=Number(op==='<'?v<b:op==='>'?v>b:op==='<='?v<=b:v>=b);}return v;}
  function equal(on){let v=relational(on);while(['==','!=','===','!=='].includes(parts[i])){const op=parts[i++],b=relational(on);if(on)v=Number(op==='=='||op==='==='?v===b:v!==b);}return v;}
  function and(on){let v=equal(on);while(parts[i]==='&&'){i++;const b=equal(on&&!!v);if(on)v=Number(!!v&&!!b);}return v;}
  function or(on){let v=and(on);while(parts[i]==='||'){i++;const b=and(on&&!v);if(on)v=Number(!!v||!!b);}return v;}
  const value=or(true);if(i!==parts.length)throw Error('표현식 오류: '+raw);return finite(value);
 }
 function tick(n){if(++steps>maxSteps)throw Error('반복 실행 제한('+maxSteps+'단계)을 초과했습니다.');if(trace)trace({line:n.line,vars:{...vars},printed:printed.slice(0,4000)});}
 function append(value){if(printed.length+value.length>maxOutput)throw Error('출력 크기 제한을 초과했습니다.');printed+=value;}
 function execute(nodes){for(const n of nodes){tick(n);
  if(n.kind==='if'){for(const branch of n.branches)if(branch.condition===null||expr(branch.condition)){execute(branch.body);break;}continue;}
  if(n.kind==='while'){vars[n.name]=expr(n.initial);while(expr(n.condition)){tick(n);execute(n.body);vars[n.name]=finite(vars[n.name]+n.increment);}continue;}
  const s=n.text.slice(0,-1).trim();let m;
  if(/^end\s+\d+$/.test(s))throw EXIT;
  if((m=s.match(/^(?:int\s+)?([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/))){vars[m[1]]=expr(m[2]);continue;}
  if((m=s.match(/^int\s+([A-Za-z_]\w*)$/))){vars[m[1]]=0;continue;}
  if((m=s.match(/^ask\s*\(\s*([A-Za-z_]\w*)\s*\)$/))){if(!Object.hasOwn(vars,m[1]))throw Error('선언되지 않은 입력 변수');const answer=input(m[1]);if(answer===null||answer===undefined)throw Error('입력이 취소되었습니다.');if(!/^-?\d+$/.test(String(answer).trim()))throw Error('정수를 입력하세요.');vars[m[1]]=finite(Number(answer));continue;}
  if((m=s.match(/^\[([^\]]*)\]([\s\S]*)$/))){append(m[1]);for(const part of m[2].split(',').map(x=>x.trim()).filter(Boolean))append(part==='\\n'?'\n':String(expr(part)));continue;}
  if(s==='\\n'){append('\n');continue;}throw Error('지원하지 않는 FW 문장 ('+n.line+'행): '+s);
 }}
 try{execute(program);}catch(e){if(e!==EXIT)throw e;}
 if(trace)trace({line:null,vars:{...vars},printed:printed.slice(0,4000)});return {output:printed,vars:{...vars},steps};
}
const api=Object.freeze({run});if(typeof module==='object'&&module.exports)module.exports=api;else root.FormwheelFw=api;
})(typeof window==='object'?window:globalThis);
