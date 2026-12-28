import {STAGES,MAX_HP,ACTIONS,tileAt,startGame,nextAction,laserActive,laserWarning,monsterMoves,readProgress,unlocked,record,selectedStage,saveSelectedStage} from './grid-expedition.mjs?v=20261228-stage-ramp';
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
const progress=readProgress(storage);let index=0,stage,state,tiles=[],lastRecord=false;
const names=['SIGNAL · 신호 침투','CROSS FIRE · 교차 사격','CORE LOCK · 코어 봉쇄'];
const titleText={wall:'벽',floor:'이동 가능',exit:'탈출구',key:'액세스 키',gate:'잠긴 게이트',potion:'회복 포션',trap:'전기 함정'};
function chooseStage(n){if(!Number.isInteger(n)||n<0||n>unlocked(progress))return;index=n;saveSelectedStage(progress,index,storage);stage=STAGES[index];state=startGame(stage);lastRecord=false;buildBoard();render();$('status').classList.remove('bad');$('status').textContent='미로 진입 · 키 '+stage.keys.length+'개와 게이트 '+stage.gates.length+'개를 확보하세요.'}
function buildBoard(){
 const board=$('board');board.style.setProperty('--cols',stage.w);
 tiles=Array.from({length:stage.map.length},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.className='tile';b.tabIndex=-1;b.dataset.tile=String(i);
 b.addEventListener('click',()=>{
 const delta=i-state.pos;let a;
 if(delta===-stage.w)a='up';else if(delta===stage.w)a='down';else if(delta===-1&&Math.floor(i/stage.w)===Math.floor(state.pos/stage.w))a='left';else if(delta===1&&Math.floor(i/stage.w)===Math.floor(state.pos/stage.w))a='right';
 if(a)act(a);else if(state.outcome==='playing')$('status').textContent='현재 위치의 인접 칸을 선택하세요.';
 });
 return b
 });board.replaceChildren(...tiles)
}
function render(){
 const chapter=Math.floor(index/10),pad=String(index+1).padStart(2,'0');
 $('chapter').textContent='CHAPTER '+String(chapter+1).padStart(2,'0')+' · '+names[chapter].split(' · ')[0]+(index<7?' · 입문':index<20?' · 도전':' · 고난도');
 $('stage').textContent=names[chapter].split(' · ')[1]+' · '+pad+' / '+STAGES.length;
 const select=$('stage-select');if(select.options.length!==unlocked(progress)+1)select.replaceChildren(...Array.from({length:unlocked(progress)+1},(_,i)=>new Option('STAGE '+String(i+1).padStart(2,'0'),String(i))));select.value=String(index);
 $('hp').textContent=state.hp+' / '+MAX_HP;
 $('energy-bars').replaceChildren(...Array.from({length:MAX_HP},(_,i)=>{const span=document.createElement('span');if(i<state.hp)span.className='full';return span}));
 $('turns').textContent=Math.max(0,stage.turnLimit-state.turn)+' / '+stage.turnLimit;
 $('turn-stat').classList.toggle('critical',stage.turnLimit-state.turn<=7);
 const gates=stage.gates.filter((_,i)=>state.gates&(1<<i)).length;
 $('keys').textContent=gates+' / '+stage.gates.length;
 $('gate-info').textContent='보유 키 '+state.keyCount+' · 회수 '+stage.keys.filter((_,i)=>state.keys&(1<<i)).length+' / '+stage.keys.length;
 $('monster-info').textContent='센티널 '+stage.foes.length+'기 · 다음 행동 '+stage.foes.filter(f=>monsterMoves(f,state.turn+1)).length+'기';
 $('potion').textContent='포션 ×'+state.potions+' · P · 최대 +2';
 $('potion').disabled=state.outcome!=='playing'||state.potions===0||state.hp===MAX_HP;
 document.querySelectorAll('.control-grid button').forEach(b=>b.disabled=state.outcome!=='playing');
 $('next-stage').hidden=state.outcome!=='clear'||index===STAGES.length-1;
 $('result').hidden=state.outcome==='playing';$('result').classList.toggle('fail',state.outcome==='failed');
 if(state.outcome!=='playing'){
 $('result-title').textContent=state.outcome==='clear'?(index===STAGES.length-1?'CAMPAIGN CLEAR · 모든 구역 탈출!':'STAGE CLEAR · 탈출 성공!'):'SIGNAL LOST · 도전 실패';
 $('result-detail').textContent=state.outcome==='clear'?state.turn+'턴 · 남은 에너지 '+state.hp+(lastRecord?' · 새 기록!':''):(state.hp===0?'에너지가 소진되었습니다.':'제한 턴을 모두 사용했습니다.')+' 재시작으로 다시 도전하세요.';
 }
 const rec=progress.runs[index];
 $('best-steps').textContent=rec?'최고 기록 '+rec.turns+'턴 · 에너지 '+rec.hp:'SIGNAL RUN · 기록 없음';
 const count=Object.keys(progress.runs).length;$('campaign-progress').style.width=count/STAGES.length*100+'%';$('campaign-caption').textContent='새 캠페인 기록 '+count+' / '+STAGES.length;
 $('legacy-record').textContent=progress.legacy[index]?'이전 GRID 기록: '+progress.legacy[index]+'걸음 (보존, 새 캠페인과 별도)':'';
 const current=new Set(),warn=new Set(),vertical=new Set(),horizontal=new Set(),beamTrack=new Set();
 for(const l of stage.lasers){for(const i of l.cells){beamTrack.add(i);(l.orientation==='v'?vertical:horizontal).add(i);if(laserActive(l,state.turn))current.add(i);if(laserWarning(l,state.turn))warn.add(i)}}
 const px=state.pos%stage.w,py=Math.floor(state.pos/stage.w);
 for(let i=0;i<tiles.length;i++){
 const b=tiles[i],type=tileAt(stage,state,i),player=i===state.pos,foe=state.foes.includes(i),near=Math.abs(px-i%stage.w)+Math.abs(py-Math.floor(i/stage.w))===1;
 const cls=['tile',type];if(type==='exit'&&gates<stage.gates.length)cls.push('locked');if(near)cls.push('adjacent');if(player)cls.push('player');if(foe)cls.push('foe');if(beamTrack.has(i))cls.push('laser-track');if(current.has(i))cls.push('hazard-active');if(warn.has(i))cls.push('hazard-warning');if(vertical.has(i))cls.push('laser-v');if(vertical.has(i)&&horizontal.has(i))cls.push('hazard-both');
 b.className=cls.join(' ');const name=player?'player':foe?'foe':type;if(b.dataset.sprite!==name){b.innerHTML=svg(name);b.dataset.sprite=name}
 const info=[(Math.floor(i/stage.w)+1)+'행 '+(i%stage.w+1)+'열',player?'현재 위치':foe?'센티널':titleText[type]];if(beamTrack.has(i)&&!warn.has(i)&&!current.has(i))info.push('레이저 구간 · 대기 중');if(warn.has(i))info.push('다음 턴 레이저 발사');if(current.has(i))info.push('현재 레이저 발사');if(type==='exit'&&gates<stage.gates.length)info.push('게이트 개방 필요');
 b.setAttribute('aria-label',info.join(' · '));b.title=info.join(' · ');b.tabIndex=player?0:-1;
 }
}
function act(action){
 if(state.outcome!=='playing')return;const prev=state;state=nextAction(stage,state,action);
 if(state.outcome==='clear'&&prev.outcome==='playing')lastRecord=record(progress,index,state,storage);
 render();$('status').textContent=state.events.join(' · ')||'이동';$('status').classList.toggle('bad',state.hp<prev.hp||state.outcome==='failed');
 // If keyboard was focused on a tile, keep the roving focus on the player.
 if(document.activeElement?.matches('.tile'))tiles[state.pos]?.focus({preventScroll:true});
}
$('stage-select').addEventListener('change',e=>chooseStage(Number(e.target.value)));
$('reset').addEventListener('click',()=>chooseStage(index));
$('next-stage').addEventListener('click',()=>{if(state.outcome==='clear'&&index<STAGES.length-1)chooseStage(index+1)});
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.action)));
const keyboard={ArrowUp:'up',w:'up',ArrowLeft:'left',a:'left',ArrowDown:'down',s:'down',ArrowRight:'right',d:'right',q:'wait',p:'potion'};
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.repeat||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;
 const key=e.key.length===1?e.key.toLowerCase():e.key;
 if(key==='r'){e.preventDefault();chooseStage(index)}
 else if(Object.hasOwn(keyboard,key)){e.preventDefault();act(keyboard[key])}
 else if(e.code==='Space'&&(!e.target.closest('button,a')||e.target.matches('.tile'))){e.preventDefault();act('potion')}
});
chooseStage(selectedStage(progress,storage));
