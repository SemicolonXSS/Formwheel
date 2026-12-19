/* Formwheel EDU Ecosystem – local, explicit learning handoffs. */
(function(root){
'use strict';
const KEY='fw-edu-ecosystem-session-v1';
const MAX=3000;
const routes={
 edu:['EDU','./edu.html#edu-ecosystem','학습 · 분석 · 복습',''],
 code:['Code','./code.html','코드 작성과 실습','edu_c_output'],
 typing:['Typing Lab','./typing.html','내 코드 반복 입력','edu_c_vars'],
 ctf:['CTF','./CTF.html','기존 가상 보안 학습과 개념 복습',''],
 atom:['Atom','./atom.html#atom-study','원소 관찰과 비교','hs_i1_periodic'],
 optical:['Optical Chaos','./optical-chaos.html','빛의 반사와 굴절 관찰','s2_light'],
 random:['Random Lab','./random-lab.html','확률과 실험 결과 분석','m2_probability'],
 reflex:['Reflex','https://semicolonxss.github.io/Formwheel_Reflex/','반응시간 측정 후 직접 기록','m1_average'],
 rhythm:['Polyrhythm','./polyrhythm.html','박자와 반복 주기','m1_proportion'],
 afterbeat:['Afterbeat','./afterbeat.html','박자와 패턴','s2_wave'],
 sudoku:['Sudoku','./sudoku.html','논리적 추론과 풀이 돌아보기','m2_probability']
};
const edges=[
 ['edu','code','개념 → 실습'],['code','typing','코드 전달'],['typing','edu','연습 결과 → 복습'],
 ['edu','ctf','기존 가상 보안 학습 ↔ 개념 복습'],['edu','atom','원소 개념 ↔ 관찰'],
 ['edu','optical','빛의 개념 ↔ 퍼즐'],['edu','random','확률 ↔ 실험'],
 ['edu','reflex','통계 ↔ 직접 측정'],['edu','rhythm','비율 ↔ 리듬'],['edu','afterbeat','파동 ↔ 리듬'],
 ['edu','sudoku','논리 ↔ 풀이'],['atom','code','원소 정보 프로그램 아이디어'],['random','code','확률 실험 프로그램 아이디어'],['reflex','code','평균 계산 프로그램 아이디어'],['rhythm','code','반복 주기 프로그램 아이디어']
];
const langs=['c','cpp','java','python','html','fw'];
function analyze(code,lang){
 if(typeof code!=='string'||!langs.includes(lang))return [];
 // Heuristic only; never evaluate the submitted program.
 const clean=code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,' ');
 const out=[];const add=(id,title)=>{if(!out.some(x=>x.id===id))out.push({id,title})};
 const match=(re,id,title)=>{if(re.test(clean))add(id,title)};
 if(lang==='c'){
 match(/\bprintf\s*\(/,'edu_c_output','표준 출력');
 match(/\b(?:int|float|double|char|long)\s+\w+/,'edu_c_vars','변수와 자료형');
 match(/\bscanf\s*\(/,'edu_c_input','표준 입력');
 match(/(?:\w|\)|\])\s*(?:&(?![&=])|\|(?![|=])|\^)\s*(?:\w|\()/,'edu_c_bits','비트 연산');
 match(/<<|>>|~\s*\w/,'edu_c_shift','시프트와 NOT');
 match(/\b(?:if|else|switch)\b/,'edu_c_cond','조건문');
 match(/\b(?:for|while|do)\b/,'edu_c_loops','반복문');
 match(/\w+\s*\[/,'edu_c_arrays','배열과 문자열');
 match(/\b(?:int|char|void|float|double)\s+\w+\s*\([^)]*\)/,'edu_c_function','함수');
 match(/\b(?:malloc|calloc|realloc|free)\s*\(/,'edu_c_allocation','동적 메모리');
 }else if(lang==='python'){
 add('edu_py_start','Python 시작과 변수');match(/\b(?:if|elif|else|for|while)\b/,'edu_py_flow','조건과 반복');
 }else if(lang==='java'||lang==='cpp'){
 const p=lang==='java'?'edu_java_':'edu_cpp_';add(p+'start',lang==='java'?'Java 시작':'C++ 시작');
 match(/\b(?:int|double|float|char|boolean|bool|String)\s+\w+/,p+'types','자료형');
 match(/\b(?:if|else|for|while|switch)\b/,p+'flow','조건과 반복');
 match(/\bclass\s+\w+/,p+(lang==='java'?'objects':'classes'),'클래스와 객체');
 }else if(lang==='html'&&/<[a-z][\s\S]*?>/i.test(code))add('edu_web_html','HTML 구조');
 return out;
}
function validPacket(p){return !!p&&typeof p.code==='string'&&p.code.length<=MAX&&!!p.code.trim()&&langs.includes(p.lang)&&Number.isFinite(p.created)&&Date.now()-p.created<86400000&&p.created<=Date.now()+60000}
function read(){try{const p=JSON.parse(sessionStorage.getItem(KEY)||'null');return validPacket(p)?p:null}catch{return null}}
function write(p){try{sessionStorage.setItem(KEY,JSON.stringify(p));return true}catch{return false}}
function forget(){try{sessionStorage.removeItem(KEY)}catch{}}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function link(label,url){const n=el('a',label,'fwe-pill');n.href=url;return n}
function button(label,fn){const n=el('button',label,'fwe-pill');n.type='button';n.addEventListener('click',fn);return n}
function status(){const n=el('p','','fwe-status');n.setAttribute('role','status');return n}
function section(title){const n=el('section',undefined,'fwe-panel');n.append(el('h2',title));return n}
function lesson(id,title){return link(title,'./edu.html?topic='+encodeURIComponent(id))}
function addStyle(){const s=el('style');s.textContent='.fwe-panel{box-sizing:border-box;margin:16px 0;padding:16px;border:1px solid #55a99b;border-radius:16px;background:#14b8a60b;color:inherit;max-width:100%;overflow-wrap:anywhere}.fwe-panel h2{font-size:1.15rem;margin:0 0 10px}#edu-ecosystem>summary{cursor:pointer;font-weight:700;font-size:1.15rem;box-sizing:border-box;min-height:44px;padding:10px 0}#edu-ecosystem>summary:focus-visible{outline:2px solid #0d9488;outline-offset:3px;border-radius:4px}.fwe-panel p{margin:8px 0}.fwe-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.fwe-pill{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 12px;border:1px solid #55a99b;border-radius:11px;color:inherit;background:#14b8a615;text-decoration:none;font:inherit;cursor:pointer;max-width:100%;box-sizing:border-box}.fwe-pill:hover,.fwe-pill:focus-visible{outline:2px solid #0d9488;outline-offset:2px}.fwe-map{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;align-items:stretch}.fwe-map .fwe-pill{width:100%;min-height:58px;text-align:center}.fwe-map [aria-pressed=true]{background:#0f766e;color:white}.fwe-map-center{grid-column:1/-1;justify-self:center;width:min(100%,230px)!important}.fwe-graph-lines{display:none}@media(min-width:650px){.fwe-map{position:relative;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(3,90px);gap:20px 14px}.fwe-map .fwe-pill{grid-column:var(--fwe-x);grid-row:var(--fwe-y);z-index:1;align-self:center;background:var(--card,#f0fdfa);color:#173d36}.fwe-map .fwe-pill[aria-pressed=true]{background:#0f766e;color:white}.fwe-graph-lines{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}}.fwe-panel textarea,.fwe-panel input,.fwe-panel select{box-sizing:border-box;max-width:100%;font:inherit;padding:8px}.fwe-panel pre{max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere;max-height:170px;overflow:auto;padding:10px;border:1px solid #55a99b;border-radius:8px}.fwe-panel label{display:block;margin:8px 0}.fwe-panel ul{padding-left:1.4em}.fwe-panel details{margin:10px 0}.fwe-status{min-height:1.2em}@media(max-width:480px){.fwe-map{grid-template-columns:repeat(2,minmax(0,1fr))}.fwe-panel{padding:12px}}';document.head.append(s)}
function mountEdu(){
 const panel=el('details',undefined,'fwe-panel home-only');panel.id='edu-ecosystem';
 const summary=el('summary','EDU ECOSYSTEM · 학습 연결 지도');panel.append(summary);
 panel.append(el('p','프로젝트를 선택하면 연결된 학습 경로와 다음 실습을 확인할 수 있어요.'));
 const map=el('div',undefined,'fwe-map'),detail=el('div'),buttons={};
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 400 300');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');svg.classList.add('fwe-graph-lines');
 const spots={edu:[2,2],code:[1,1],typing:[2,1],ctf:[3,1],atom:[4,1],optical:[4,2],random:[4,3],reflex:[3,3],rhythm:[2,3],afterbeat:[1,3],sudoku:[1,2]};
 for(const [a,b] of edges){const line=document.createElementNS(svg.namespaceURI,'line');const [x,y]=spots[a], [u,v]=spots[b];for(const [k,z] of Object.entries({x1:x*100-50,y1:y*100-50,x2:u*100-50,y2:v*100-50}))line.setAttribute(k,z);line.setAttribute('stroke',a==='edu'||b==='edu'?'#0d9488':'#8b5cf6');line.setAttribute('stroke-width','1.5');line.setAttribute('stroke-dasharray',a==='edu'||b==='edu'?'4 3':'2 4');svg.append(line)}map.append(svg);
 function select(id){
  Object.entries(buttons).forEach(([k,b])=>b.setAttribute('aria-pressed',String(k===id)));
  const r=routes[id];detail.replaceChildren(el('h3',r[0]+' · '+r[2]));
  const actions=el('div',undefined,'fwe-row');if(id!=='edu')actions.append(link(r[0]+' 열기',r[1]));if(r[3]&&id!=='sudoku')actions.append(lesson(r[3],'관련 EDU 단원'));if(id==='ctf')actions.append(link('EDU 보안 개념','./edu.html?subject=cyber'));detail.append(actions);
  const list=el('ul');for(const [a,b,t] of edges.filter(([a,b])=>a===id||b===id)){const item=el('li',routes[a][0]+' → '+routes[b][0]+' · '+t+' ');const other=a===id?b:a;if(other!=='edu')item.append(link(routes[other][0],routes[other][1]));list.append(item)}detail.append(list);
 }
 for(const id of Object.keys(routes)){const b=button(routes[id][0],()=>select(id));if(id==='edu')b.classList.add('fwe-map-center');b.style.setProperty('--fwe-x',spots[id][0]);b.style.setProperty('--fwe-y',spots[id][1]);buttons[id]=b;map.append(b)}
 panel.append(map,el('p','Code → Typing Lab → EDU → Code · 프로젝트를 눌러 해당 연결의 목적을 확인하세요.'),detail);select('edu');
 const p=read();if(p){
  const review=el('div');review.append(el('h3','내 코드 · 분석 및 복습'),el('p',p.lang.toUpperCase()+' · '+p.code.length+'자 · 문법 패턴 기반 추천 (실행·정답 검증 아님)'));
  const preview=el('details');preview.append(el('summary','전달한 코드 보기'),el('pre',p.code));review.append(preview);
  if(p.result)review.append(el('p','Typing Lab 결과: '+p.result.cpm+'타/분 · 정확도 '+p.result.accuracy+'% · 반복 '+p.result.rounds+'회'+(p.result.mismatches?' · 현재 입력 불일치 '+p.result.mismatches+'자':'')));
  const findings=analyze(p.code,p.lang),row=el('div',undefined,'fwe-row');for(const x of findings)row.append(lesson(x.id,x.title+' 복습'));
  if(!findings.length)row.append(el('p','자동 추천 단원이 없어요. EDU의 코딩 과목에서 직접 선택하세요.'));
  review.append(row,link('Typing Lab에서 반복','./typing.html?ecosystem=code'),button('전달 기록 지우기',()=>{forget();review.remove()}));panel.append(review);
 }
 const obs=el('details');obs.append(el('summary','실험·게임 결과 직접 기록 및 분석'),el('p','자동 수집되지 않는 게임 결과는 직접 입력하세요. 예: Reflex의 반응시간(ms), 실험 횟수 또는 점수.'));
 const source=el('select');for(const id of ['atom','optical','random','reflex','rhythm','afterbeat','sudoku']){const o=el('option',routes[id][0]);o.value=id;source.append(o)}
 const label=el('label','실험 프로젝트 ');label.append(source);
 const values=el('input');values.placeholder='예: 240, 265, 251';values.maxLength=400;const vlabel=el('label','측정값 (같은 단위, 쉼표 구분) ');vlabel.append(values);const output=status();
 obs.append(label,vlabel,button('평균과 범위 계산',()=>{const parts=values.value.split(',').map(x=>x.trim());const ns=parts.map(Number);output.replaceChildren();if(!parts.length||parts.some(x=>!x)||ns.some(x=>!Number.isFinite(x)||Math.abs(x)>1e12)){output.textContent='쉼표로 구분된 유효한 숫자를 입력하세요.';return}output.textContent='측정 '+ns.length+'회 · 평균 '+(ns.reduce((a,b)=>a+b,0)/ns.length).toFixed(2)+' · 최솟값 '+Math.min(...ns)+' · 최댓값 '+Math.max(...ns)+' ';output.append(lesson('m1_average','평균 복습'));if(routes[source.value][3]&&source.value!=='sudoku')output.append(lesson(routes[source.value][3],'관련 개념 복습'))}),output);panel.append(obs);
 const anchor=document.getElementById('edu-atom-link');if(anchor)anchor.after(panel);else document.querySelector('main')?.prepend(panel);
 function revealFromHash(){if(location.hash==='#edu-ecosystem'){panel.open=true;panel.scrollIntoView()}}
 revealFromHash();window.addEventListener('hashchange',revealFromHash);
}
function mountCode(){
 const editor=document.getElementById('editor'),language=document.getElementById('language');if(!editor||!language)return;
 const panel=section('EDU ECOSYSTEM · 내 코드로 학습'),msg=status(),row=el('div',undefined,'fwe-row');
 function send(dest){const selection=editor.value.slice(editor.selectionStart,editor.selectionEnd),code=(selection||editor.value).replace(/\r\n?/g,'\n');if(!code.trim()||code.length>MAX){msg.textContent='코드 또는 선택 영역을 1~3000자로 맞춰 주세요.';return}const p={code,lang:language.value,created:Date.now()};if(!validPacket(p)||!write(p)){msg.textContent='코드를 전달하지 못했어요. 이 탭의 저장 공간을 확인하세요.';return}location.href=dest}
 row.append(button('EDU에서 코드 분석',()=>send('./edu.html#edu-ecosystem')),button('Typing Lab에서 반복',()=>send('./typing.html?ecosystem=code')),link('학습 연결 지도',routes.edu[1]));
 panel.append(el('p','선택 영역 또는 전체 코드(최대 3,000자)를 같은 탭에만 임시 전달합니다. 코드에 비밀정보가 없는지 확인하세요.'),row,msg);
 const target=document.getElementById('edu-topic-back')||document.getElementById('lesson');if(target)target.before(panel);else editor.parentElement.after(panel);
}
function mountTyping(){
 const mode=document.getElementById('mode'),custom=document.getElementById('customText');if(!mode||!custom)return;
 const panel=section('EDU ECOSYSTEM · 코드 반복 학습'),msg=status(),row=el('div',undefined,'fwe-row');let imported=null;
 function loadCode(){const p=read();if(!p){msg.textContent='전달된 코드가 없어요. Code에서 반복 연습을 선택하세요.';return}mode.value='custom';mode.dispatchEvent(new Event('change'));custom.value=p.code;custom.dispatchEvent(new Event('input'));imported=p;msg.textContent='Code에서 전달한 '+p.lang.toUpperCase()+' 코드를 불러왔어요.'}
 row.append(button('전달 코드 불러오기',loadCode),button('현재 결과를 EDU로 보내기',()=>{
  if(!imported||mode.value!=='custom'||custom.value!==imported.code){msg.textContent='먼저 전달된 코드를 변경 없이 연습하세요.';return}
  const answer=document.getElementById('answer').value,rounds=Number(document.getElementById('enterCount').textContent)||0;
  if(!answer.length&&!rounds){msg.textContent='먼저 코드를 입력해 연습하세요.';return}
  const expected=Array.from(imported.code),typed=Array.from(answer);const mismatches=typed.filter((v,i)=>v!==expected[i]).length;
  const result={cpm:Number(document.getElementById('speed').textContent)||0,accuracy:Number.parseInt(document.getElementById('accuracy').textContent,10)||0,rounds,mismatches};
  if(write({...imported,result})){location.href='./edu.html#edu-ecosystem'}else msg.textContent='결과를 저장하지 못했어요.';
 }),link('Code로 돌아가기','./code.html'),link('학습 연결 지도',routes.edu[1]));
 panel.append(row,msg);mode.closest('section').before(panel);
 if(new URLSearchParams(location.search).get('ecosystem')==='code')loadCode();
}
function mountOther(id){
 const r=routes[id],panel=section('EDU ECOSYSTEM · '+r[0]),row=el('div',undefined,'fwe-row');
 row.append(link('학습 연결 지도 · 결과 기록',routes.edu[1]));
 if(r[3]&&id!=='sudoku')row.append(lesson(r[3],'관련 EDU 단원'));
 if(id==='ctf')row.append(link('EDU 보안 개념','./edu.html?subject=cyber'));
 if(['atom','random','rhythm'].includes(id))row.append(link('Code에서 직접 실습','./code.html'));
 panel.append(row);const main=document.querySelector('main')||document.body;
 // Avoid changing game canvases or their control layout.
 main.append(panel);
}
function init(){const page=location.pathname.split('/').pop().toLowerCase(),id={'edu.html':'edu','code.html':'code','typing.html':'typing','ctf.html':'ctf','atom.html':'atom','optical-chaos.html':'optical','random-lab.html':'random','polyrhythm.html':'rhythm','afterbeat.html':'afterbeat','sudoku.html':'sudoku'}[page];if(!id)return;addStyle();if(id==='edu')mountEdu();else if(id==='code')mountCode();else if(id==='typing')mountTyping();else mountOther(id)}
if(typeof module==='object'&&module.exports)module.exports={analyze,validPacket,routes,edges};
else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof globalThis!=='undefined'?globalThis:this);
