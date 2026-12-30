import{LAWS,createState,isActive,isEditor,moveBlocks as move,word,turnWords,makeBlockLayout,placeWord,analyzeBlocks,applyLawBlocks}from './law-core.mjs?v=20261230-workstation';
import{CAMPAIGN as LEVELS,stageForId,OFFICIAL_STORE,mergeRecords,legacyRecords,wireId,OFFICIAL_STAGE_ORDER,WIRE_LABELS,normalizeClauses}from './law-campaign.mjs?v=20261230-streakchain';
import{CONDITIONS,EFFECTS,initial as conditionalInitial,arrange as conditionalArrange,advance as conditionalAdvance}from './law-conditional-core.mjs?v=20261230-streakchain';
const $=id=>document.getElementById(id);
const STORE=OFFICIAL_STORE,q=new URLSearchParams(location.search),raceMode=q.get('fwGroupAuto')==='1';
let raceLocked=raceMode;const canPlay=()=>!raceMode||(!raceLocked&&!state.won);
const canEdit=()=>canPlay()&&!state.won&&!state.lost&&isEditor(level,state);
let progress={},index=0;
if(!raceMode){
 const parse=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}');}catch{return {};}};
 const get=k=>{try{return localStorage.getItem(k);}catch{return null;}};
 progress=mergeRecords(legacyRecords(parse('formwheel-law-prototype-1'),'b'),legacyRecords(parse('formwheel-law-conditional-v1'),'c'),parse(STORE));
 const previous=get(STORE+'-stage'),legacy=get('formwheel-law-prototype-1-stage'),conditional=get('formwheel-law-conditional-v1-stage');
 const id=q.get('mode')==='conditional'?'c'+(conditional??'0'):previous??('b'+(legacy??'0'));
 index=Math.max(0,stageForId(id));
 if(q.get('mode')==='conditional'){try{localStorage.setItem(STORE+'-stage',LEVELS[index].id);const clean=new URL(location.href);clean.searchParams.delete('mode');history.replaceState(history.state,'',clean.href);}catch{}}
}
const makeState=l=>l.conditional?conditionalInitial(l):createState(l);
const makeDraft=(l,s)=>l.conditional?l.conditions.map((condition,i)=>({condition,effect:s.rules[i]})):makeBlockLayout(l,s);
let level=LEVELS[index],state=makeState(level),past=[],selected=null,draft=makeDraft(level,state);
let notice='단어 블록을 조립해 이번 턴의 법칙을 정하세요.';
let editNotice='';
const dirty=()=>JSON.stringify(draft)!==JSON.stringify(makeDraft(level,state));
function resetDraft(){draft=makeDraft(level,state);selected=null;editNotice='';}
const count=n=>n.toString(2).replace(/0/g,'').length;
const tiles={
  '#':['wall','','벽'],'.':['floor','','바닥'],'S':['editor','⌘','시작 법칙 작성소'],'E':['editor','⌘','법칙 작성소'],
  'X':['exit','◆','출구'],'*':['key','✦','기록 조각'],'G':['gate','▥','차단벽',0],'W':['water','≈','물길',1],
  '^':['thrust','↑','위쪽 추진판',2],'v':['thrust','↓','아래쪽 추진판',2],
  '>':['thrust','→','오른쪽 추진판',2],'<':['thrust','←','왼쪽 추진판',2],
  'H':['danger','⚠','냉각 구역: 물길이 켜지면 패배',1],'!':['danger','⚠','과부하 구역: 추진판이 켜지면 패배',2],'A':['switch','A','스위치: 법칙 작성소 아님'],'~':['gap','·','빈틈'],'O':['portal','◎','전이구',3]
};
function setStage(i){index=i;level=LEVELS[i];state=makeState(level);past=[];resetDraft();notice='다음 길의 법칙을 단어 블록으로 조립하세요.';if(!raceMode)try{localStorage.setItem(STORE+'-stage',level.id);}catch{}render();}
function save(){if(raceMode)return;try{localStorage.setItem(STORE,JSON.stringify(progress));}catch{}}
function finish(){if(raceMode){notice='스테이지 통과! 그룹 결과를 확인하세요.';return;}const before=progress[level.id],now={moves:state.moves,revisions:state.revisions};if(!before||now.moves+now.revisions<before.moves+before.revisions)progress[level.id]=now;save();notice='법칙 개정 완료! '+(Object.keys(progress).length===LEVELS.length?LEVELS.length+'개 공식 스테이지를 모두 완료했어요!':index===LEVELS.length-1?'남은 스테이지도 도전해 보세요.':'다음 스테이지로 이동할 수 있습니다.');}
function commit(next,msg){if(!next)return false;past.push(state);state=next;resetDraft();notice=msg;if(state.won)finish();render();return true;}
function step(dir){if(state.won||state.lost||!canPlay())return;if(dirty()){editNotice='배치 중인 법칙을 먼저 적용하거나 초기화하세요.';render();return;}const was=state;const next=level.conditional?conditionalAdvance(level,state,dir):move(level,state,dir);if(!next){notice='그곳으로 갈 수 없어요. 현재 법칙을 확인하세요.';renderStatus();return;}let msg=next.lost?'패배! 발동된 법칙을 확인하세요. 되돌리거나 재시작하세요.':level.conditional&&next.redirect==='forward'?'연속 이동 조건 발동 · 같은 방향으로 한 칸 순간이동':level.conditional&&next.redirect==='maxRight'?'법칙 연쇄 발동 · 오른쪽으로 '+next.extraDistance+'칸 이동':level.conditional&&next.redirect==='left'?'조건 발동 · 왼쪽으로 한 칸 이동':level.conditional&&next.redirect==='right'?(next.events.includes('leftBlocked')?'왼쪽이 막혀 오른쪽으로 한 칸 이동했어요.':'조건 발동 · 오른쪽으로 한 칸 이동'):level.conditional&&next.blockedRedirect?'조건 이동이 막혔어요. 안전한 위치를 유지합니다.':level.conditional&&next.events?.length?'발동: '+next.events.map(c=>CONDITIONS[c]).join(' · '):'이동했습니다.';if(!next.lost&&next.keys!==was.keys&&!next.redirect)msg='기록 조각을 수집했습니다!';else if(!next.lost&&next.pos===level.exit&&!next.won)msg='아직 모으지 않은 기록 조각이 있어요.';else if(isEditor(level,next))msg='법칙 작성소 도착! 다음 턴의 법칙을 조립하세요.';commit(next,msg);}
function selectWord(id,row){
 if(!canEdit())return;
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
 if(!canEdit()||word(id)?.type!==field)return;
 const next=placeWord(level,draft,id,row);
 if(next){draft=next;selected=null;editNotice='단어 블록을 재배열했어요.';render();}
}
function applyDraft(){
 if(!canEdit())return;

 const next=level.conditional?conditionalArrange(level,state,normalizeClauses(level,draft)):applyLawBlocks(level,state,draft);
 if(!next){editNotice=(level.conditional?'개정 횟수가 부족해요.':analyzeBlocks(level,draft).error)||'법칙을 적용할 수 없어요.';render();return;}
 if(next.revisions===state.revisions){resetDraft();notice='현재 법칙을 유지했어요.';render();return;}
 commit(next,'법칙 적용 완료! 지금 적용된 문장대로 세계가 바뀌었어요.');
}
function undo(){if(!canPlay())return;if(dirty()||selected!==null){resetDraft();notice='조립 중인 단어 배치를 되돌렸어요.';render();return;}if(!past.length)return;state=past.pop();resetDraft();notice='직전 행동을 되돌렸어요.';render();}
function wordButton(id,row=null,field=null){
 const w=word(id),b=document.createElement('button');b.type='button';b.className='word-block '+w.type+(w.type==='predicate'?(w.active?' positive':' negative'):'')+(selected===id?' chosen':'');b.dataset.word=id;b.textContent=w.label;b.disabled=!canEdit();
 b.setAttribute('aria-pressed',String(selected===id));b.setAttribute('aria-label',w.label+(row==null?', 남은 단어':', 문장 '+(row+1)));
 if(row!=null){b.dataset.row=row;b.dataset.field=field;}
 b.addEventListener('click',()=>selectWord(id,row));
 b.draggable=canEdit();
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
  const [klass,symbol,label,law]=level.conditional&&ch==='!'?['danger','⚠','위험 표식']:tiles[ch];const el=document.createElement('div');el.className='tile '+klass+(law!=null&&isActive(state,law)?' on':'');el.dataset.pos=i;
  const collected=ch==='*'&&Boolean(state.keys&(1<<level.keys.indexOf(i)));if(collected){el.className='tile floor';el.textContent='';}else el.textContent=symbol;
  if(i===state.pos)el.classList.add('player');
  el.setAttribute('role','img');el.setAttribute('aria-label',(i===state.pos?'현재 위치, ':'')+(collected?'수집된 기록 조각':label)+(law!=null?(isActive(state,law)?', 작동':', 정지'):''));
  return el;
 }));
 if(level.conditional){renderConditional(emit);return;}
 document.querySelector('.laws h2').textContent='이번 턴의 법칙 조립';
 document.querySelector('.laws .how').textContent='⌘ 시작 작성소(S) 또는 중간 작성소(E)에서만 단어 블록을 다시 작성할 수 있습니다. PC에서는 끌어서 옮겨도 됩니다. 문장을 완성한 후 법칙을 적용하고 이동하세요.';
 document.querySelectorAll('.law-label')[1].textContent='이번 턴의 남은 단어 · WORD BANK';
 const legend=$('legend');const kinds=[['⌘','법칙 작성소'],['◆','출구']];if(level.keys.length)kinds.push(['✦','기록 조각']);if(level.tiles.includes('~'))kinds.push(['·','빈틈']);if(level.tiles.includes('H'))kinds.push(['⚠','냉각: 물길 켜짐 시 패배']);if(level.tiles.includes('!'))kinds.push(['⚠','과부하: 추진판 켜짐 시 패배']);
 for(const i of level.allowed)kinds.push([LAWS[i].glyph,LAWS[i].subject]);
 legend.replaceChildren(...kinds.map(([icon,name])=>{const span=document.createElement('span'),b=document.createElement('b');b.textContent=icon;span.append(b,name);return span;}));
 const editing=canEdit(),parsed=analyzeBlocks(level,draft),changed=dirty();
 const editor=$('editor-state');editor.textContent=editing?'TURN '+(state.moves+1)+' · 단어 배열 가능':state.won?'● 스테이지 완료':state.lost?'⚠ 패배 · 되돌리기 또는 재시작':!canPlay()?'○ 그룹 경기 시작 대기':'TURN '+(state.moves+1)+' · 작성소 위에서만 재작성 가능';editor.classList.toggle('off',!editing);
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
renderFooter(changed,emit);
}
function swapConditional(a,b,field){if(!canEdit()||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=draft.length||b>=draft.length||!['condition','effect'].includes(field))return;[draft[a][field],draft[b][field]]=[draft[b][field],draft[a][field]];selected=null;render();}
function selectConditional(i,field){
 if(!canEdit())return;
 const id=field+':'+i;if(selected===id){selected=null;render();return;}
 const [kind,slot]=String(selected??'').split(':');if(kind===field)swapConditional(+slot,i,field);else{selected=id;render();}
}
function conditionalBlock(i,field,label,editing,extra=''){
 const b=document.createElement('button'),id=field+':'+i;b.type='button';b.dataset[field]=i;b.className='word-block '+(field==='condition'?'subject':'predicate')+' '+extra+(selected===id?' chosen':'');b.textContent=label;b.disabled=!editing;b.setAttribute('aria-pressed',String(selected===id));b.setAttribute('aria-label',label+' · '+(field==='condition'?'조건':'결과')+' 블록 '+(i+1));
 b.addEventListener('click',()=>selectConditional(i,field));b.draggable=editing;
 b.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',id));b.addEventListener('dragover',e=>e.preventDefault());b.addEventListener('drop',e=>{e.preventDefault();const [kind,slot]=e.dataTransfer.getData('text/plain').split(':');if(kind===field&&/^\d+$/.test(slot))swapConditional(+slot,i,field);});return b;
}
function renderConditional(emit){
 const editing=canEdit(),changed=dirty();
 document.querySelector('.laws h2').textContent='만일 · 조건부 법칙';
 document.querySelector('.laws .how').textContent='⌘ 시작 작성소(S) 또는 중간 작성소(E)에서만 [만일] 문장을 다시 작성하세요. 조건이 발생할 때 결과를 실행합니다. 조건 또는 결과 블록을 서로 교환하여 작성된 법칙을 다시 편집하세요.';
 document.querySelectorAll('.law-label')[1].textContent='CONDITIONAL WORKSPACE';
 $('legend').textContent='⌘ 법칙 작성소(S/E) · A 스위치 · ✦ 기록 · ⚠ 위험 표식 · ◆ 출구 · ↑ 추진판 · ≈ 흐르는 물 (조건 접촉)';
 $('editor-state').textContent=state.won?'● 스테이지 완료':state.lost?'⚠ 패배 · 되돌리기 또는 재시작':!canPlay()?'○ 그룹 경기 시작 대기':!editing?'TURN '+(state.moves+1)+' · 작성소 위에서만 재작성 가능':'TURN '+(state.moves+1)+' · 남은 개정 '+(level.budget-state.revisions)+'회';
 $('editor-state').classList.toggle('off',!editing);
 const active=document.activeElement?.dataset??{},focus=active.condition!=null?['condition',active.condition]:active.effect!=null?['effect',active.effect]:null;
 $('law-list').replaceChildren(...draft.map(({condition,effect},i)=>{
  const row=document.createElement('div');row.className='conditional-row';
  const marker=document.createElement('span');marker.className='conditional-token';marker.textContent='[만일]';row.append(marker);
  row.append(conditionalBlock(i,'condition',CONDITIONS[condition],editing),conditionalBlock(i,'effect',EFFECTS[effect],editing,effect==='lose'?'negative':'positive'));return row;
 }));
 if(focus&&editing)document.querySelector('[data-'+focus[0]+'="'+focus[1]+'"]')?.focus({preventScroll:true});
 $('word-bank').textContent='조건끼리 또는 결과끼리 교환하세요. 이미 작성한 문장도 언제든 다시 고칠 수 있어요.';
 const same=normalizeClauses(level,draft).join()===state.rules.join(),exhausted=state.revisions>=level.budget&&!same;
 $('draft-feedback').textContent=changed?(exhausted?'남은 개정 횟수가 없어요.':same?'문장 순서만 변경됐어요. 개정 횟수는 차감되지 않습니다.':'적용을 눌러 이번 법칙을 확정하세요.'):selected!==null?'같은 종류의 교환할 블록을 고르세요.':'조건이 맞을 때만 결과가 실행됩니다.';
 $('draft-feedback').classList.toggle('invalid',changed&&exhausted);
 $('law-apply').disabled=!editing||!changed||exhausted;$('law-cancel').disabled=!editing||(!changed&&selected===null);
 $('live-laws').textContent='현재 법칙: '+level.conditions.map((c,i)=>'만일 '+CONDITIONS[c]+' '+EFFECTS[state.rules[i]]).join(' / ');
 $('token-meter').textContent='차단벽 '+(state.mask&1?'열림':'닫힘')+' · 물길 '+(state.mask&2?'굳음':'흐름')+' · 추진판 '+(state.mask&4?'켜짐':'꺼짐')+' · 전이구 '+(state.mask&8?'연결':'끊김')+(level.conditions.includes('streak')?' · 연속 이동 '+state.streakCount+'/3':'');
 renderFooter(changed,emit);
}
function renderFooter(changed,emit){
 $('undo').disabled=!canPlay()||(!past.length&&!changed&&selected===null);$('reset').disabled=!canPlay();$('next').hidden=raceMode||!state.won||index===LEVELS.length-1;
 document.querySelectorAll('[data-dir]').forEach(b=>b.disabled=!canPlay()||state.won||state.lost||changed);
 $('progress').textContent=Object.keys(progress).length+'/'+LEVELS.length+' 완료';
 const levels=$('levels');for(let i=0;i<LEVELS.length;i++){
 let b=levels.querySelector('[data-level="'+i+'"]');if(!b){b=document.createElement('button');b.dataset.level=i;b.addEventListener('click',()=>{if(!raceMode)setStage(i);});levels.append(b);}
 b.disabled=raceMode;b.textContent=String(i+1).padStart(2,'0')+(LEVELS[i].conditional?' IF':'')+(progress[LEVELS[i].id]?' ✓':'');b.classList.toggle('done',Boolean(progress[LEVELS[i].id]));b.setAttribute('aria-label','스테이지 '+(i+1)+' '+LEVELS[i].name+(progress[LEVELS[i].id]?', 완료':''));if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
 }
 renderStatus();
 if(emit&&raceMode)window.dispatchEvent(new Event('formwheel-puzzle-progress'));
}
document.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>step(b.dataset.dir)));
$('law-apply').addEventListener('click',applyDraft);$('law-cancel').addEventListener('click',()=>{if(!canEdit())return;resetDraft();notice='단어 배치를 현재 법칙으로 초기화했어요.';render();});
$('reset').addEventListener('click',()=>{if(canPlay())setStage(index);});$('undo').addEventListener('click',undo);$('next').addEventListener('click',()=>{if(!raceMode&&canPlay())setStage(index+1);});
const input={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right'};
input.ArrowRight='right';input.KeyD='right';
document.addEventListener('keydown',e=>{if(!canPlay()||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;if(input[e.code]){e.preventDefault();step(input[e.code]);}else if(e.code==='KeyZ'){e.preventDefault();undo();}else if(e.code==='KeyR'){e.preventDefault();if(canPlay())setStage(index);}});
if(raceMode)window.FormwheelPuzzleRace={
 stageCount:LEVELS.length,stageOrder:[...OFFICIAL_STAGE_ORDER],stageLabels:[...WIRE_LABELS],ready:()=>true,
 getProgress:()=>({stage:wireId(level),moves:state.moves,revisions:state.revisions,won:state.won}),
 setStage:i=>{if(!Number.isInteger(i)||i<0||i>=LEVELS.length)return false;setStage(OFFICIAL_STAGE_ORDER.indexOf(i));return true;},
 setLocked:value=>{raceLocked=value!==false;render(false);return raceLocked;}
};
render();
