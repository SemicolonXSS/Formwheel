import{LAWS,BLOCK_LEVELS as LEVELS,createState,isActive,isEditor,moveBlocks as move,word,turnWords,makeBlockLayout,placeWord,analyzeBlocks,applyLawBlocks}from './law-core.mjs?v=20261230-conditional';
const $=id=>document.getElementById(id);
const STORE='formwheel-law-prototype-1';
const raceMode=new URLSearchParams(location.search).get('fwGroupAuto')==='1';
let raceLocked=raceMode;
const canPlay=()=>!raceMode||(!raceLocked&&!state.won);
let progress={};if(!raceMode)try{const parsed=JSON.parse(localStorage.getItem(STORE)||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))for(const[k,v]of Object.entries(parsed)){if(Number.isInteger(+k)&&+k>=0&&+k<LEVELS.length&&v&&Number.isInteger(v.moves)&&Number.isInteger(v.revisions)&&v.moves>=0&&v.revisions>=0)progress[k]=v;}}catch{}
let index=0;if(!raceMode)try{const v=Number(localStorage.getItem(STORE+"-stage"));if(Number.isInteger(v)&&v>=0&&v<LEVELS.length)index=v;}catch{}
let level=LEVELS[index],state=createState(level),past=[],selected=null,draft=makeBlockLayout(level,state);
let notice='단어 블록을 조립해 이번 턴의 법칙을 정하세요.';
let editNotice='';
const dirty=()=>JSON.stringify(draft)!==JSON.stringify(makeBlockLayout(level,state));
function resetDraft(){draft=makeBlockLayout(level,state);selected=null;editNotice='';}
const count=n=>n.toString(2).replace(/0/g,'').length;
const tiles={
  '#':['wall','','벽'],'.':['floor','','바닥'],'S':['editor','⌘','시작 편집 단말'],'E':['editor','⌘','편집 단말'],
  'X':['exit','◆','출구'],'*':['key','✦','기록 조각'],'G':['gate','▥','차단벽',0],'W':['water','≈','물길',1],
  '^':['thrust','↑','위쪽 추진판',2],'v':['thrust','↓','아래쪽 추진판',2],
  '>':['thrust','→','오른쪽 추진판',2],'<':['thrust','←','왼쪽 추진판',2],
  'H':['danger','⚠','냉각 구역: 물길이 켜지면 패배',1],'!':['danger','⚠','과부하 구역: 추진판이 켜지면 패배',2],'~':['gap','·','빈틈'],'O':['portal','◎','전이구',3]
};
function setStage(i){index=i;level=LEVELS[i];state=createState(level);past=[];resetDraft();notice='다음 길의 법칙을 단어 블록으로 조립하세요.';if(!raceMode)try{localStorage.setItem(STORE+'-stage',String(i));}catch{}render();}
function save(){if(raceMode)return;try{localStorage.setItem(STORE,JSON.stringify(progress));}catch{}}
function finish(){if(raceMode){notice='스테이지 통과! 그룹 결과를 확인하세요.';return;}const before=progress[index],now={moves:state.moves,revisions:state.revisions};if(!before||now.moves+now.revisions<before.moves+before.revisions)progress[index]=now;save();notice='법칙 개정 완료! '+(Object.keys(progress).length===LEVELS.length?'10개 스테이지를 모두 완료했어요!':index===LEVELS.length-1?'남은 스테이지도 도전해 보세요.':'다음 스테이지로 이동할 수 있습니다.');}
function commit(next,msg){if(!next)return false;past.push(state);state=next;resetDraft();notice=msg;if(state.won)finish();render();return true;}
function step(dir){if(state.won||state.lost||!canPlay())return;if(dirty()){editNotice='배치 중인 법칙을 먼저 적용하거나 초기화하세요.';render();return;}const was=state;const next=move(level,state,dir);if(!next){notice='그곳으로 갈 수 없어요. 현재 법칙을 확인하세요.';renderStatus();return;}let msg=next.lost?'패배! 위험 구역에 활성 법칙이 적용됐어요. 되돌리거나 재시작하세요.':'이동했습니다.';if(!next.lost&&next.keys!==was.keys)msg='기록 조각을 수집했습니다!';else if(next.pos===level.exit&&!next.won)msg='아직 모으지 않은 기록 조각이 있어요.';else if(isEditor(level,next))msg='편집 단말 도착! 다음 턴의 법칙을 조립하세요.';commit(next,msg);}
function selectWord(id,row){
 if(state.won||state.lost||!canPlay())return;
 const w=word(id);
 if(!w)return;
 if(selected===id){selected=null;editNotice='선택 취소';}
 else if(row!=null&&selected&&word(selected)?.type===w.type){
  const next=placeWord(level,draft,selected,row);
  if(next){draft=next;selected=null;editNotice='단어 블록을 재배열했어요.';}
 }else{
  selected=id;editNotice=w.label+' 선택됨 · 같은 종류의 교체할 블록을 누르세요.';
 }
 render();
}
function dropWord(id,row,field){
 if(state.won||state.lost||!canPlay()||word(id)?.type!==field)return;
 const next=placeWord(level,draft,id,row);
 if(next){draft=next;selected=null;editNotice='단어 블록을 재배열했어요.';render();}
}
function applyDraft(){
 if(!canPlay())return;

 const next=applyLawBlocks(level,state,draft);
 if(!next){editNotice=analyzeBlocks(level,draft).error||'법칙을 적용할 수 없어요.';render();return;}
 if(next.mask===state.mask){resetDraft();notice='현재 법칙을 유지했어요.';render();return;}
 commit(next,'법칙 적용 완료! 지금 적용된 문장대로 세계가 바뀌었어요.');
}
function undo(){if(!canPlay())return;if(dirty()||selected){resetDraft();notice='조립 중인 단어 배치를 되돌렸어요.';render();return;}if(!past.length)return;state=past.pop();resetDraft();notice='직전 행동을 되돌렸어요.';render();}
function wordButton(id,row=null,field=null){
 const w=word(id),b=document.createElement('button');b.type='button';b.className='word-block '+w.type+(w.type==='predicate'?(w.active?' positive':' negative'):'')+(selected===id?' chosen':'');b.dataset.word=id;b.textContent=w.label;b.disabled=state.won||state.lost||!canPlay();
 b.setAttribute('aria-pressed',String(selected===id));b.setAttribute('aria-label',w.label+(row==null?', 남은 단어':', 문장 '+(row+1)));
 if(row!=null){b.dataset.row=row;b.dataset.field=field;}
 b.addEventListener('click',()=>selectWord(id,row));
 b.draggable=!state.won&&!state.lost&&canPlay();
 b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';});
 if(row!=null){b.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';});b.addEventListener('drop',e=>{e.preventDefault();dropWord(e.dataTransfer.getData('text/plain'),row,field);});}
 return b;
}
function renderStatus(){$('status').textContent=notice;$('status').classList.toggle('win',state.won);$('status').classList.toggle('failure',Boolean(state.lost));}
function render(emit=true){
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
 const legend=$('legend');const kinds=[['⌘','편집 단말'],['◆','출구']];if(level.keys.length)kinds.push(['✦','기록 조각']);if(level.tiles.includes('~'))kinds.push(['·','빈틈']);if(level.tiles.includes('H'))kinds.push(['⚠','냉각: 물길 켜짐 시 패배']);if(level.tiles.includes('!'))kinds.push(['⚠','과부하: 추진판 켜짐 시 패배']);
 for(const i of level.allowed)kinds.push([LAWS[i].glyph,LAWS[i].subject]);
 legend.replaceChildren(...kinds.map(([icon,name])=>{const span=document.createElement('span'),b=document.createElement('b');b.textContent=icon;span.append(b,name);return span;}));
 const editing=!state.won&&!state.lost&&canPlay(),parsed=analyzeBlocks(level,draft),changed=dirty();
 const editor=$('editor-state');editor.textContent=editing?'TURN '+(state.moves+1)+' · 단어 배열 가능':state.won?'● 스테이지 완료':state.lost?'⚠ 패배 · 되돌리기 또는 재시작':'○ 그룹 경기 시작 대기';editor.classList.toggle('off',!editing);
 const list=$('law-list'),bank=$('word-bank'),focusId=([list,bank].some(el=>el.contains(document.activeElement)))?document.activeElement.dataset.word:null;
 list.replaceChildren(...draft.map((row,i)=>{
  const a=word(row.subject),b=word(row.predicate),law=LAWS[a.law];
  const section=document.createElement('div');section.className='block-sentence '+law.color+(a.law===b.law&&b.active?' on':'')+(a.law!==b.law?' malformed':'');
  const glyph=document.createElement('b');glyph.className='glyph';glyph.textContent=law.glyph;glyph.setAttribute('aria-hidden','true');
  section.append(glyph,wordButton(row.subject,i,'subject'),wordButton(row.predicate,i,'predicate'));
  return section;
 }));
 const used=new Set(draft.flatMap(r=>[r.subject,r.predicate]));
 bank.replaceChildren(...turnWords(level).filter(w=>!used.has(w.id)).map(w=>wordButton(w.id)));
 if(focusId!=null&&editing)document.querySelector('[data-word="'+focusId+'"]')?.focus({preventScroll:true});
 const feedback=$('draft-feedback');feedback.textContent=!parsed.valid?parsed.error:changed&&parsed.mask!==state.mask&&state.revisions>=level.revisionBudget?'남은 개정 횟수가 없어요. 이전 행동을 되돌리거나 재시작하세요.':editNotice|| (changed?'문장이 완성됐어요. 적용 버튼을 눌러 세계에 반영하세요.':'단어 블록을 재배열하거나 현재 법칙대로 이동하세요.');
 feedback.classList.toggle('invalid',!parsed.valid);
 $('law-apply').disabled=!editing||!changed||!parsed.valid||(parsed.mask!==state.mask&&state.revisions>=level.revisionBudget);$('law-cancel').disabled=!editing||(!changed&&!selected);
 const live=$('live-laws');const tagline=document.createElement('span');tagline.textContent='APPLIED · 현재 법칙';live.replaceChildren(tagline,...makeBlockLayout(level,state).map(row=>{const p=document.createElement('span');const w=word(row.predicate);p.className=w.active?'actual active':'actual';p.textContent=word(row.subject).label+' '+w.label;p.title=LAWS[w.law].detail;return p;}));
 const budget=level.revisionBudget,meter=$('token-meter');meter.replaceChildren(...Array.from({length:budget-state.revisions},()=>document.createElement('i')),document.createTextNode('남은 법칙 개정 '+(budget-state.revisions)+'/'+budget+'회 · 켜짐 제한 없음'));
 $('undo').disabled=!canPlay()||(!past.length&&!changed&&!selected);$('reset').disabled=!canPlay();$('next').hidden=raceMode||!state.won||index===LEVELS.length-1;
 document.querySelectorAll('[data-dir]').forEach(b=>b.disabled=!canPlay()||state.won||state.lost||changed);
 $('progress').textContent=Object.keys(progress).length+'/'+LEVELS.length+' 완료';
 const levels=$('levels');for(let i=0;i<LEVELS.length;i++){
 let b=levels.querySelector('[data-level="'+i+'"]');if(!b){b=document.createElement('button');b.dataset.level=i;b.addEventListener('click',()=>{if(!raceMode)setStage(i);});levels.append(b);}
 b.disabled=raceMode;b.textContent=String(i+1).padStart(2,'0')+(progress[i]?' ✓':'');b.classList.toggle('done',Boolean(progress[i]));b.setAttribute('aria-label','스테이지 '+(i+1)+' '+LEVELS[i].name+(progress[i]?', 완료':''));if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 }
 renderStatus();
 if(emit&&raceMode)window.dispatchEvent(new Event('formwheel-puzzle-progress'));
}
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>step(b.dataset.dir)));
$('law-apply').addEventListener('click',applyDraft);$('law-cancel').addEventListener('click',()=>{if(!canPlay())return;resetDraft();notice='단어 배치를 현재 법칙으로 초기화했어요.';render();});
$('reset').addEventListener('click',()=>{if(canPlay())setStage(index);});$('undo').addEventListener('click',undo);$('next').addEventListener('click',()=>{if(!raceMode&&canPlay())setStage(index+1);});
const input={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right'};
input.ArrowRight='right';input.KeyD='right';
document.addEventListener('keydown',e=>{if(!canPlay()||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;if(input[e.code]){e.preventDefault();step(input[e.code]);}else if(e.code==='KeyZ'){e.preventDefault();undo();}else if(e.code==='KeyR'){e.preventDefault();if(canPlay())setStage(index);}});
if(raceMode)window.FormwheelPuzzleRace={
 stageCount:LEVELS.length,ready:()=>true,
 getProgress:()=>({stage:index,moves:state.moves,revisions:state.revisions,won:state.won}),
 setStage:i=>{if(!Number.isInteger(i)||i<0||i>=LEVELS.length)return false;setStage(i);return true;},
 setLocked:value=>{raceLocked=value!==false;render(false);return raceLocked;}
};
render();
