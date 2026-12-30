import{LAWS,LEVELS,createState,isActive,isEditor,move,revise}from './law-core.mjs';
const $=id=>document.getElementById(id);
const STORE='formwheel-law-prototype-1';
let progress={};try{const parsed=JSON.parse(localStorage.getItem(STORE)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))for(const[k,v]of Object.entries(parsed)){if(Number.isInteger(+k)&&+k>=0&&+k<LEVELS.length&&v&&Number.isInteger(v.moves)&&Number.isInteger(v.revisions)&&v.moves>=0&&v.revisions>=0)progress[k]=v;}}catch{}
let index=0;try{const v=Number(localStorage.getItem(STORE+"-stage"));if(Number.isInteger(v)&&v>=0&&v<LEVELS.length)index=v;}catch{}
let level=LEVELS[index],state=createState(level),past=[],selected=-1;
let notice='편집 단말에서 작동 토큰을 옮겨 보세요.';
const count=n=>n.toString(2).replace(/0/g,'').length;
const tiles={
  '#':['wall','','벽'],'.':['floor','','바닥'],'S':['editor','⌘','시작 편집 단말'],'E':['editor','⌘','편집 단말'],
  'X':['exit','◆','출구'],'*':['key','✦','기록 조각'],'G':['gate','▥','차단벽',0],'W':['water','≈','물길',1],
  '^':['thrust','↑','위쪽 추진판',2],'v':['thrust','↓','아래쪽 추진판',2],
  '>':['thrust','→','오른쪽 추진판',2],'<':['thrust','←','왼쪽 추진판',2],
  '~':['gap','·','빈틈'],'O':['portal','◎','전이구',3]
};
function setStage(i){index=i;level=LEVELS[i];state=createState(level);past=[];selected=-1;notice='편집 단말에서 다음 길의 법칙을 정하세요.';try{localStorage.setItem(STORE+'-stage',String(i));}catch{}render();}
function save(){try{localStorage.setItem(STORE,JSON.stringify(progress));}catch{}}
function finish(){const before=progress[index],now={moves:state.moves,revisions:state.revisions};if(!before||now.moves+now.revisions<before.moves+before.revisions)progress[index]=now;save();notice='법칙 개정 완료! '+(Object.keys(progress).length===LEVELS.length?'10개 스테이지를 모두 완료했어요!':index===LEVELS.length-1?'남은 스테이지도 도전해 보세요.':'다음 스테이지로 이동할 수 있습니다.');}
function commit(next,msg){if(!next)return false;past.push(state);state=next;selected=-1;notice=msg;if(state.won)finish();render();return true;}
function step(dir){if(state.won)return;const was=state;const next=move(level,state,dir);if(!next){notice='그곳으로 갈 수 없어요. 현재 법칙을 확인하세요.';renderStatus();return;}let msg='이동했습니다.';if(next.keys!==was.keys)msg='기록 조각을 수집했습니다!';else if(next.pos===level.exit&&!next.won)msg='아직 모으지 않은 기록 조각이 있어요.';else if(isEditor(level,next))msg='편집 단말 도착! 법칙을 개정할 수 있어요.';commit(next,msg);}
function lawClick(i){if(state.won||!isEditor(level,state))return;if(isActive(state,i)){selected=selected===i?-1:i;notice=selected<0?'토큰 선택을 취소했어요.':'토큰을 옮길 법칙을 선택하세요.';render();return;}if(selected<0){if(count(state.mask)===1)selected=level.allowed.find(n=>isActive(state,n));else{notice='먼저 옮길 작동 토큰을 선택하세요.';renderStatus();return;}}
const from=selected;commit(revise(level,state,from,i),LAWS[from].subject+' → '+LAWS[i].subject+' : 법칙을 개정했습니다.');}
function undo(){if(!past.length)return;state=past.pop();selected=-1;notice='직전 행동을 되돌렸어요.';render();}
function renderStatus(){$('status').textContent=notice;$('status').classList.toggle('win',state.won);}
function render(){
 $('stage-number').textContent='STAGE '+String(index+1).padStart(2,'0')+' / '+LEVELS.length;$('stage-name').textContent=level.name;
 $('move-count').textContent=state.moves;$('revision-count').textContent=state.revisions;$('key-count').textContent=count(state.keys)+'/'+level.keys.length;
 $('hint').textContent=level.hint;
 const board=$('board');board.style.setProperty('--cols',level.width);board.replaceChildren(...level.tiles.map((ch,i)=>{
  const [klass,symbol,label,law]=tiles[ch];const el=document.createElement('div');el.className='tile '+klass+(law!=null&&isActive(state,law)?' on':'');el.dataset.pos=i;
  const collected=ch==='*'&&Boolean(state.keys&(1<<level.keys.indexOf(i)));if(collected){el.className='tile floor';el.textContent='';}else el.textContent=symbol;
  if(i===state.pos)el.classList.add('player');
  el.setAttribute('role','img');el.setAttribute('aria-label',(i===state.pos?'현재 위치, ':'')+(collected?'수집된 기록 조각':label)+(law!=null?(isActive(state,law)?', 작동':', 정지'):''));
  return el;
 }));
 const legend=$('legend');const kinds=[['⌘','편집 단말'],['◆','출구']];if(level.keys.length)kinds.push(['✦','기록 조각']);if(level.tiles.includes('~'))kinds.push(['·','빈틈']);
 for(const i of level.allowed)kinds.push([LAWS[i].glyph,LAWS[i].subject]);
 legend.replaceChildren(...kinds.map(([icon,name])=>{const span=document.createElement('span'),b=document.createElement('b');b.textContent=icon;span.append(b,name);return span;}));
 const editing=isEditor(level,state)&&!state.won;const editor=$('editor-state');editor.textContent=editing?'● 편집 가능 · 단말 연결됨':'○ 편집 잠김 · 단말 위에서 가능';editor.classList.toggle('off',!editing);
 const list=$('law-list'),focusId=list.contains(document.activeElement)?document.activeElement.dataset.law:null;
 for(const child of [...list.children])if(!level.allowed.includes(+child.dataset.law))child.remove();
 for(const i of level.allowed){
  const law=LAWS[i],active=isActive(state,i);let b=list.querySelector('[data-law="'+i+'"]');
  if(!b){b=document.createElement('button');b.type='button';b.dataset.law=i;b.addEventListener('click',()=>lawClick(i));const glyph=document.createElement('span');glyph.className='glyph';const sentence=document.createElement('span');sentence.className='sentence';const token=document.createElement('span');token.className='token';b.append(glyph,sentence,token);list.append(b);}
  b.className='law-card '+law.color+(active?' on':'')+(selected===i?' selected':'')+(editing&&selected>=0&&!active?' target':'');
  b.disabled=!editing;b.setAttribute('aria-pressed',String(selected===i));b.setAttribute('aria-label',law.subject+'은 '+(active?law.active:law.inactive)+'. '+(active?'작동':'정지')+' 토큰. '+law.detail);
  b.querySelector('.glyph').textContent=law.glyph;const sentence=b.querySelector('.sentence');sentence.replaceChildren(document.createTextNode(law.subject+'은 '+(active?law.active:law.inactive)));const sm=document.createElement('small');sm.textContent=law.detail;sentence.append(sm);b.querySelector('.token').textContent=active?'작동':'정지';
 }
 for(const i of level.allowed)list.append(list.querySelector('[data-law="'+i+'"]'));
 if(focusId!=null&&editing)list.querySelector('[data-law="'+focusId+'"]')?.focus({preventScroll:true});
 const meter=$('token-meter');meter.replaceChildren(...Array.from({length:count(state.mask)},()=>document.createElement('i')),document.createTextNode('작동 토큰 '+count(state.mask)+'개 · 보존 법칙'));
 $('undo').disabled=!past.length;$('next').hidden=!state.won||index===LEVELS.length-1;
 document.querySelectorAll('[data-dir]').forEach(b=>b.disabled=state.won);
 $('progress').textContent=Object.keys(progress).length+'/'+LEVELS.length+' 완료';
 const levels=$('levels');for(let i=0;i<LEVELS.length;i++){
 let b=levels.querySelector('[data-level="'+i+'"]');if(!b){b=document.createElement('button');b.dataset.level=i;b.addEventListener('click',()=>setStage(i));levels.append(b);}
 b.textContent=String(i+1).padStart(2,'0')+(progress[i]?' ✓':'');b.classList.toggle('done',Boolean(progress[i]));b.setAttribute('aria-label','스테이지 '+(i+1)+' '+LEVELS[i].name+(progress[i]?', 완료':''));if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 }
 renderStatus();
}
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>step(b.dataset.dir)));
$('reset').addEventListener('click',()=>setStage(index));$('undo').addEventListener('click',undo);$('next').addEventListener('click',()=>setStage(index+1));
const input={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right'};
input.ArrowRight='right';input.KeyD='right';
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;if(input[e.code]){e.preventDefault();step(input[e.code]);}else if(e.code==='KeyZ'){e.preventDefault();undo();}else if(e.code==='KeyR'){e.preventDefault();setStage(index);}});
render();
