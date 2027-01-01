import {STAGES,BEATS,BEAT_MS,LOOP_MS,initial,advanceBeat,rewind,retry,undoEcho,echoAt,heldPlates,openGate,gateAt,hazardAt} from './echo-core.mjs?v=20270101-realtime';
const $=id=>document.getElementById(id),store='formwheel.echo.progress.v1';
const raceMode=new URLSearchParams(location.search).get('fwGroupAuto')==='1';
let raceLocked=raceMode,raceMoves=0,raceRevisions=0;
const canPlay=()=>!raceMode||(!raceLocked&&s?.status!=='cleared');
let completed=new Set(),index=0,s;
let origin=null,pausedAt=null,timer=0,pending=null,levelsSignature='';
const heldInputs=new Map();
if(!raceMode)try{const raw=JSON.parse(localStorage.getItem(store)||'{}');if(Array.isArray(raw.completed))completed=new Set(raw.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<STAGES.length));if(Number.isInteger(raw.index)&&raw.index>=0&&raw.index<STAGES.length&&(raw.index===0||completed.has(raw.index-1)))index=raw.index;}catch{}
function save(){if(raceMode)return;try{localStorage.setItem(store,JSON.stringify({index,completed:[...completed]}));}catch{}}
function clearInputs(){pending=null;heldInputs.clear();}
function stopClock(){clearTimeout(timer);timer=0;origin=pausedAt=null;clearInputs();}
function setLevel(i){if(!Number.isInteger(i)||i<0||i>=STAGES.length||(!raceMode&&i!==0&&!completed.has(i-1)))return false;stopClock();index=i;s=initial(STAGES[i]);raceMoves=0;raceRevisions=0;save();render();return true;}
function remaining(now=performance.now()){
 return origin===null?(BEATS-s.tick)*BEAT_MS:Math.max(0,LOOP_MS-((pausedAt??now)-origin));
}
function renderClock(now=performance.now()){
 const millis=remaining(now),value=(Math.ceil(millis/100)/10).toFixed(1);
 if($('clock').textContent!==value)$('clock').textContent=value;
 $('clock').classList.toggle('urgent',s.status==='playing'&&millis<=2000);
 $('clock-mode').textContent=s.status==='cleared'?'CLEAR':s.status==='failed'?'FAILED':s.status==='expired'?'TIME UP':pausedAt!==null?'PAUSED':origin===null?'READY':'LIVE';
}
function pump(now=performance.now()){
 if(origin===null||pausedAt!==null||!canPlay()||s.status!=='playing'){renderClock(now);return;}
 let changed=false,share=false;
 while(origin!==null&&s.status==='playing'&&now-origin>=(s.tick+1)*BEAT_MS){
  const explicit=pending!==null||heldInputs.size>0,action=pending??[...heldInputs.values()].at(-1)??'wait',before=s;
  pending=null;s=advanceBeat(s,action);changed=true;
  if(raceMode&&(s.pos!==before.pos||(explicit&&action==='wait'))){raceMoves++;share=true;}
  if(s.status!=='playing'){
   if(!raceMode&&s.status==='cleared'){completed.add(index);save();}
   if(s.status==='cleared')share=true;
   stopClock();
  }
 }
 if(changed)render(share);else renderClock(now);
}
function schedule(){
 if(timer||origin===null||pausedAt!==null||!canPlay()||s.status!=='playing')return;
 const due=origin+(s.tick+1)*BEAT_MS-performance.now();
 timer=setTimeout(()=>{timer=0;pump();schedule();},Math.max(1,Math.min(50,due)));
}
function startClock(now=performance.now()){
 if(!canPlay()||s.status!=='playing'||origin!==null)return false;
 origin=now-s.tick*BEAT_MS;
 if(!raceMode&&document.hidden)pausedAt=now;
 render(false);schedule();return true;
}
function input(action,heldId=null){
 if(!canPlay()||s.status!=='playing')return;
 const now=performance.now();
 pump(now);
 if(!canPlay()||s.status!=='playing')return;
 if(heldId!==null){heldInputs.delete(heldId);heldInputs.set(heldId,action);}
 pending=action;
 startClock(now);schedule();
}
function apply(fn){
 if(!canPlay())return;pump();
 if(!canPlay())return;
 const before=s;s=fn(s);
 if(s.tick===0&&s.trace.length===1)stopClock();
 if(raceMode&&s.echoes.length>before.echoes.length)raceRevisions++;
 if(!raceMode&&s.status==='cleared'){completed.add(index);save();}
 render();
}
const tokens={S:'·',E:'↗',G:'▥',L:'✳',M:'≋'};
function component(tag,cls,text=''){const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;}
function render(emit=true){
 const l=s.level,held=heldPlates(s),gate=openGate(s),board=$('board'),pulseWaiting=gate&&l.pulses.some(({pos})=>!gateAt(s,pos));
 $('stage-number').textContent='STAGE '+String(index+1).padStart(2,'0')+' / '+STAGES.length;
 $('stage-name').textContent=l.name;renderClock();$('hint').textContent=l.hint;
 $('timeline').replaceChildren(...Array.from({length:BEATS},(_,i)=>component('span','beat'+(i<s.tick?' spent':''))));
 board.replaceChildren(...l.cells.map((v,i)=>{
  const names={'#':'wall',S:'start',E:'exit',G:'gate',L:'laser',M:'floor','.':'path'};
  const timed=v==='G'&&l.pulses.some(p=>p.pos===i);
  let cls='cell '+(names[v]||'plate');
  if(timed)cls+=' pulse-gate';
  if(held.includes(i)||(v==='G'&&gateAt(s,i)))cls+=' on';
  if(v==='G'&&gateAt(s,i,s.tick+1)&&!gateAt(s,i))cls+=' warning-gate';
  if(hazardAt(l,i,s.tick))cls+=' hazard';else if(hazardAt(l,i,s.tick+1))cls+=' warning';
  const el=component('div',cls,timed?'▣':tokens[v]||(/[A-D]/.test(v)?v:''));el.dataset.cell=i;el.setAttribute('aria-label',v==='E'?'출구':v==='G'?(timed?'시간의 문':'문'):v==='L'?'레이저':v==='M'?'움직이는 발판':v==='#'?'벽':/[A-D]/.test(v)?'스위치 '+v:'통로');
  const ghosts=s.echoes.map((e,n)=>echoAt(e,s.tick)===i?n+1:null).filter(Boolean);
  if(ghosts.length){const g=component('span','ghost');g.append(component('b','',ghosts.join('·')));el.append(g);}
  if(i===s.pos){el.append(component('span','piece','◆'));el.setAttribute('aria-label','현재 내 위치');}
  return el;
 }));
 const status=raceMode&&!canPlay()&&s.status!=='cleared'?'그룹 경기 시작 대기':pausedAt!==null?'탭이 숨겨져 기록을 일시정지했어요.':s.message||(origin===null&&s.status==='playing'?'경로를 계획하세요. 시작 또는 방향을 누르면 실제 8초가 흐릅니다.':('스위치 '+held.length+'/'+l.plates.length+' · '+(gate?(pulseWaiting?'시간의 문 박자 확인':'문 열림'):'문 닫힘')+' · '+(s.echoes.length?'메아리가 기록을 재생하고 있어요.':'스위치를 눌러 기록을 남기세요.')));
 if($('status').textContent!==status)$('status').textContent=status;
 $('echo-count').textContent=s.echoes.length+' / '+l.budget;
 $('echo-list').replaceChildren(...Array.from({length:l.budget},(_,i)=>component('span','chip'+(s.echoes[i]?' live':''),s.echoes[i]?'E'+(i+1)+' · '+(s.echoes[i].length-1)+'박':'E'+(i+1)+' · 비어 있음')));
 $('gate-status').textContent=gate?(pulseWaiting?'PULSE':'OPEN'):'LOCKED';
 $('plates').replaceChildren(...l.plates.map((p,i)=>component('span','chip'+(held.includes(p)?' live':''),String.fromCharCode(65+i)+(held.includes(p)?' ●':' ○'))));
 $('start-loop').disabled=!canPlay()||s.status!=='playing'||origin!==null;
 $('rewind').disabled=!canPlay()||!['playing','expired'].includes(s.status)||!s.tick||s.echoes.length>=l.budget;
 $('undo').disabled=!canPlay()||!s.echoes.length;$('retry').disabled=!canPlay()||(raceMode&&s.status==='cleared');$('reset').disabled=!canPlay()||(raceMode&&s.status==='cleared');$('next').hidden=raceMode||s.status!=='cleared'||index===STAGES.length-1;
 document.querySelectorAll('[data-move]').forEach(b=>b.disabled=!canPlay()||s.status!=='playing');
 $('progress').textContent=completed.size+' / '+STAGES.length;
 const signature=index+':'+[...completed].sort((a,b)=>a-b).join(',');
 if(signature!==levelsSignature){levelsSignature=signature;$('levels').replaceChildren(...STAGES.map((_,i)=>{const b=component('button',(i===index?'current ':'')+(completed.has(i)?'done':''),String(i+1).padStart(2,'0'));b.disabled=raceMode||(i!==0&&!completed.has(i-1));b.setAttribute('aria-label','스테이지 '+(i+1));if(i===index)b.setAttribute('aria-current','step');b.addEventListener('click',()=>{if(!raceMode)setLevel(i);});return b;}));}
 if(emit&&raceMode)window.dispatchEvent(new Event('formwheel-puzzle-progress'));
}
const controls={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',' ':'wait',q:'wait'};
document.addEventListener('keydown',e=>{if(!canPlay()||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select')||e.repeat)return;if(e.key===' '&&e.target.matches('button,a'))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='r'){e.preventDefault();if(!$('rewind').disabled)apply(rewind);}else if(controls[k]){e.preventDefault();input(controls[k],'key:'+k);}});
document.addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;heldInputs.delete('key:'+k);});
window.addEventListener('blur',()=>heldInputs.clear());
document.querySelectorAll('[data-move]').forEach(b=>{
 const release=e=>heldInputs.delete('ptr:'+e.pointerId);
 b.addEventListener('pointerdown',e=>{if(e.button!==0||b.disabled)return;input(b.dataset.move,'ptr:'+e.pointerId);try{b.setPointerCapture(e.pointerId)}catch{}});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,release);
 // Keyboard/assistive-technology activation has no pointerdown.
 b.addEventListener('click',e=>{if(e.detail===0)input(b.dataset.move);});
});
$('start-loop').addEventListener('click',()=>startClock());
$('rewind').addEventListener('click',()=>apply(rewind));$('retry').addEventListener('click',()=>apply(retry));$('undo').addEventListener('click',()=>apply(undoEcho));$('reset').addEventListener('click',()=>apply(st=>initial(st.level)));$('next').addEventListener('click',()=>{if(!raceMode)setLevel(index+1);});
$('board').addEventListener('click',e=>{const c=e.target.closest('[data-cell]');if(!c)return;const n=Number(c.dataset.cell),dx=n%s.level.cols-s.pos%s.level.cols,dy=Math.floor(n/s.level.cols)-Math.floor(s.pos/s.level.cols);const action=dx===0&&dy===0?'wait':dx===1&&!dy?'right':dx===-1&&!dy?'left':dy===1&&!dx?'down':dy===-1&&!dx?'up':null;if(action)input(action);});
document.addEventListener('visibilitychange',()=>{
 if(!s)return;
 const now=performance.now();
 if(document.hidden){
  if(!raceMode&&origin!==null&&pausedAt===null){pump(now);if(origin!==null){pausedAt=now;clearTimeout(timer);timer=0;}}
  clearInputs();
 }else if(!raceMode&&pausedAt!==null&&origin!==null){origin+=now-pausedAt;pausedAt=null;}
 pump(now);render(false);schedule();
});
if(raceMode)window.FormwheelPuzzleRace={
 stageCount:STAGES.length,ready:()=>Boolean(s),
 getProgress:()=>({stage:index,moves:raceMoves,revisions:raceRevisions,won:s?.status==='cleared'}),
 setStage:setLevel,
 setLocked:value=>{raceLocked=value!==false;if(raceLocked)stopClock();if(s)render(false);return raceLocked;}
};
setLevel(index);
