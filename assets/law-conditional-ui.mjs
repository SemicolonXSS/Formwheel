import{CONDITIONAL_LEVELS as LEVELS,CONDITIONS,EFFECTS,initial,arrange,advance}from './law-conditional-core.mjs?v=20261230-conditional';
const $=id=>document.getElementById(id),STORE='formwheel-law-conditional-v1';
let progress={},index=0;try{const p=JSON.parse(localStorage.getItem(STORE)||'{}');if(p&&typeof p==='object')progress=p;const i=Number(localStorage.getItem(STORE+'-stage'));if(Number.isInteger(i)&&i>=0&&i<LEVELS.length)index=i;}catch{}
let level=LEVELS[index],state=initial(level),draft=[...state.rules],past=[],selected=-1,notice='만일 블록의 결과를 교체하세요.';
const dirty=()=>draft.join()!==state.rules.join();
const count=n=>n.toString(2).replace(/0/g,'').length;
const reset=()=>{draft=[...state.rules];selected=-1;};
function start(i){index=i;level=LEVELS[i];state=initial(level);past=[];reset();notice='만일 조건과 결과 블록을 조립하세요.';try{localStorage.setItem(STORE+'-stage',i);}catch{}render();}
function commit(next,msg){if(!next)return false;past.push(state);state=next;reset();notice=msg;if(state.won){progress[index]={moves:state.moves,revisions:state.revisions};try{localStorage.setItem(STORE,JSON.stringify(progress));}catch{}notice='조건부 법칙 퍼즐 통과!';}render();return true;}
function swap(a,b){if(state.won||state.lost||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=draft.length||b>=draft.length)return;[draft[a],draft[b]]=[draft[b],draft[a]];selected=-1;render();}
function clickWord(i){if(state.won||state.lost)return;if(selected===i){selected=-1;render();}else if(selected>=0)swap(selected,i);else{selected=i;render();}}
function apply(){if(state.won||state.lost)return;const next=arrange(level,state,draft);if(next===state){reset();render();return;}if(!commit(next,'새 조건부 법칙을 적용했어요.')){notice='개정 횟수가 부족해요.';render();}}
function step(dir){if(state.won||state.lost||dirty())return;const next=advance(level,state,dir);if(!next){notice='길이 막혀 있어요. 조건을 먼저 발동시키세요.';render();return;}commit(next,next.lost?'패배! 발동된 조건이 패배한다로 연결됐어요. 되돌리거나 재시작하세요.':(next.events?.length?'발동: '+next.events.map(x=>CONDITIONS[x]).join(' · '):'이동했습니다.'));}
function undo(){if(dirty()||selected>=0){reset();render();return;}if(past.length){state=past.pop();reset();notice='되돌렸어요.';render();}}
const T={'#':['wall','','벽'],'.':['floor','','바닥'],S:['editor','⌘','시작'],X:['exit','◆','출구'],'*':['key','✦','기록 조각'],G:['gate','▥','차단벽',1],W:['water','≈','물길',2],'>':['thrust','→','추진판',4],'<':['thrust','←','추진판',4],'^':['thrust','↑','추진판',4],v:['thrust','↓','추진판',4],O:['portal','◎','전이구',8],A:['editor','A','스위치'],'!':['danger','⚠','위험 표식'],'~':['gap','·','빈틈']};
function render(){
 $('stage-number').textContent='CONDITIONAL '+(index+1)+' / '+LEVELS.length;$('stage-name').textContent=level.name;$('move-count').textContent=state.moves;$('revision-count').textContent=state.revisions;$('key-count').textContent=count(state.keys)+'/'+level.keys.length;$('hint').textContent=level.hint;
 $('board').style.setProperty('--cols',level.width);$('board').replaceChildren(...level.tiles.map((ch,i)=>{const [c,s,label,bit]=T[ch],e=document.createElement('div');e.className='tile '+c+(bit&&state.mask&bit?' on':'')+(state.pos===i?' player':'');e.textContent=ch==='*'&&state.keys&(1<<level.keys.indexOf(i))?'':s;e.setAttribute('aria-label',label);return e;}));
 $('legend').textContent='A 스위치 · ✦ 기록 · ⚠ 위험 표식 · ◆ 출구 · ↑ 추진판 · ≈ 물길';
 $('status').textContent=notice;$('status').classList.toggle('win',state.won);$('status').classList.toggle('failure',state.lost);
 $('editor-state').textContent='TURN '+(state.moves+1)+' · 남은 개정 '+(level.budget-state.revisions)+'회';
 $('law-list').replaceChildren(...draft.map((effect,i)=>{const row=document.createElement('div');row.className='conditional-row';for(const label of ['만일',CONDITIONS[level.conditions[i]]]){const el=document.createElement('span');el.className='conditional-token';el.textContent='['+label+']';row.append(el);}const b=document.createElement('button');b.dataset.effect=i;b.className='word-block predicate '+(effect==='lose'?'negative':'positive')+(selected===i?' chosen':'');b.textContent=EFFECTS[effect];b.disabled=state.won||state.lost;b.setAttribute('aria-pressed',String(selected===i));b.addEventListener('click',()=>clickWord(i));b.draggable=!b.disabled;b.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',i));b.addEventListener('dragover',e=>e.preventDefault());b.addEventListener('drop',e=>{e.preventDefault();const val=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(val))swap(+val,i);});row.append(b);return row;}));
 $('word-bank').textContent='결과 블록 두 개를 선택하거나 끌어서 서로 바꾸세요.';$('draft-feedback').textContent=dirty()?'적용을 눌러 이번 법칙을 확정하세요.':selected>=0?'교환할 결과 블록을 고르세요.':'조건이 맞을 때만 결과가 실행됩니다.';
 $('law-apply').disabled=!dirty()||state.revisions>=level.budget||state.won||state.lost;$('law-cancel').disabled=!dirty()&&selected<0;
 $('live-laws').textContent='현재 법칙: '+level.conditions.map((c,i)=>'만일 '+CONDITIONS[c]+' '+EFFECTS[state.rules[i]]).join(' / ');
 $('token-meter').textContent='차단벽 '+(state.mask&1?'열림':'닫힘')+' · 물길 '+(state.mask&2?'굳음':'흐름')+' · 추진판 '+(state.mask&4?'켜짐':'꺼짐')+' · 전이구 '+(state.mask&8?'연결':'끊김');
 $('undo').disabled=!past.length&&!dirty()&&selected<0;$('next').hidden=!state.won||index===LEVELS.length-1;
 document.querySelectorAll('[data-dir]').forEach(b=>b.disabled=state.won||state.lost||dirty());
 $('progress').textContent=Object.keys(progress).length+'/'+LEVELS.length+' 완료';$('levels').replaceChildren(...LEVELS.map((l,i)=>{const b=document.createElement('button');b.dataset.conditionalLevel=i;b.textContent=(i+1)+(progress[i]?' ✓':'');if(i===index)b.setAttribute('aria-current','step');b.addEventListener('click',()=>start(i));return b;}));
}
document.querySelector('.laws h2').textContent='만일 · 조건부 법칙';
document.querySelector('.laws .how').textContent='[만일] 조건이 실제로 발생했을 때만 결괏값을 실행합니다. 결과 블록을 서로 교환해서 길을 만드세요.';
document.querySelectorAll('.law-label')[1].textContent='CONDITIONAL WORKSPACE';
$('law-apply').addEventListener('click',apply);$('law-cancel').addEventListener('click',()=>{reset();render();});$('undo').addEventListener('click',undo);$('reset').addEventListener('click',()=>start(index));$('next').addEventListener('click',()=>start(index+1));
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>step(b.dataset.dir)));
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[e.code];if(d){e.preventDefault();step(d);}else if(e.code==='KeyZ'){e.preventDefault();undo();}else if(e.code==='KeyR'){e.preventDefault();start(index);}});
render();
