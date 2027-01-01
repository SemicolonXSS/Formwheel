import {buildStageLink,readStageLink,shareStageLink} from './stage-challenge.mjs?v=2';
import {STAGES,MAX_HP,ACTIONS,tileAt,startGame,nextAction,laserActive,laserWarning,monsterMoves,readProgress,unlocked,record,selectedStage,saveSelectedStage,decoyTargets} from './grid-expedition.mjs?v=20261229-grid-free-layout';
import {BOSSES,SYMBOLS,PALETTE,blankDraft,demoDraft,buildCustom,readDraft,saveDraft,exportDraft,importDraft,bossName,bossNext,readBossRuns,recordBoss} from './grid-lab.mjs?v=20261229-grid-free-layout';
import {DECOY_STAGES,readDecoyRuns,recordDecoy,selectedDecoy,saveSelectedDecoy} from './grid-decoy.mjs?v=20261229-grid-free-layout';
const $=id=>document.getElementById(id);
const sprite={
 player:'<rect x="5" y="6" width="22" height="21" rx="7" fill="#4df2cb"/><circle cx="16" cy="5" r="2.6" fill="#d7fff5"/><path d="M16 7v4" stroke="#dafaf0" stroke-width="2"/><rect x="9" y="12" width="14" height="8" rx="4" fill="#102d3c"/><circle cx="12.5" cy="16" r="1.6" fill="#fff"/><circle cx="19.5" cy="16" r="1.6" fill="#fff"/><path d="M10 26v3m12-3v3" stroke="#56d6c2" stroke-width="3" stroke-linecap="round"/>',
 foe:'<path d="M6 24V13a10 10 0 0 1 20 0v11l-4-3-3 5-3-4-3 4-3-5Z" fill="#ff82a5"/><path d="M4 13h24" stroke="#ffd4dc" stroke-width="2" stroke-linecap="round"/><rect x="9" y="11" width="14" height="8" rx="4" fill="#402b50"/><circle cx="12.5" cy="15" r="1.7" fill="#fff"/><circle cx="19.5" cy="15" r="1.7" fill="#fff"/>',
 key:'<circle cx="12" cy="12" r="6" fill="none" stroke="#a4c7ff" stroke-width="4"/><path d="m16 16 10 10m-5-5 3-3m0 6 3-3" stroke="#a4c7ff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#fff"/>',
 gate:'<rect x="5" y="4" width="22" height="24" rx="3" fill="#344f90" stroke="#9db8ff" stroke-width="2"/><path d="M10 8h12v16H10z" fill="#253b70"/><path d="M13 16v-3a3 3 0 0 1 6 0v3" fill="none" stroke="#d9e7ff" stroke-width="2"/><rect x="12" y="15" width="8" height="7" rx="2" fill="#a4c7ff"/>',
 potion:'<path d="M12 5h8v6l7 10a5 5 0 0 1-4 7H9a5 5 0 0 1-4-7l7-10z" fill="#d2fff1" stroke="#4df2cb" stroke-width="2"/><path d="M9 20h14l2 3q1 3-3 3H10q-4 0-3-3z" fill="#35b6a1"/><rect x="11" y="3" width="10" height="4" rx="1" fill="#4df2cb"/><path d="M16 21v4m-2-2h4" stroke="#fff" stroke-width="1.5"/>',
 trap:'<path d="M16 4 28 26H4Z" fill="#ffb795" stroke="#ffd7c6" stroke-width="1.5"/><path d="m18 8-6 11h5l-3 7 8-12h-5z" fill="#532c4f"/>',
 exit:'<rect x="5" y="4" width="22" height="24" rx="7" fill="#205b4d" stroke="#6df4c2" stroke-width="2"/><path d="m7 16 18 0m-7-6 6 6-6 6" stroke="#d9fff0" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
};
const svg=name=>sprite[name]?'<svg viewBox="0 0 32 32" aria-hidden="true">'+sprite[name]+'</svg>':'';
let storage;try{storage=localStorage}catch{}
// An explicit FORM GROUP launch is practice-only and fail-closed, even if
// the group link is stale or the online adapter cannot connect.
const params=new URLSearchParams(location.search),groupRace=params.get('fwGroupAuto')==='1';
const groupGuest=params.get('fwGroupGuest'),groupHost=params.get('fwGroupHost'),groupSide=params.get('fwGroupSide'),groupKey=/^[A-Za-z0-9_-]{1,128}$/;
const validGroupLink=groupRace&&['host','guest'].includes(groupSide)&&(groupGuest==='code'||(groupKey.test(groupGuest||'')&&groupKey.test(groupHost||'')));
let groupLocked=groupRace;
const progress=readProgress(storage),bossRuns=readBossRuns(storage),decoyRuns=readDecoyRuns(storage);const genesis=groupRace?null:window.FormGenesis?.current('grid'),challenge=groupRace||genesis?null:readStageLink('grid',location.search,{stageCount:STAGES.length});let index=groupRace?0:selectedStage(progress,storage),stage,state,tiles=[],lastRecord=false,mode=groupRace?'group':'campaign',bossIndex=0,decoyIndex=selectedDecoy(storage),aiming=false,customStage=null;
let draft=readDraft(storage),paintSymbol='#',validationWorker=null,validationId=0,validationTimer=null;
function setMode(next){mode=next;aiming=false;if(!groupRace&&!genesis&&!challenge){try{const url=new URL(location.href);if(next==='decoy')url.searchParams.set('mode','decoy');else if(url.searchParams.get('mode')==='decoy')url.searchParams.delete('mode');if(url.href!==location.href)history.replaceState(null,'',url)}catch{}}$('grid-play').hidden=next==='editor';$('grid-lab').hidden=next!=='editor';for(const n of ['campaign','boss','decoy','editor'])$('mode-'+n).setAttribute('aria-pressed',String(n===(next==='custom'?'editor':next)));$('stage-picker').hidden=next==='custom'||next==='genesis'||next==='challenge'||next==='group';$('back-editor').hidden=next!=='custom'}
function startStage(selected,message){aiming=false;$('result').querySelector('[data-fw-result-card]')?.remove();stage=selected;state=startGame(stage);lastRecord=false;buildBoard();render();$('status').classList.remove('bad');$('status').textContent=message}
function chooseBoss(n){if(groupRace||genesis||challenge||!Number.isInteger(n)||n<0||n>=BOSSES.length)return;setMode('boss');bossIndex=n;startStage(BOSSES[n].stage,'보스 도전 · '+BOSSES[n].description)}
function chooseDecoy(n){if(groupRace||genesis||challenge||!Number.isInteger(n)||n<0||n>=DECOY_STAGES.length)return;setMode('decoy');decoyIndex=n;saveSelectedDecoy(storage,n);const d=DECOY_STAGES[n];startStage(d.stage,'SIGNAL DECOY · '+d.description)}
function toggleDecoyAim(){
 if(mode!=='decoy'||state.outcome!=='playing')return;
 if(aiming){aiming=false;render();$('decoy-aim').focus();return}
 if(!decoyTargets(stage,state).length)return;
 aiming=true;render();$('status').textContent='설치 위치를 선택하세요. 강조된 칸을 탭하거나 Tab으로 이동한 뒤 Enter를 누르세요.';
}
$('decoy-aim').addEventListener('click',toggleDecoyAim);
function openEditor(){if(groupRace||genesis||challenge)return;setMode('editor');syncLab();drawLab()}
function startCustom(){if(groupRace)return;try{customStage=buildCustom(currentDraft());setMode('custom');startStage(customStage,'제작 맵 테스트 · 정식 기록에 반영되지 않습니다.')}catch(e){labMessage(e.message)}}
function startChallenge(){index=challenge.stage-1;setMode('challenge');startStage(STAGES[index],'친구의 스테이지 도전 · 캠페인 기록 미반영')}
function startGenesis(){if(!window.FormGenesis?.current('grid'))return;index=genesis.bonus?0:1;setMode('genesis');startStage(STAGES[index],'GENESIS · '+(genesis.bonus?'쉬운 코스':'기본 코스')+' · 캠페인 기록 미반영')}
function restart(){if(groupRace){if(!groupLocked&&state.outcome!=='clear')startStage(STAGES[index],'같은 스테이지 재도전 · 그룹 경과 시간은 유지됩니다.');return}if(mode==='genesis')startGenesis();else if(mode==='challenge')startChallenge();else if(mode==='campaign')chooseStage(index);else if(mode==='boss')chooseBoss(bossIndex);else if(mode==='decoy')chooseDecoy(decoyIndex);else if(mode==='custom'&&customStage)startStage(customStage,'제작 맵 재시작 · 정식 기록 미반영')}
function labMessage(message){$('lab-status').textContent=message}
function invalidate(){validationId++;if(validationWorker)validationWorker.terminate();validationWorker=null;clearTimeout(validationTimer);$('lab-validate').disabled=false;labMessage('맵 수정됨 · 다시 검사해 주세요.')}
function currentDraft(){return {...draft,turnLimit:Number($('lab-turns').value),startHp:Number($('lab-hp').value),startPotions:Number($('lab-potions').value)}}
function persistLab(){if(groupRace)return;draft=currentDraft();saveDraft(storage,draft)}
function syncLab(){$('lab-size').value=String(draft.rows.length);$('lab-turns').value=String(draft.turnLimit);$('lab-hp').value=String(draft.startHp);$('lab-potions').value=String(draft.startPotions)}
function replaceDraft(next){draft=next;syncLab();drawLab();persistLab();invalidate()}
function drawLab(){
 const board=$('lab-board'),n=draft.rows.length;board.style.setProperty('--cols',n);board.replaceChildren(...draft.rows.flatMap((row,y)=>[...row].map((c,x)=>{
 const b=document.createElement('button');b.type='button';b.dataset.symbol=c;b.textContent=PALETTE[c];b.setAttribute('aria-label',(y+1)+'행 '+(x+1)+'열 '+SYMBOLS[c]);
 const border=x===0||y===0||x===n-1||y===n-1;b.disabled=border;
 b.addEventListener('click',()=>{const rows=draft.rows.map(r=>[...r]);if(paintSymbol==='S'||paintSymbol==='E')for(const r of rows)for(let i=0;i<r.length;i++)if(r[i]===paintSymbol)r[i]='.';rows[y][x]=paintSymbol;draft.rows=rows.map(r=>r.join(''));persistLab();invalidate();drawLab();board.children[y*n+x]?.focus({preventScroll:true})});return b
 })));
}
function validateLab(){
 if(groupRace)return;invalidate();let clean;try{clean=currentDraft();buildCustom(clean);persistLab()}catch(e){labMessage(e.message);return}
 const id=validationId;$('lab-validate').disabled=true;labMessage('실제 턴 엔진으로 경로 검사 중…');
 try{validationWorker=new Worker(new URL('./grid-lab-worker.mjs?v=20261229-grid-free-layout',import.meta.url),{type:'module'});
  validationWorker.onmessage=({data})=>{if(data.id!==id||id!==validationId)return;const r=data.result;labMessage(data.error|| (r.status==='solved'?'✓ 클리어 검증 완료 · '+r.turns+'턴, 남은 체력 '+r.hp+' · 실제 경로 재실행 확인':r.status==='impossible'?'✕ 클리어 불가능 · '+r.reason:'검증 한도 · '+r.reason));validationWorker?.terminate();validationWorker=null;clearTimeout(validationTimer);$('lab-validate').disabled=false};
  validationWorker.onerror=()=>{if(id!==validationId)return;labMessage('검증기를 실행하지 못했어요. 테스트 플레이는 가능합니다.');validationWorker?.terminate();validationWorker=null;clearTimeout(validationTimer);$('lab-validate').disabled=false};
  validationTimer=setTimeout(()=>{if(id!==validationId)return;validationWorker?.terminate();validationWorker=null;labMessage('시간 제한으로 검증을 완료하지 못했어요. 불가능으로 판정하지 않았습니다.');$('lab-validate').disabled=false},20000);
  validationWorker.postMessage({id,draft:clean});
 }catch{labMessage('검증기를 실행하지 못했어요. 테스트 플레이는 가능합니다.');$('lab-validate').disabled=false}
}
for(const [symbol,label] of Object.entries(SYMBOLS)){const b=document.createElement('button');b.type='button';b.textContent=PALETTE[symbol]+' '+label;b.dataset.palette=symbol;b.setAttribute('aria-pressed',String(symbol===paintSymbol));b.addEventListener('click',()=>{paintSymbol=symbol;document.querySelectorAll('[data-palette]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.palette===symbol)))});$('lab-palette').append(b)}
$('lab-blank').addEventListener('click',()=>replaceDraft(blankDraft(Number($('lab-size').value))));$('lab-demo').addEventListener('click',()=>replaceDraft(demoDraft()));
for(const id of ['lab-turns','lab-hp','lab-potions'])$(id).addEventListener('change',()=>{persistLab();invalidate()});
$('lab-validate').addEventListener('click',validateLab);$('lab-play').addEventListener('click',startCustom);
$('lab-export').addEventListener('click',()=>{try{$('lab-json').value=exportDraft(currentDraft());labMessage('JSON 생성 완료 · 복사하거나 파일로 저장할 수 있어요.')}catch(e){labMessage(e.message)}});
$('lab-import').addEventListener('click',()=>{try{replaceDraft(importDraft($('lab-json').value));labMessage('맵 가져오기 완료 · 실제 클리어 검사 전입니다.')}catch(e){labMessage(e.message)}});
$('lab-download').addEventListener('click',()=>{try{const url=URL.createObjectURL(new Blob([exportDraft(currentDraft())],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='grid-map.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);labMessage('맵 JSON 내보내기 완료.')}catch(e){labMessage(e.message)}});
$('lab-file').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>8192)throw Error('맵 파일은 8KB 이하여야 합니다.');replaceDraft(importDraft(await f.text()));labMessage('맵 파일 가져오기 완료 · 검사 전.')}catch(err){labMessage(err.message)}finally{e.target.value=''}});
$('mode-campaign').addEventListener('click',()=>chooseStage(index));$('mode-boss').addEventListener('click',()=>chooseBoss(bossIndex));$('mode-decoy').addEventListener('click',()=>chooseDecoy(decoyIndex));$('mode-editor').addEventListener('click',openEditor);$('back-editor').addEventListener('click',openEditor);

const names=['SIGNAL · 신호 침투','CROSS FIRE · 교차 사격','CORE LOCK · 코어 봉쇄'];
const titleText={wall:'벽',floor:'이동 가능',exit:'탈출구',key:'액세스 키',gate:'잠긴 게이트',potion:'회복 포션',trap:'전기 함정'};
function chooseStage(n){if(groupRace||genesis||challenge||!Number.isInteger(n)||n<0||n>unlocked(progress))return;setMode('campaign');index=n;saveSelectedStage(progress,index,storage);const selected=STAGES[index];startStage(selected,'미로 진입 · 키 '+selected.keys.length+'개와 게이트 '+selected.gates.length+'개를 확보하세요.')}
function buildBoard(){
 const board=$('board');board.style.setProperty('--cols',stage.w);
 tiles=Array.from({length:stage.map.length},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.className='tile';b.tabIndex=-1;b.dataset.tile=String(i);
 b.addEventListener('click',()=>{
 if(groupRace&&groupLocked)return;
 if(aiming&&mode==='decoy'){
  if(!decoyTargets(stage,state).includes(i)){$('status').textContent='강조된 빈 칸에만 신호를 설치할 수 있습니다.';return}
  act({type:'decoy',tile:i});return;
 }
 const delta=i-state.pos;let a;
 if(delta===-stage.w)a='up';else if(delta===stage.w)a='down';else if(delta===-1&&Math.floor(i/stage.w)===Math.floor(state.pos/stage.w))a='left';else if(delta===1&&Math.floor(i/stage.w)===Math.floor(state.pos/stage.w))a='right';
 if(a)act(a);else if(state.outcome==='playing')$('status').textContent='현재 위치의 인접 칸을 선택하세요.';
 });
 return b
 });board.replaceChildren(...tiles)
}
function render(){
 const chapter=Math.floor(index/10),pad=String(index+1).padStart(2,'0'),select=$('stage-select');
 $('grid-stage-share').hidden=!['campaign','challenge'].includes(mode);
 if(mode==='group'){$('chapter').textContent='FORM GROUP · 같은 스테이지 경쟁';$('stage').textContent='STAGE '+pad+' / '+STAGES.length;$('stage-description').textContent='같은 미로에서 먼저 탈출하면 승리합니다. 개인 기록에는 반영되지 않아요.'}
 else if(mode==='challenge'){$('chapter').textContent='FRIEND CHALLENGE';$('stage').textContent='STAGE '+pad;$('stage-description').textContent='친구와 같은 맵 · 일반 기록 미반영'}
 else if(mode==='genesis'){$('chapter').textContent='GENESIS · 연계 도전';$('stage').textContent='STAGE '+pad;$('stage-description').textContent='지정 코스 · 일반 기록 미반영';}
 else if(mode==='campaign'){
  $('chapter').textContent='CHAPTER '+String(chapter+1).padStart(2,'0')+' · '+names[chapter].split(' · ')[0]+(index<7?' · 입문':index<20?' · 도전':' · 고난도');
  $('stage').textContent=names[chapter].split(' · ')[1]+' · '+pad+' / '+STAGES.length;
  $('stage-description').textContent='열쇠를 수집하고 모든 게이트를 개방하세요. 센티널이 추적합니다.';
  if(select.dataset.mode!=='campaign'||select.options.length!==unlocked(progress)+1)select.replaceChildren(...Array.from({length:unlocked(progress)+1},(_,i)=>new Option('STAGE '+String(i+1).padStart(2,'0'),String(i))));select.dataset.mode='campaign';select.value=String(index);
 }else if(mode==='boss'){
  const boss=BOSSES[bossIndex];$('chapter').textContent='BOSS CHALLENGE · '+(bossIndex+1)+' / '+BOSSES.length;$('stage').textContent=boss.name;$('stage-description').textContent=boss.description;
  if(select.dataset.mode!=='boss')select.replaceChildren(...BOSSES.map((b,i)=>new Option('BOSS '+(i+1),String(i))));select.dataset.mode='boss';select.value=String(bossIndex);
 }else if(mode==='decoy'){
  const d=DECOY_STAGES[decoyIndex];$('chapter').textContent='SIGNAL DECOY · '+(decoyIndex+1)+' / '+DECOY_STAGES.length;$('stage').textContent=d.name;$('stage-description').textContent=d.description;
  if(select.dataset.mode!=='decoy')select.replaceChildren(...DECOY_STAGES.map((d,i)=>new Option('DECOY '+(i+1),String(i))));select.dataset.mode='decoy';select.value=String(decoyIndex);
 }else{$('chapter').textContent='GRID LAB · TEST';$('stage').textContent='제작 맵 테스트';$('stage-description').textContent='공식 캠페인 및 보스 기록과 완전히 분리됩니다.'}
 $('hp').textContent=state.hp+' / '+MAX_HP;
 $('energy-bars').replaceChildren(...Array.from({length:MAX_HP},(_,i)=>{const span=document.createElement('span');if(i<state.hp)span.className='full';return span}));
 $('turns').textContent=Math.max(0,stage.turnLimit-state.turn)+' / '+stage.turnLimit;
 $('turn-stat').classList.toggle('critical',stage.turnLimit-state.turn<=7);
 const gates=stage.gates.filter((_,i)=>state.gates&(1<<i)).length;
 $('keys').textContent=gates+' / '+stage.gates.length;
 $('gate-info').textContent='보유 키 '+state.keyCount+' · 회수 '+stage.keys.filter((_,i)=>state.keys&(1<<i)).length+' / '+stage.keys.length;
 $('monster-info').textContent=stage.foes.some(f=>f.pattern)?stage.foes.map(f=>bossName(f)+' · 다음 '+bossNext(f,state.turn+1)).join(' / '):'센티널 '+stage.foes.length+'기 · 다음 행동 '+stage.foes.filter(f=>monsterMoves(f,state.turn+1)).length+'기';
 $('decoy-panel').hidden=mode!=='decoy';
 const targets=new Set(mode==='decoy'?decoyTargets(stage,state):[]);
 if(!targets.size)aiming=false;
 $('decoy-aim').setAttribute('aria-pressed',String(aiming));
 $('decoy-aim').textContent=aiming?'설치 취소':'◉ 신호 설치 · F';
 $('decoy-aim').disabled=mode!=='decoy'||!targets.size;
 $('decoy-supply').textContent=mode==='decoy'?'미끼 ×'+state.decoys+(state.decoy?' · 유인 '+state.decoy.remaining+'턴 남음':''):'';
 $('decoy-help').textContent=state.decoy?'센티널이 신호를 추적합니다. 남은 턴 동안 다른 길로 이동하세요.':aiming?'강조 칸을 선택 · Esc 취소':'3칸 이내 도달 가능한 빈 칸 · 3턴 동안 유인 · 설치 턴 소모 없음';
 $('potion').textContent='포션 ×'+state.potions+' · P · 최대 +2';
 $('potion').disabled=groupLocked||state.outcome!=='playing'||state.potions===0||state.hp===MAX_HP;
 document.querySelectorAll('.control-grid button').forEach(b=>b.disabled=groupLocked||state.outcome!=='playing');
 $('reset').disabled=groupRace&&(groupLocked||state.outcome==='clear');
 $('next-stage').hidden=groupRace||state.outcome!=='clear'||mode==='custom'||mode==='genesis'||mode==='challenge'||(mode==='campaign'?index===STAGES.length-1:mode==='decoy'?decoyIndex===DECOY_STAGES.length-1:bossIndex===BOSSES.length-1);
 $('result').hidden=state.outcome==='playing';$('result').classList.toggle('fail',state.outcome==='failed');
 if(state.outcome!=='playing'){
 $('result-title').textContent=state.outcome==='clear'?(mode==='group'?'STAGE CLEAR · 그룹 스테이지 탈출!':mode==='custom'?'LAB CLEAR · 제작 맵 검증 성공!':mode==='boss'?'BOSS CLEAR · 보스 구역 탈출!':mode==='decoy'?'DECOY CLEAR · 신호 구역 탈출!':index===STAGES.length-1?'CAMPAIGN CLEAR · 모든 구역 탈출!':'STAGE CLEAR · 탈출 성공!'):'SIGNAL LOST · 도전 실패';
 $('result-detail').textContent=state.outcome==='clear'?state.turn+'턴 · 남은 에너지 '+state.hp+(lastRecord?' · 새 기록!':''):(state.hp===0?'에너지가 소진되었습니다.':'제한 턴을 모두 사용했습니다.')+' 재시작으로 다시 도전하세요.';
 }
 const rec=mode==='campaign'?progress.runs[index]:mode==='boss'?bossRuns[bossIndex]:mode==='decoy'?decoyRuns[decoyIndex]:null;
 $('best-steps').textContent=mode==='group'?'그룹 도전 · 개인 기록 없음':mode==='challenge'?'친구 도전 · 일반 기록 없음':mode==='genesis'?'연계 도전 · 일반 기록 없음':mode==='custom'?'제작 맵 · 공식 기록 없음':rec?'최고 기록 '+rec.turns+'턴 · 에너지 '+rec.hp:'기록 없음';
 const count=Object.keys(mode==='decoy'?decoyRuns:mode==='boss'?bossRuns:progress.runs).length,total=mode==='decoy'?DECOY_STAGES.length:mode==='boss'?BOSSES.length:STAGES.length;$('campaign-progress').style.width=(mode==='custom'||mode==='genesis'||mode==='challenge'||mode==='group')?'0%':count/total*100+'%';$('campaign-caption').textContent=mode==='group'?'그룹에서 플레이한 기록은 캠페인에 저장되지 않아요.':mode==='challenge'?'친구 도전의 기록은 캠페인에 반영하지 않아요.':mode==='genesis'?'연계 도전은 캠페인 기록을 저장하지 않아요.':mode==='custom'?'테스트 플레이는 기록을 저장하지 않아요.':(mode==='boss'?'보스 챌린지':mode==='decoy'?'신호 유인 기록':'새 캠페인 기록')+' '+count+' / '+total;
 $('legacy-record').textContent=mode==='campaign'&&progress.legacy[index]?'이전 GRID 기록: '+progress.legacy[index]+'걸음 (보존, 새 캠페인과 별도)':'';
 const current=new Set(),warn=new Set(),vertical=new Set(),horizontal=new Set(),beamTrack=new Set();
 for(const l of stage.lasers){for(const i of l.cells){beamTrack.add(i);(l.orientation==='v'?vertical:horizontal).add(i);if(laserActive(l,state.turn))current.add(i);if(laserWarning(l,state.turn))warn.add(i)}}
 const px=state.pos%stage.w,py=Math.floor(state.pos/stage.w);
 for(let i=0;i<tiles.length;i++){
 const b=tiles[i],type=tileAt(stage,state,i),player=i===state.pos,foeIndex=state.foes.indexOf(i),foe=foeIndex>=0,boss=foe&&stage.foes[foeIndex].pattern,near=Math.abs(px-i%stage.w)+Math.abs(py-Math.floor(i/stage.w))===1;
 const cls=['tile',type];if(type==='exit'&&gates<stage.gates.length)cls.push('locked');if(near)cls.push('adjacent');if(player)cls.push('player');if(foe)cls.push('foe');if(boss)cls.push('boss');if(beamTrack.has(i))cls.push('laser-track');if(current.has(i))cls.push('hazard-active');if(warn.has(i))cls.push('hazard-warning');if(vertical.has(i))cls.push('laser-v');if(vertical.has(i)&&horizontal.has(i))cls.push('hazard-both');if(state.decoy?.tile===i)cls.push('decoy-live');if(aiming&&targets.has(i))cls.push('decoy-target');
 b.className=cls.join(' ');const name=player?'player':foe?'foe':type;if(b.dataset.sprite!==name){b.innerHTML=svg(name);b.dataset.sprite=name}
 const info=[(Math.floor(i/stage.w)+1)+'행 '+(i%stage.w+1)+'열',player?'현재 위치':foe?bossName(stage.foes[foeIndex]):titleText[type]];if(beamTrack.has(i)&&!warn.has(i)&&!current.has(i))info.push('레이저 구간 · 대기 중');if(warn.has(i))info.push('다음 턴 레이저 발사');if(current.has(i))info.push('현재 레이저 발사');if(type==='exit'&&gates<stage.gates.length)info.push('게이트 개방 필요');
 if(state.decoy?.tile===i)info.push('활성 신호 미끼 · '+state.decoy.remaining+'턴');if(aiming&&targets.has(i))info.push('신호 설치 가능');
 b.setAttribute('aria-label',info.join(' · '));b.title=info.join(' · ');b.disabled=groupLocked;
 b.tabIndex=!groupLocked&&(aiming?targets.has(i):player)?0:-1;
 }
 if(groupRace)window.dispatchEvent(new Event('formwheel-puzzle-progress'));
}
function act(action){
 if(groupLocked||mode==='editor'||state.outcome!=='playing')return;aiming=false;const prev=state;state=nextAction(stage,state,action);
 if(state.outcome==='clear'&&prev.outcome==='playing'){
 lastRecord=mode==='campaign'?record(progress,index,state,storage):mode==='boss'?recordBoss(bossRuns,bossIndex,state,storage):mode==='decoy'?recordDecoy(decoyRuns,decoyIndex,state,storage):false;
 if(mode==='genesis')window.FormGenesis?.complete('grid',{metric:state.turn,clean:state.hp>=3});
 if(!groupRace){
 const completed=state,detail=mode==='custom'?'제작 맵 테스트':mode==='boss'?'BOSS '+(bossIndex+1):mode==='decoy'?'DECOY '+(decoyIndex+1):'STAGE '+(index+1);
 const recordCard={game:'GRID',detail,stats:[['턴',state.turn+'턴'],['남은 에너지',String(state.hp)]],url:['campaign','challenge'].includes(mode)?buildStageLink('grid',{stage:index+1}):'https://semicolonxss.github.io/Formwheel/grid.html',practice:mode==='custom'||mode==='genesis'||mode==='challenge'};
 import('./form-result-card.mjs?v=2').then(m=>{if(state===completed&&state.outcome==='clear')m.mountResultCard($('result'),recordCard)}).catch(()=>{});
 }
 }
 render();$('status').textContent=state.events.join(' · ')||'이동';$('status').classList.toggle('bad',state.hp<prev.hp||state.outcome==='failed');
 // If keyboard was focused on a tile, keep the roving focus on the player.
 if(document.activeElement?.matches('.tile'))tiles[state.pos]?.focus({preventScroll:true});
}
$('stage-select').addEventListener('change',e=>mode==='boss'?chooseBoss(Number(e.target.value)):mode==='decoy'?chooseDecoy(Number(e.target.value)):chooseStage(Number(e.target.value)));
$('reset').addEventListener('click',restart);
$('next-stage').addEventListener('click',()=>{if(state.outcome==='clear'){if(mode==='campaign'&&index<STAGES.length-1)chooseStage(index+1);else if(mode==='boss'&&bossIndex<BOSSES.length-1)chooseBoss(bossIndex+1);else if(mode==='decoy'&&decoyIndex<DECOY_STAGES.length-1)chooseDecoy(decoyIndex+1)}});
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
const keyboard={ArrowUp:'up',w:'up',ArrowLeft:'left',a:'left',ArrowDown:'down',s:'down',ArrowRight:'right',d:'right',q:'wait',p:'potion'};
document.addEventListener('keydown',e=>{
 if(groupLocked||mode==='editor'||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.repeat||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;
 const key=e.key.length===1?e.key.toLowerCase():e.key;
 if(key==='f'&&mode==='decoy'){e.preventDefault();toggleDecoyAim();if(aiming)tiles.find(b=>b.classList.contains('decoy-target'))?.focus({preventScroll:true})}
 else if(key==='Escape'&&aiming){e.preventDefault();toggleDecoyAim()}
 else if(key==='r'){e.preventDefault();restart()}
 else if(Object.hasOwn(keyboard,key)){e.preventDefault();act(keyboard[key])}
 else if(e.code==='Space'&&(!e.target.closest('button,a')||e.target.matches('.tile')&&!aiming)){e.preventDefault();act('potion')}
});
$('grid-stage-share').onclick=()=>shareStageLink(['campaign','challenge'].includes(mode)?buildStageLink('grid',{stage:index+1}):null,t=>$('status').textContent=t);
if(groupRace){
 // The shared room selects any one of the exact same 30 campaign maps.
 // No normal-mode controls or storage writes are allowed in this session.
 document.querySelector('.grid-modes').hidden=true;
 for(const n of ['campaign','boss','decoy','editor'])$('mode-'+n).disabled=true;
 const message=document.createElement('p');message.id='grid-group-state';message.className='status';message.setAttribute('role','status');message.setAttribute('aria-live','polite');message.textContent='그룹 대전 연결 대기 · 상대와 시작 시간을 맞추고 있어요.';
 $('grid-play').before(message);
 const returnLink=document.createElement('a');returnLink.href='/Formwheel/group.html';returnLink.textContent='← 그룹으로 돌아가기';message.after(returnLink);
 setMode('group');startStage(STAGES[index],'상대와 동시에 시작할 때까지 기다려 주세요.');
 window.FormwheelPuzzleRace=Object.freeze({
  stageCount:STAGES.length,
  ready:()=>true,
  getProgress:()=>({stage:index,moves:state.turn,revisions:0,won:state.outcome==='clear'}),
  setStage(n){if(!Number.isInteger(n)||n<0||n>=STAGES.length)return false;index=n;startStage(STAGES[index],groupLocked?'상대와 동시에 시작할 때까지 기다려 주세요.':'그룹 스테이지 시작 · 먼저 탈출하세요!');return true},
  setLocked(value){const next=value!==false;if(groupLocked===next)return true;groupLocked=next;render();message.textContent=groupLocked?'그룹 대전 연결 대기 · 이동이 잠겨 있어요.':'그룹 대전 진행 중 · 같은 스테이지 먼저 탈출하기';return true}
 });
 if(validGroupLink)import('../shared/puzzle-race-group.mjs?v=20261230-puzzle-race').then(()=>import('../shared/group-beta.js?v=20270101-group-recovery')).catch(()=>{window.FormwheelPuzzleRace.setLocked(true);message.textContent='그룹 연결을 불러오지 못했어요. 그룹으로 돌아가 다시 시도하세요.'});
 else message.textContent='잘못된 그룹 링크입니다. 그룹으로 돌아가 다시 참가하세요.';
}else if(genesis||challenge){for(const n of ['campaign','boss','decoy','editor'])$('mode-'+n).disabled=true;if(genesis)startGenesis();else{const back=document.createElement('a');back.href='./grid.html';back.textContent='일반 캠페인으로 돌아가기';$('grid-stage-share').after(back);startChallenge()}}else if(new URLSearchParams(location.search).get('mode')==='decoy')chooseDecoy(decoyIndex);else chooseStage(selectedStage(progress,storage));
