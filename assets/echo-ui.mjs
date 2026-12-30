import {STAGES,BEATS,initial,move,rewind,retry,undoEcho,echoAt,heldPlates,openGate,hazardAt} from './echo-core.mjs';
const $=id=>document.getElementById(id),store='formwheel.echo.progress.v1';
const raceMode=new URLSearchParams(location.search).get('fwGroupAuto')==='1';
let raceLocked=raceMode,raceMoves=0,raceRevisions=0;
const canPlay=()=>!raceMode||(!raceLocked&&s?.status!=='cleared');
let completed=new Set(),index=0,s;
if(!raceMode)try{const raw=JSON.parse(localStorage.getItem(store)||'{}');if(Array.isArray(raw.completed))completed=new Set(raw.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<STAGES.length));if(Number.isInteger(raw.index)&&raw.index>=0&&raw.index<STAGES.length&&(raw.index===0||completed.has(raw.index-1)))index=raw.index;}catch{}
function save(){if(raceMode)return;try{localStorage.setItem(store,JSON.stringify({index,completed:[...completed]}));}catch{}}
function setLevel(i){if(!Number.isInteger(i)||i<0||i>=STAGES.length||(!raceMode&&i!==0&&!completed.has(i-1)))return false;index=i;s=initial(STAGES[i]);raceMoves=0;raceRevisions=0;save();render();return true;}
function apply(fn){if(!canPlay()||(raceMode&&s.status==='cleared'))return;const before=s;s=fn(s);if(raceMode){raceMoves+=Math.max(0,s.tick-before.tick);if(s.echoes.length>before.echoes.length)raceRevisions++;}if(!raceMode&&s.status==='cleared'){completed.add(index);save();}render();}
const tokens={S:'·',E:'↗',G:'▥',L:'✳',M:'≋'};
function component(tag,cls,text=''){const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;}
function render(emit=true){
 const l=s.level,held=heldPlates(s),gate=openGate(s),board=$('board');
 $('stage-number').textContent='STAGE '+String(index+1).padStart(2,'0')+' / '+STAGES.length;
 $('stage-name').textContent=l.name;$('clock').textContent=((BEATS-s.tick)/2).toFixed(1);$('hint').textContent=l.hint;
 $('timeline').replaceChildren(...Array.from({length:BEATS},(_,i)=>component('span','beat'+(i<s.tick?' spent':''))));
 board.replaceChildren(...l.cells.map((v,i)=>{
  const names={'#':'wall',S:'start',E:'exit',G:'gate',L:'laser',M:'floor','.':'path'};
  let cls='cell '+(names[v]||'plate');
  if(held.includes(i)||(v==='G'&&gate))cls+=' on';
  if(hazardAt(l,i,s.tick))cls+=' hazard';else if(hazardAt(l,i,s.tick+1))cls+=' warning';
  const el=component('div',cls,tokens[v]||(/[A-D]/.test(v)?v:''));el.dataset.cell=i;el.setAttribute('aria-label',v==='E'?'출구':v==='G'?'문':v==='L'?'레이저':v==='M'?'움직이는 발판':v==='#'?'벽':/[A-D]/.test(v)?'스위치 '+v:'통로');
  const ghosts=s.echoes.map((e,n)=>echoAt(e,s.tick)===i?n+1:null).filter(Boolean);
  if(ghosts.length){const g=component('span','ghost');g.append(component('b','',ghosts.join('·')));el.append(g);}
  if(i===s.pos){el.append(component('span','piece','◆'));el.setAttribute('aria-label','현재 내 위치');}
  return el;
 }));
 $('status').textContent=raceMode&&!canPlay()&&s.status!=='cleared'?'그룹 경기 시작 대기':s.message||('스위치 '+held.length+'/'+l.plates.length+' · '+(gate?'문 열림':'문 닫힘')+' · '+(s.echoes.length?'메아리가 기록을 재생하고 있어요.':'스위치를 눌러 기록을 남기세요.'));
 $('echo-count').textContent=s.echoes.length+' / '+l.budget;
 $('echo-list').replaceChildren(...Array.from({length:l.budget},(_,i)=>component('span','chip'+(s.echoes[i]?' live':''),s.echoes[i]?'E'+(i+1)+' · '+(s.echoes[i].length-1)+'박':'E'+(i+1)+' · 비어 있음')));
 $('gate-status').textContent=gate?'OPEN':'LOCKED';
 $('plates').replaceChildren(...l.plates.map((p,i)=>component('span','chip'+(held.includes(p)?' live':''),String.fromCharCode(65+i)+(held.includes(p)?' ●':' ○'))));
 $('rewind').disabled=!canPlay()||!['playing','expired'].includes(s.status)||!s.tick||s.echoes.length>=l.budget;
 $('undo').disabled=!canPlay()||!s.echoes.length;$('retry').disabled=!canPlay()||(raceMode&&s.status==='cleared');$('reset').disabled=!canPlay()||(raceMode&&s.status==='cleared');$('next').hidden=raceMode||s.status!=='cleared'||index===STAGES.length-1;
 document.querySelectorAll('[data-move]').forEach(b=>b.disabled=!canPlay()||s.status!=='playing');
 $('progress').textContent=completed.size+' / '+STAGES.length;
 $('levels').replaceChildren(...STAGES.map((_,i)=>{const b=component('button',(i===index?'current ':'')+(completed.has(i)?'done':''),String(i+1).padStart(2,'0'));b.disabled=raceMode||(i!==0&&!completed.has(i-1));b.setAttribute('aria-label','스테이지 '+(i+1));if(i===index)b.setAttribute('aria-current','step');b.addEventListener('click',()=>{if(!raceMode)setLevel(i);});return b;}));
 if(emit&&raceMode)window.dispatchEvent(new Event('formwheel-puzzle-progress'));
}
const controls={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',' ':'wait',q:'wait'};
document.addEventListener('keydown',e=>{if(!canPlay()||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select')||e.repeat)return;if(e.key===' '&&e.target.matches('button,a'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='r'){e.preventDefault();if(!$('rewind').disabled)apply(rewind);}else if(controls[k]){e.preventDefault();apply(st=>move(st,controls[k]));}});
document.querySelectorAll('[data-move]').forEach(b=>b.addEventListener('click',()=>apply(st=>move(st,b.dataset.move))));
$('rewind').addEventListener('click',()=>apply(rewind));$('retry').addEventListener('click',()=>apply(retry));$('undo').addEventListener('click',()=>apply(undoEcho));$('reset').addEventListener('click',()=>apply(st=>initial(st.level)));$('next').addEventListener('click',()=>{if(!raceMode)setLevel(index+1);});
$('board').addEventListener('click',e=>{const c=e.target.closest('[data-cell]');if(!c)return;const n=Number(c.dataset.cell),dx=n%s.level.cols-s.pos%s.level.cols,dy=Math.floor(n/s.level.cols)-Math.floor(s.pos/s.level.cols);const action=dx===0&&dy===0?'wait':dx===1&&!dy?'right':dx===-1&&!dy?'left':dy===1&&!dx?'down':dy===-1&&!dx?'up':null;if(action)apply(st=>move(st,action));});
if(raceMode)window.FormwheelPuzzleRace={
 stageCount:STAGES.length,ready:()=>Boolean(s),
 getProgress:()=>({stage:index,moves:raceMoves,revisions:raceRevisions,won:s?.status==='cleared'}),
 setStage:setLevel,
 setLocked:value=>{raceLocked=value!==false;if(s)render(false);return raceLocked;}
};
setLevel(index);
