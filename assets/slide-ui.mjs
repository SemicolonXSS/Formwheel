import {LEVELS,prepare,advance,solve,transform} from './slide-core.mjs';
const $=id=>document.getElementById(id), $all=s=>[...document.querySelectorAll(s)];
let saved={};try{const x=JSON.parse(localStorage.getItem('fw-slide-v1')||'{}');if(x&&typeof x==='object'&&!Array.isArray(x))saved=x}catch{}
let m,state,moves,history,cleared,variant=false;
const arrows=['↑','←','↓','→'], classes={W:'wall',K:'key',B:'brake',X:'trap',P:'portal',Q:'portal',S:'switch',G:'gate',A:'gate',C:'gate',E:'exit','^':'direction','<':'direction',v:'direction','>':'direction'};
const names={W:'벽',K:'열쇠',B:'브레이크',X:'함정',P:'순간이동 P',Q:'순간이동 Q',S:'스위치',G:'문',A:'문 A',C:'문 C',E:'출구'};
for(const l of LEVELS){const o=document.createElement('option');o.value=l.id;$('select').append(o)}
function tier(id){return id<=80?'NORMAL':id<=200?'HARDCORE':id<=250?'EXTREME':'EXTREME · EXACT STOP'}
function init(l,isVariant=false){m=prepare(l);variant=isVariant;state=[...m.initial];moves=0;history=[];cleared=false;$('select').value=l.id;$('status').textContent=variant?'검증된 무한 변형 도전':'방향을 선택하세요.';render()}
function render(){
 const [p,k,g]=state;$('tier').textContent=variant?'UNLIMITED / '+tier(m.id):tier(m.id);$('title').textContent=variant?'변형 도전 '+m.id:'LEVEL '+String(m.id).padStart(3,'0');$('moves').textContent=moves;$('best').textContent=m.best;
 const count=m.numbered?k:k.toString(2).replaceAll('0','').length;
 $('keys').textContent='열쇠 '+count+'/'+m.keys.length;$('gate').textContent=m.cells.some(c=>['A','G','C'].includes(c))?'문 A '+(g?'열림':'닫힘')+(m.cells.includes('C')?' / C '+(g?'닫힘':'열림'):''):'';
 $('record').textContent=!variant&&Number.isSafeInteger(saved[m.id])?'최고 '+saved[m.id]+'수':'';
 $('progress').textContent=LEVELS.filter(l=>Number.isSafeInteger(saved[l.id])&&saved[l.id]>0).length+'/80 클리어';
 for(const o of $('select').options){const id=Number(o.value);o.textContent=(saved[id]?'✓ ':'')+String(id).padStart(3,'0')+' · '+tier(id)}
 const board=$('board');board.style.gridTemplateColumns='repeat('+m.n+',minmax(0,1fr))';board.replaceChildren();
 m.cells.forEach((c,i)=>{let col=c;if(c==='K'&&(k&(1<<m.keys.indexOf(i))))col='.';if(m.numbered&&/[1-6]/.test(c)&&Number(c)<=k)col='.';
 const e=document.createElement('div');e.className='cell '+(classes[col]||(/[1-6]/.test(col)?'key':''));if((col==='A'||col==='G')&&g||col==='C'&&!g)e.classList.add('open');if(col==='E'&&k===m.full)e.classList.add('ready');if(i===p)e.classList.add('player');e.textContent=col==='.'?'':'^<v>'.includes(col)?arrows['^<v>'.indexOf(col)]:col;e.setAttribute('aria-label',(Math.floor(i/m.n)+1)+'행 '+(i%m.n+1)+'열 '+(names[col]||col)+(i===p?' 나':''));board.append(e)});
 $('next').hidden=!cleared;$('undo').disabled=!history.length||cleared;$('hint').disabled=cleared;$all('[data-d]').forEach(b=>{b.disabled=cleared});
}
function step(d){if(cleared)return;const x=advance(m,state,d);if(!x.moved){$('status').textContent='막힌 방향입니다.';return}history.push([state,moves]);state=x.state;moves++;cleared=x.clear;
 if(cleared){$('status').textContent='CLEAR! '+moves+'수'+(moves===m.best?' · 최적 경로 달성!':'');if(!variant){saved[m.id]=Math.min(saved[m.id]||Infinity,moves);try{localStorage.setItem('fw-slide-v1',JSON.stringify(saved))}catch{}}}
 else $('status').textContent=x.trap?'함정! 시작 위치와 장치를 초기화했습니다.':m.exact&&state[0]===m.goal?'열쇠가 아직 부족합니다.':'';
 render();
}
function random(){const l=LEVELS[Math.floor(Math.random()*LEVELS.length)];init(transform(l,Math.floor(Math.random()*4),Math.random()<.5),true)}
$('select').addEventListener('change',()=>init(LEVELS[Number($('select').value)-1]));
$('random').onclick=random;$('reset').onclick=()=>init(m,variant);$('undo').onclick=()=>{if(!history.length||cleared)return;[state,moves]=history.pop();$('status').textContent='이전 수로 돌아왔습니다.';render()};$('hint').onclick=()=>{const r=solve(m,state);$('status').textContent=r?'힌트: '+arrows[r[0]]+' 방향 (남은 최소 '+r.length+'수)':'이 위치에서는 탈출할 수 없습니다. 이전 수 또는 재시작을 이용하세요.'};$('next').onclick=()=>variant?random():init(LEVELS[m.id%80]);
$all('[data-d]').forEach(b=>b.onclick=()=>step(Number(b.dataset.d)));
document.addEventListener('keydown',e=>{if(e.target.matches('select,input,textarea'))return;const d=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].indexOf(e.key),a='wasd'.indexOf(e.key.toLowerCase());if(d>=0||a>=0){e.preventDefault();if(!e.repeat)step(d>=0?d:a)}else if(e.key.toLowerCase()==='r'){init(m,variant)}});
let pointer=null;$('board').onpointerdown=e=>{pointer=[e.clientX,e.clientY];$('board').setPointerCapture(e.pointerId)};$('board').onpointercancel=()=>pointer=null;$('board').onpointerup=e=>{if(!pointer)return;const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];pointer=null;if(Math.max(Math.abs(dx),Math.abs(dy))>16)step(Math.abs(dx)>Math.abs(dy)?dx>0?3:1:dy>0?2:0)};
const id=Number(new URLSearchParams(location.search).get('level'));init(LEVELS[Number.isInteger(id)&&id>=1&&id<=80?id-1:0]);
